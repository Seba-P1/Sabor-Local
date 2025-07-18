
import { NextRequest, NextResponse } from 'next/server';
import { MercadoPagoConfig, Preference } from 'mercadopago';

// Inicializa el cliente de Mercado Pago. 
// ¡Asegúrate de tener MERCADOPAGO_ACCESS_TOKEN en tus variables de entorno!
const client = new MercadoPagoConfig({ 
    accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN!,
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, price, title } = body;

    if (!orderId || !price || !title) {
        return NextResponse.json({ message: 'Faltan campos obligatorios: orderId, price, title' }, { status: 400 });
    }
    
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
        payer: {
            email: 'test_user_123456@testuser.com', // Se usa un comprador de prueba para el sandbox
        },
        back_urls: {
            success: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=success&order_id=${orderId}`,
            failure: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=failure&order_id=${orderId}`,
            pending: `${process.env.NEXT_PUBLIC_BASE_URL}/payment-status?status=pending&order_id=${orderId}`,
        },
        auto_return: 'approved' as 'approved',
        notification_url: `${process.env.NEXT_PUBLIC_BASE_URL}/api/mercadopago/webhook`,
        external_reference: orderId,
    };

    console.log("Creando preferencia con el body:", JSON.stringify(preferenceBody, null, 2));

    const result = await preference.create({ body: preferenceBody });
    
    console.log("Preferencia creada con éxito. ID:", result.id);

    return NextResponse.json({ id: result.id });

  } catch (error: any) {
    console.error('Error al crear preferencia de Mercado Pago:', error.cause ?? error.message);
    const errorMessage = error.cause?.message || error.message || 'Error interno del servidor';
    return NextResponse.json({ message: 'Error interno del servidor', error: errorMessage }, { status: 500 });
  }
}
