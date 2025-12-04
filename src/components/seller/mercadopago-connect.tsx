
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
                <Image src="/logo-mercadopago.svg" alt="Mercado Pago" width={32} height={32} className="h-8 w-8" />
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
