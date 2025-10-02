
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/auth/admin';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
  try {
    const { items, buyerId, buyerData, shippingOption, deliveryAddress } = await req.json();
    
    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'Carrito vacío' }, { status: 400 });
    }
    
    const sellerId = items[0]?.sellerId;
    if (buyerId === sellerId) {
        return NextResponse.json({ error: 'No puedes comprar tus propios productos' }, { status: 400 });
    }

    const validationResult = await adminDb.runTransaction(async (transaction) => {
      const validatedItems = [];
      
      for (const item of items) {
        const productRef = adminDb.doc(`users/${item.sellerId}/products/${item.productId}`);
        const productDoc = await transaction.get(productRef);
        
        if (!productDoc.exists) {
          throw new Error(`Producto ${item.productId} no encontrado`);
        }
        
        const productData = productDoc.data()!;
        
        if (!productData.isActive) {
          throw new Error(`Producto ${productData.name} no está disponible`);
        }
        
        if (productData.stock < item.quantity) {
          throw new Error(`Stock insuficiente para ${productData.name}. Disponibles: ${productData.stock}`);
        }
        
        validatedItems.push({
          ...item,
          sellerId: item.sellerId,
          productRef,
          productData
        });
      }
      
      return validatedItems;
    });

    const sellerDoc = await adminDb.doc(`users/${sellerId}`).get();
    const sellerData = sellerDoc.data();
    
    if (!sellerData?.mp_access_token) {
      return NextResponse.json({ 
        error: 'Vendedor no tiene MercadoPago configurado' 
      }, { status: 412 });
    }

    const totalAmount = items.reduce((sum: number, item: any) => sum + item.totalPrice, 0);
    
    const preferenceData = {
      items: items.map((item: any) => ({
        id: item.productId,
        title: item.productName,
        quantity: item.quantity,
        unit_price: item.basePrice,
        currency_id: 'ARS',
      })),
      purpose: 'marketplace_purchase',
      back_urls: {
        success: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=success`,
        failure: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=failure`,
        pending: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=pending`,
      },
      auto_return: 'approved',
      marketplace_fee: Math.floor(totalAmount * 0.088), // 8.8%
      notification_url: `${process.env.NEXT_PUBLIC_BASE_URL}/api/mercadopago/webhook?source_news=ipn`,
      metadata: {
        buyer_id: buyerId,
        seller_id: sellerId,
      },
    };
    
    const mpResponse = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`, // Use app token to create preference
      },
      body: JSON.stringify(preferenceData),
    });

    if (!mpResponse.ok) {
      const errorData = await mpResponse.json();
      console.error('MercadoPago error:', errorData);
      throw new Error('Falló creación de preferencia en MercadoPago');
    }

    const preference = await mpResponse.json();

    const orderId = await adminDb.runTransaction(async (transaction) => {
      for (const item of validationResult) {
        const freshDoc = await transaction.get(item.productRef);
        if (!freshDoc.exists) throw new Error(`Producto ${item.productData.name} fue eliminado`);
        
        const freshData = freshDoc.data()!;
        if (freshData.stock < item.quantity) throw new Error(`Stock cambió para ${item.productData.name}. Disponibles: ${freshData.stock}`);
        
        transaction.update(item.productRef, {
          stock: FieldValue.increment(-item.quantity)
        });
      }
      
      const orderRef = adminDb.collection('orders').doc();
      const orderData = {
        id: orderRef.id,
        buyer: buyerData,
        sellerId: sellerId,
        items: items.map(({ productRef, productData, ...item }) => item), // Remove internal fields
        totalPrice: totalAmount,
        shippingOption,
        deliveryAddress: shippingOption === 'delivery' ? deliveryAddress : null,
        status: 'pendiente',
        paymentStatus: 'pending',
        preferenceId: preference.id,
        createdAt: FieldValue.serverTimestamp(),
      };
      
      transaction.set(orderRef, orderData);
      return orderRef.id;
    });
    
    // Add orderId to metadata for webhook
     await fetch(`https://api.mercadopago.com/checkout/preferences/${preference.id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`,
        },
        body: JSON.stringify({ external_reference: orderId }),
    });


    return NextResponse.json({
      success: true,
      orderId,
      initPoint: preference.init_point,
      preferenceId: preference.id,
    });

  } catch (error: any) {
    console.error('❌ Error creando orden:', error);
    return NextResponse.json({ 
      error: error.message || 'Error al crear la orden' 
    }, { status: 500 });
  }
}
