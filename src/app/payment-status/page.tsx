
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
    const { clearCart } = useCart();
    const { getOrderById, updateOrderPaymentStatus, isLoaded: ordersLoaded } = useOrders();

    const [status, setStatus] = useState<'success' | 'failure' | 'pending' | 'loading' | 'error'>('loading');
    const [orderId, setOrderId] = useState<string | null>(null);

    useEffect(() => {
        // MercadoPago nos da 'status' para auto_return=approved y 'collection_status' para otros.
        // También usamos nuestro propio parámetro 'status' en las back_urls.
        const statusParam = searchParams.get('status');
        const collectionStatusParam = searchParams.get('collection_status');
        const orderIdParam = searchParams.get('order_id') || searchParams.get('external_reference');

        if (!orderIdParam) {
            setStatus('error');
            console.error("PaymentStatusPage: No order_id or external_reference found in URL.");
            return;
        }

        setOrderId(orderIdParam);
        
        const finalStatus = statusParam || collectionStatusParam;

        if (finalStatus === 'success' || finalStatus === 'approved') {
            setStatus('success');
        } else if (finalStatus === 'failure' || finalStatus === 'rejected') {
            setStatus('failure');
        } else if (finalStatus === 'pending' || finalStatus === 'in_process') {
            setStatus('pending');
        } else {
             setStatus('error');
             console.error(`PaymentStatusPage: Unknown status received: ${finalStatus}`);
        }

    }, [searchParams]);

    useEffect(() => {
        if (ordersLoaded && orderId && status !== 'loading') {
            const order = getOrderById(orderId);
            if (!order) {
                // It might take a moment for the order to appear in the context due to Firestore latency
                const timer = setTimeout(() => {
                    const retryOrder = getOrderById(orderId);
                    if (!retryOrder) {
                        setStatus('error');
                        console.error(`PaymentStatusPage: Order with ID ${orderId} not found after delay.`);
                    }
                }, 2000); // Wait 2 seconds and retry
                return () => clearTimeout(timer);
            };

            // Para evitar procesar el mismo pedido varias veces si el usuario recarga la página
            if (order.paymentStatus !== 'pending') {
                console.log(`PaymentStatusPage: Order ${orderId} already processed with status ${order.paymentStatus}.`);
                return;
            }

            if (status === 'success') {
                updateOrderPaymentStatus(orderId, 'approved');
                clearCart();
            } else if (status === 'failure') {
                updateOrderPaymentStatus(orderId, 'rejected');
            } else if (status === 'pending') {
                updateOrderPaymentStatus(orderId, 'pending');
                 clearCart(); // Clear cart on pending as well, as order is created
            }
        }
    }, [status, orderId, ordersLoaded, getOrderById, updateOrderPaymentStatus, clearCart]);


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
            description: 'No se pudo procesar tu pago. Por favor, intenta nuevamente desde el carrito.',
        },
        pending: {
            icon: <Clock className="h-16 w-16 text-yellow-500" />,
            title: 'Pago Pendiente',
            description: 'Tu pago está pendiente de aprobación. Recibirás una notificación cuando se confirme.',
        },
        error: {
            icon: <AlertCircle className="h-16 w-16 text-destructive" />,
            title: 'Error en el Pedido',
            description: 'No pudimos encontrar o verificar los detalles de tu pedido. Por favor, contacta a soporte.',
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
