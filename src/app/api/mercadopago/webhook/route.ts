
import { NextRequest, NextResponse } from 'next/server';
import { MercadoPagoConfig, Payment } from 'mercadopago';

// Este es el manejador de notificaciones de Mercado Pago (Webhook)
// Se ejecuta en el servidor y no debe contener lógica de cliente.

const client = new MercadoPagoConfig({ accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN! });
const payment = new Payment(client);

// Esta es una solución temporal para comunicar el estado del pago al cliente.
// En una app real, usarías una base de datos (Firestore) y Web Sockets (Pusher, etc.).
type PaymentNotification = {
    orderId: string;
    status: 'approved' | 'rejected' | 'pending';
};
let lastNotification: PaymentNotification | null = null;


export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { type, data } = body;

        if (type === 'payment') {
            const paymentId = data.id;
            const paymentInfo = await payment.get({ id: paymentId });
            
            if (paymentInfo && paymentInfo.external_reference && paymentInfo.status) {
                const orderId = paymentInfo.external_reference;
                const status = paymentInfo.status; // e.g., "approved", "pending", "rejected"

                // Guardamos la última notificación para que el cliente la pueda consultar.
                if (status === 'approved' || status === 'rejected' || status === 'pending') {
                    lastNotification = { orderId, status };
                }
            }
        }
        return NextResponse.json({ received: true }, { status: 200 });
    } catch (error: any) {
        console.error('Webhook Error:', error.message);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

// Endpoint para que el cliente consulte el estado de su pago.
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('order_id');

    if (!orderId) {
        return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
    }

    if (lastNotification && lastNotification.orderId === orderId) {
        const notification = { ...lastNotification };
        // Limpiamos la notificación una vez que el cliente la ha consultado.
        lastNotification = null; 
        return NextResponse.json(notification);
    }

    return NextResponse.json({ status: 'not_found' });
}

    
