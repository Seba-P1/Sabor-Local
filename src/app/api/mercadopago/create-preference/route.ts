
import { NextRequest, NextResponse } from 'next/server';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import { SellerProvider, SellerContext } from '@/context/seller-context'; // Esto no funcionará en el servidor.
import { initialSellersData, getSellerById as findSeller, updateSeller as saveSeller } from '@/lib/data/sellers';


// Simulación de una base de datos en memoria para el contexto del servidor.
// En una app real, esto sería una conexión a Firestore, Supabase, etc.
let sellers = initialSellersData;

const getSellerById = (id: string) => findSeller(sellers, id);
const updateSeller = (seller: any) => {
    sellers = saveSeller(sellers, seller);
};


export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, price, title, sellerId } = body;

    if (!orderId || !price || !title || !sellerId) {
        return NextResponse.json({ message: 'Faltan campos obligatorios: orderId, price, title, sellerId' }, { status: 400 });
    }
    
    // Buscar al vendedor para obtener su access_token
    const seller = getSellerById(sellerId);
    
    if (!seller || !seller.mp_access_token) {
        console.error(`Vendedor no encontrado o sin token de MP: ${sellerId}`);
        return NextResponse.json({ message: 'El vendedor no tiene una cuenta de Mercado Pago conectada.' }, { status: 412 });
    }
    
    // Usar el access_token del vendedor
    const client = new MercadoPagoConfig({ 
        accessToken: seller.mp_access_token,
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

    console.log(`Creando preferencia para Vendedor ${sellerId} con el body:`, JSON.stringify(preferenceBody, null, 2));

    const result = await preference.create({ body: preferenceBody });
    
    console.log("Preferencia creada con éxito. ID:", result.id);

    return NextResponse.json({ id: result.id });

  } catch (error: any) {
    console.error('Error al crear preferencia de Mercado Pago:', error.cause ?? error.message);
    const errorMessage = error.cause?.message || error.message || 'Error interno del servidor';
    return NextResponse.json({ message: 'Error interno del servidor', error: errorMessage }, { status: 500 });
  }
}
