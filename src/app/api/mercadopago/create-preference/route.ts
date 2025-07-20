
import { NextRequest, NextResponse } from 'next/server';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Seller } from '@/types';


async function getSellerAccessToken(sellerId: string): Promise<string | null> {
    const sellerDocRef = doc(db, "sellers", sellerId);
    const sellerDoc = await getDoc(sellerDocRef);

    if (sellerDoc.exists()) {
        const sellerData = sellerDoc.data() as Seller;
        return sellerData.mp_access_token || null;
    }
    return null;
}


export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, price, title, sellerId } = body;

    if (!orderId || !price || !title || !sellerId) {
        return NextResponse.json({ message: 'Faltan campos obligatorios: orderId, price, title, sellerId' }, { status: 400 });
    }
    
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
        items: [
            {
                id: orderId,
                title: title,
                quantity: 1,
                unit_price: Number(price),
                currency_id: 'ARS',
            },
        ],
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
