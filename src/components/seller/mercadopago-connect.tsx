
"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import type { UserProfile } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-user";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

interface MercadoPagoConnectProps {
    seller: UserProfile | null;
}

export function MercadoPagoConnect({ seller }: MercadoPagoConnectProps) {
    const { user } = useUser();
    const router = useRouter();
    const { toast } = useToast();

    const handleMercadoPagoConnect = useCallback(() => {
        if (!user || !seller?.seller_profile) {
            toast({ 
                variant: 'destructive', 
                title: 'Perfil incompleto', 
                description: 'Guarda tu perfil antes de conectar Mercado Pago.'
            });
            return;
        }

        const clientId = process.env.NEXT_PUBLIC_MERCADOPAGO_CLIENT_ID;
        const redirectUri = `${process.env.NEXT_PUBLIC_BASE_URL}/api/mercadopago/oauth/callback`;
        const state = user.id;
        const oauthUrl = `https://auth.mercadopago.com.ar/authorization?client_id=${clientId}&response_type=code&platform_id=mp&state=${state}&redirect_uri=${redirectUri}`;
        
        router.push(oauthUrl);

    }, [user, seller, router, toast]);

    if (!seller?.seller_profile || seller.seller_profile.mp_access_token) {
        return null;
    }

    return (
        <div className="p-4 rounded-2xl bg-orange-100 dark:bg-neutral-800 flex flex-col items-center space-y-3 text-center border border-orange-200 dark:border-orange-900/50">
            <div className="flex items-center gap-3">
                <svg width="32" height="32" viewBox="0 0 45 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-8 w-8">
                    <path d="M44.4711 15.6429C44.4711 15.0286 44.4711 14.4143 44.3529 13.8H22.5V20.2286H35.45C34.8441 22.8173 33.3986 25.078 31.3618 26.6857L31.3853 26.8371L37.8918 31.6L38.1647 31.6371C42.1412 28.0286 44.4711 22.3714 44.4711 15.6429Z" fill="#4285F4"></path>
                    <path d="M22.5 32.0001C28.5176 32.0001 33.6471 30.0115 38.1647 26.8372L31.3618 21.4572C29.3529 22.8172 26.2471 23.7715 22.5 23.7715C16.6059 23.7715 11.6471 19.8972 9.94118 14.6858L9.82353 14.7086L3.08235 19.5286L3 19.7572C7.38823 27.2458 14.3765 32.0001 22.5 32.0001Z" fill="#34A853"></path>
                    <path d="M9.94118 14.6857C9.48824 13.3257 9.22941 11.88 9.22941 10.4C9.22941 8.92 9.48824 7.47429 9.94118 6.11429L9.91765 5.96286L3.13824 0.657143L3 0.8C1.09412 4.41429 0 8.8 0 13.8C0 18.8 1.09412 23.1857 3 26.8L9.94118 21.42Z" fill="#FBBC05" className="fill-white"></path>
                    <path d="M22.5 8.22857C25.7765 8.22857 28.7882 9.44 31.1882 11.6L38.3059 4.48C33.6235 0.502857 28.4941 0 22.5 0C14.3765 0 7.38823 4.75429 3 11.8857L9.94118 17.2657C11.6471 12.1029 16.6059 8.22857 22.5 8.22857Z" fill="#EA4335"></path>
                </svg>
                <h4 className="font-bold text-gray-800 dark:text-white">Conecta tu Mercado Pago</h4>
            </div>
            <div>
                <p className="text-sm text-gray-600 dark:text-neutral-400">Recibe los pagos de tus ventas de forma automática y segura en tu cuenta.</p>
            </div>
            <Button
                size="sm"
                onClick={handleMercadoPagoConnect}
                className="mt-3 bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 px-4 rounded-full text-sm shadow w-auto"
            >
                Conectar ahora
            </Button>
        </div>
    );
}

