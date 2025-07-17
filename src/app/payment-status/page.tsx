
'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCart } from '@/hooks/use-cart';
import { useOrders } from '@/hooks/use-orders';
import { AuthLoader } from '@/components/auth-loader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function PaymentStatusPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { clearCart, decreaseStock } = useCart();
    const { getOrderById, updateOrderPaymentStatus, isLoaded: ordersLoaded } = useOrders();

    const [status, setStatus] = useState<'success' | 'failure' | 'pending' | 'loading' | 'error'>('loading');
    const [orderId, setOrderId] = useState<string | null>(null);

    useEffect(() => {
        const statusParam = searchParams.get('status');
        const orderIdParam = searchParams.get('order_id');

        if (!statusParam || !orderIdParam) {
            router.push('/');
            return;
        }

        setOrderId(orderIdParam);

        if (statusParam === 'success') {
            setStatus('success');
        } else if (statusParam === 'failure') {
            setStatus('failure');
        } else {
            setStatus('pending');
        }

    }, [searchParams, router]);

    useEffect(() => {
        if (ordersLoaded && orderId && status !== 'loading') {
            const order = getOrderById(orderId);
            if (!order) {
                setStatus('error');
                return;
            };

            if (status === 'success') {
                updateOrderPaymentStatus(orderId, 'approved');
                // Disminuir stock y limpiar carrito solo al confirmar el éxito
                order.items.forEach(item => {
                    decreaseStock(item.id, item.quantity);
                });
                clearCart();
            } else if (status === 'failure') {
                updateOrderPaymentStatus(orderId, 'rejected');
            } else {
                updateOrderPaymentStatus(orderId, 'pending');
            }
        }
    }, [status, orderId, ordersLoaded, getOrderById, updateOrderPaymentStatus, clearCart, decreaseStock]);


    if (status === 'loading' || !ordersLoaded) {
        return <AuthLoader />;
    }

    const content = {
        success: {
            icon: <CheckCircle className="h-16 w-16 text-green-500" />,
            title: '¡Pago Aprobado!',
            description: 'Tu pedido ha sido confirmado y el vendedor ya fue notificado. ¡Gracias por tu compra!',
        },
        failure: {
            icon: <XCircle className="h-16 w-16 text-red-500" />,
            title: 'Pago Rechazado',
            description: 'No se pudo procesar tu pago. Por favor, intenta nuevamente o usa otro medio de pago.',
        },
        pending: {
            icon: <Clock className="h-16 w-16 text-yellow-500" />,
            title: 'Pago Pendiente',
            description: 'Tu pago está pendiente de aprobación. Te notificaremos cuando se confirme.',
        },
        error: {
            icon: <AlertCircle className="h-16 w-16 text-destructive" />,
            title: 'Error en el Pedido',
            description: 'No pudimos encontrar los detalles de tu pedido. Por favor, contacta a soporte.',
        }
    };

    const { icon, title, description } = content[status] || content['error'];

    return (
        <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <div className="mx-auto mb-4">{icon}</div>
                    <CardTitle className="text-2xl font-bold">{title}</CardTitle>
                    <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Link href="/dashboard/comprador">
                        <Button className="w-full">Ver mis pedidos</Button>
                    </Link>
                    <Link href="/">
                        <Button variant="link" className="mt-2 w-full">Volver a la tienda</Button>
                    </Link>
                </CardContent>
            </Card>
        </div>
    );
}

    