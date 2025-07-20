
import { NextRequest, NextResponse } from 'next/server';
import { MercadoPagoConfig, Payment } from 'mercadopago';
import { collection, query, where, getDocs, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const client = new MercadoPagoConfig({ accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN! });
const payment = new Payment(client);

async function findOrderAndUpdate(orderId: string, status: 'approved' | 'rejected' | 'pending') {
    const ordersRef = collection(db, "orders");
    const q = query(ordersRef, where("id", "==", orderId));
    
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
        const batch = writeBatch(db);
        querySnapshot.forEach(documentSnapshot => {
            const orderRef = doc(db, "orders", documentSnapshot.id);
            batch.update(orderRef, { paymentStatus: status });
        });
        await batch.commit();
        console.log(`Webhook: Order ${orderId} status updated to ${status} in Firestore.`);
    } else {
        console.log(`Webhook: Order with ID ${orderId} not found.`);
    }
}


export async function POST(req: NextRequest) {
    // TODO: Implement webhook signature validation for security
    // const signature = req.headers.get('x-signature');
    try {
        const body = await req.json();
        const { type, data } = body;

        if (type === 'payment') {
            const paymentId = data.id;
            console.log(`Webhook received for payment ID: ${paymentId}`);

            const paymentInfo = await payment.get({ id: paymentId });
            
            if (paymentInfo && paymentInfo.external_reference && paymentInfo.status) {
                const orderId = paymentInfo.external_reference;
                const status = paymentInfo.status as 'approved' | 'rejected' | 'pending';

                await findOrderAndUpdate(orderId, status);
            }
        }
        return NextResponse.json({ received: true }, { status: 200 });
    } catch (error: any) {
        console.error('Webhook Error:', error.message);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}


// The GET endpoint is no longer needed as we now rely on persistent webhooks.
export async function GET(req: NextRequest) {
    return NextResponse.json({ message: 'Webhook endpoint. Use POST.' }, { status: 405 });
}
