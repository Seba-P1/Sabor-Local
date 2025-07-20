
import { NextRequest, NextResponse } from 'next/server';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import { doc, getDoc, runTransaction, collection, query, where, documentId } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Seller, OrderItem } from '@/types';
import { z } from 'zod';

const OrderItemSchema = z.object({
  id: z.string(),
  quantity: z.number().int().positive(),
  name: z.string(), // name can be trusted as it's for display in MP
});

const RequestBodySchema = z.object({
  orderId: z.string(),
  items: z.array(OrderItemSchema).min(1),
  sellerId: z.string(),
});


async function getSellerAccessToken(sellerId: string): Promise<string | null> {
    const sellerDocRef = doc(db, "sellers", sellerId);
    const sellerDoc = await getDoc(sellerDocRef);

    if (sellerDoc.exists()) {
        const sellerData = sellerDoc.data() as Seller;
        return sellerData.mp_access_token || null;
    }
    return null;
}

// This function now runs on the server, right before creating the preference.
async function checkStockAndPrice(sellerId: string, items: z.infer<typeof OrderItemSchema>[]): Promise<{
  isValid: boolean, 
  error?: string, 
  validatedItems?: any[],
  finalPrice?: number
}> {
  try {
    const validatedItems: any[] = [];
    let finalPrice = 0;

    const productIds = items.map(item => item.id);
    if (productIds.length === 0) {
      return { isValid: false, error: "El pedido no tiene productos." };
    }

    const productsRef = collection(db, `sellers/${sellerId}/products`);
    const q = query(productsRef, where(documentId(), "in", productIds));
    const productDocs = await getDocs(q);
    
    const productsMap = new Map(productDocs.docs.map(doc => [doc.id, doc.data()]));

    for (const item of items) {
      const productData = productsMap.get(item.id);

      if (!productData) {
        return { isValid: false, error: `Producto "${item.name}" no encontrado.` };
      }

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
        unit_price: Number(productData.basePrice), // ALWAYS use the price from the database
        currency_id: 'ARS',
      });

      finalPrice += productData.basePrice * item.quantity;
    }

    return { isValid: true, validatedItems, finalPrice };

  } catch (error) {
    console.error("Error al verificar stock y precio:", error);
    return { isValid: false, error: "Error interno al validar el pedido." };
  }
}


export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // 1. Validate the incoming request body shape
    const validation = RequestBodySchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ message: 'Petición inválida.', errors: validation.error.errors }, { status: 400 });
    }
    const { orderId, items, sellerId } = validation.data;

    // 2. Fetch the seller from DB to get shipping cost and access token securely
    const sellerDocRef = doc(db, "sellers", sellerId);
    const sellerDoc = await getDoc(sellerDocRef);
    if (!sellerDoc.exists()) {
        return NextResponse.json({ message: 'Vendedor no encontrado.' }, { status: 404 });
    }
    const sellerData = sellerDoc.data() as Seller;
    const shippingCost = sellerData.shippingPrice || 0;
    const accessToken = sellerData.mp_access_token;
    
    if (!accessToken) {
        console.error(`Vendedor no encontrado o sin token de MP: ${sellerId}`);
        return NextResponse.json({ message: 'El vendedor no tiene una cuenta de Mercado Pago conectada.' }, { status: 412 });
    }

    // 3. Validate stock and prices on the server BEFORE creating the preference
    const { isValid, error, validatedItems, finalPrice } = await checkStockAndPrice(sellerId, items);
    
    if (!isValid || !validatedItems || finalPrice === undefined) {
      return NextResponse.json({ message: error || 'Error de validación del pedido.' }, { status: 409 }); // 409 Conflict
    }

    const totalAmount = finalPrice + shippingCost;
    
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
