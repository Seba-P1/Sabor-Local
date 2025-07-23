
import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Seller } from '@/types';


const CLIENT_ID = process.env.MERCADOPAGO_CLIENT_ID;
const CLIENT_SECRET = process.env.MERCADOPAGO_CLIENT_SECRET;
const REDIRECT_URI = `${process.env.NEXT_PUBLIC_BASE_URL}/api/mercadopago/oauth/callback`;
const APP_ACCESS_TOKEN = process.env.MERCADOPAGO_ACCESS_TOKEN;

export async function GET(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams;
    const code = searchParams.get('code');
    const sellerId = searchParams.get('state'); // UID del vendedor

    if (!code || !sellerId) {
        return NextResponse.redirect(new URL('/dashboard/vendedor?mp_status=error_params', req.url));
    }
     if (!APP_ACCESS_TOKEN) {
        console.error("[OAuth Error] Falta el Access Token principal de la aplicación en la configuración.");
        return NextResponse.redirect(new URL('/dashboard/vendedor?mp_status=error_config', req.url));
    }

    try {
        console.log(`[OAuth Callback] Iniciando para vendedor ${sellerId} con código ${code}`);
        const tokenResponse = await fetch("https://api.mercadopago.com/oauth/token", {
            method: 'POST',
            headers: { 
                "Content-Type": "application/json",
                "Authorization": `Bearer ${APP_ACCESS_TOKEN}`
            },
            body: JSON.stringify({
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

        const sellerDocRef = doc(db, "sellers", sellerId);
        const sellerDoc = await getDoc(sellerDocRef);

        if (!sellerDoc.exists()) {
            throw new Error(`Vendedor con ID ${sellerId} no encontrado.`);
        }

        const sellerUpdateData = {
            mp_access_token: tokenData.access_token,
            mp_refresh_token: tokenData.refresh_token,
            mp_user_id: tokenData.user_id,
            mp_expires_in: tokenData.expires_in,
            mp_connected_at: new Date().toISOString(),
        };

        await updateDoc(sellerDocRef, sellerUpdateData);

        console.log(`[OAuth] Vendedor ${sellerId} actualizado y guardado en Firestore.`);

        return NextResponse.redirect(new URL('/dashboard/vendedor?mp_status=connected', req.url));

    } catch (err: any) {
        console.error("[OAuth Exception]", err.message);
        return NextResponse.redirect(new URL('/dashboard/vendedor?mp_status=error_token', req.url));
    }
}
