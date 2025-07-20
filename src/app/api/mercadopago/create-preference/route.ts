
import { NextRequest, NextResponse } from 'next/server';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import { doc, getDoc, runTransaction } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Seller, OrderItem } from '@/types';


async function getSellerAccessToken(sellerId: string): Promise<string | null> {
    const sellerDocRef = doc(db, "sellers", sellerId);
    const sellerDoc = await getDoc(sellerDocRef);

    if (sellerDoc.exists()) {
        const sellerData = sellerDoc.data() as Seller;
        return sellerData.mp_access_token || null;
    }
    return null;
}

// Función para verificar el stock en una transacción
async function checkStockAndPrice(items: OrderItem[]): Promise<{
  isValid: boolean, 
  error?: string, 
  validatedItems?: any[]
}> {
  try {
    const validatedItems: any[] = [];
    let finalPrice = 0;

    for (const item of items) {
      const productRef = doc(db, `sellers/${item.sellerId}/products/${item.id}`);
      const productDoc = await getDoc(productRef);

      if (!productDoc.exists()) {
        return { isValid: false, error: `Producto "${item.name}" no encontrado.` };
      }

      const productData = productDoc.data();

      if (!productData.isActive) {
        return { isValid: false, error: `Producto "${item.name}" ya no está disponible.` };
      }

      if (productData.stock < item.quantity) {
        return { isValid: false, error: `Stock insuficiente para "${item.name}". Solo quedan ${productData.stock}.` };
      }

      validatedItems.push({
        id: item.id,
        title: item.name,
        quantity: item.quantity,
        unit_price: Number(productData.basePrice), // Usar el precio de la base de datos
        currency_id: 'ARS',
      });

      finalPrice += productData.basePrice * item.quantity;
    }

    // TODO: Considerar sumar el costo de envío aquí si aplica
    return { isValid: true, validatedItems, finalPrice };

  } catch (error) {
    console.error("Error al verificar stock y precio:", error);
    return { isValid: false, error: "Error interno al validar el pedido." };
  }
}


export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, items, sellerId, shippingCost } = body;

    if (!orderId || !items || !Array.isArray(items) || items.length === 0 || !sellerId) {
        return NextResponse.json({ message: 'Faltan campos obligatorios: orderId, items, sellerId' }, { status: 400 });
    }
    
    // 1. Validar stock y precios en el backend ANTES de crear la preferencia
    const { isValid, error, validatedItems, finalPrice } = await checkStockAndPrice(items.map((i: any) => ({ ...i, sellerId })));
    
    if (!isValid || !validatedItems || finalPrice === undefined) {
      return NextResponse.json({ message: error || 'Error de validación del pedido.' }, { status: 409 }); // 409 Conflict
    }

    const totalAmount = finalPrice + (shippingCost || 0);

    const accessToken = await getSellerAccessToken(sellerId);
    
    if (!accessToken) {
        console.error(`Vendedor no encontrado o sin token de MP: ${sellerId}`);
        return NextResponse.json({ message: 'El vendedor no tiene una cuenta de Mercado Pago conectada.' }, { status: 412 });
    }
    
    const client = new MercadoPagoConfig({ 
        accessToken: accessToken,
    });
    
    const preference = new Preference(client);

    const preferenceBody = {
        items: validatedItems,
        purpose: 'wallet_purchase',
        back_urls: {
            success: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=success&order_id=${orderId}`,
            failure: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=failure&order_id=${orderId}`,
            pending: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=pending&order_id=${orderId}`,
        },
        auto_return: 'approved' as 'approved',
        notification_url: `${process.env.NEXT_PUBLIC_BASE_URL}/api/mercadopago/webhook?seller_id=${sellerId}`,
        external_reference: orderId,
    };

    const result = await preference.create({ body: preferenceBody });
    
    return NextResponse.json({ id: result.id, init_point: result.init_point });

  } catch (error: any) {
    console.error('Error al crear preferencia de Mercado Pago:', error.cause ?? error.message);
    const errorMessage = error.cause?.message || error.message || 'Error interno del servidor';
    return NextResponse.json({ message: 'Error interno del servidor', error: errorMessage }, { status: 500 });
  }
}
