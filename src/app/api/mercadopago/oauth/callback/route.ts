
import { NextRequest, NextResponse } from 'next/server';
import { updateSeller, getSellerById, initialSellersData } from '@/lib/data/sellers';

// Simulación de una base de datos en memoria para el contexto del servidor.
let sellers = initialSellersData;

const findSellerOnServer = (id: string) => getSellerById(sellers, id);
const saveSellerOnServer = (seller: any) => {
    sellers = updateSeller(sellers, seller);
};

const CLIENT_ID = process.env.MERCADOPAGO_CLIENT_ID;
const CLIENT_SECRET = process.env.MERCADOPAGO_CLIENT_SECRET;
const REDIRECT_URI = `${process.env.NEXT_PUBLIC_BASE_URL}/api/mercadopago/oauth/callback`;

export async function GET(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams;
    const code = searchParams.get('code');
    const sellerId = searchParams.get('state'); // UID del vendedor

    if (!code || !sellerId) {
        return NextResponse.redirect(new URL('/dashboard/vendedor?mp_status=error_params', req.url));
    }

    try {
        console.log(`[OAuth Callback] Iniciando para vendedor ${sellerId} con código ${code}`);
        const tokenResponse = await fetch("https://api.mercadopago.com/oauth/token", {
            method: 'POST',
            headers: { 
                "Content-Type": "application/json",
                "Authorization": `Bearer ${CLIENT_SECRET}` // El client_secret también puede ir como Bearer token
            },
            body: JSON.stringify({
                client_id: CLIENT_ID,
                client_secret: CLIENT_SECRET,
                grant_type: "authorization_code",
                code: code,
                redirect_uri: REDIRECT_URI,
            }),
        });
        
        const tokenData = await tokenResponse.json();

        if (!tokenResponse.ok) {
            console.error("[OAuth Error] Respuesta de Mercado Pago:", tokenData);
            throw new Error(tokenData.message || 'Error al obtener el token de acceso.');
        }

        console.log(`[OAuth Success] Token obtenido para vendedor ${sellerId}:`, tokenData);

        // Buscar al vendedor existente para actualizarlo
        const seller = findSellerOnServer(sellerId);
        if (!seller) {
            throw new Error(`Vendedor con ID ${sellerId} no encontrado.`);
        }

        // Actualizar el vendedor con los nuevos tokens
        const updatedSeller = {
            ...seller,
            mp_access_token: tokenData.access_token,
            mp_refresh_token: tokenData.refresh_token,
            mp_user_id: tokenData.user_id,
            mp_expires_in: tokenData.expires_in,
            mp_connected_at: new Date().toISOString(),
        };

        // Guardar los datos del vendedor en nuestra "base de datos"
        saveSellerOnServer(updatedSeller);
        console.log(`[OAuth] Vendedor ${sellerId} actualizado y guardado.`);

        // Redirigir al panel del vendedor con un mensaje de éxito
        return NextResponse.redirect(new URL('/dashboard/vendedor?mp_status=connected', req.url));

    } catch (err: any) {
        console.error("[OAuth Exception]", err.message);
        return NextResponse.redirect(new URL('/dashboard/vendedor?mp_status=error_token', req.url));
    }
}
