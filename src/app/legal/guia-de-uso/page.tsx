
import { LegalPageLayout } from "@/components/legal-page-layout";
import { Compass } from "lucide-react";

export default function GuiaDeUsoPage() {
    return (
        <LegalPageLayout 
            title="Guía de Uso"
            subtitle="Tu brújula en SaborLocal-RC"
            icon={<Compass className="h-8 w-8" />}
        >
            <p className="lead">Bienvenido/a a SaborLocal-RC, tu plataforma para conectar con la mejor oferta gastronómica local. Esta guía te ayudará a navegar por la aplicación y aprovechar al máximo sus funcionalidades, ya seas comprador o vendedor.</p>
            
            <hr className="my-8 border-border" />

            <h2 className="font-bold text-2xl mb-6">Para Compradores: Descubre y Disfruta</h2>
            
            <div className="space-y-6">
                <div>
                    <h4 className="font-semibold text-lg">1. Cómo Registrarte</h4>
                    <p className="text-muted-foreground mt-1"><strong>Acción:</strong> Descarga la aplicación y selecciona "Registrarse". Completa los campos solicitados (email, contraseña). Recibirás un correo de verificación para activar tu cuenta.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">2. Cómo Buscar Productos</h4>
                    <p className="text-muted-foreground mt-1"><strong>Acción:</strong> Utiliza la barra de búsqueda o explora las categorías disponibles. También aparecen productos directamente en la pantalla principal. Puedes filtrar por tipo de comida, distancia o vendedor para descubrir opciones deliciosas cerca de ti.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">3. Cómo Hacer Pedidos</h4>
                    <p className="text-muted-foreground mt-1"><strong>Acción:</strong> Selecciona los productos deseados y añádelos al carrito. Revisa tu pedido, dirección de entrega y método de pago antes de confirmar.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">4. Cómo Pagar con Mercado Pago</h4>
                    <p className="text-muted-foreground mt-1"><strong>Acción:</strong> Elige Mercado Pago como tu método de pago al finalizar la compra. Serás redirigido a la pasarela segura de Mercado Pago para completar la transacción. Admite diversos medios de pago.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">5. Cómo Dejar Calificaciones</h4>
                    <p className="text-muted-foreground mt-1"><strong>Acción:</strong> Una vez recibido tu pedido, podrás calificar al vendedor y el producto. Tu opinión es valiosa para la comunidad y ayuda a otros compradores a tomar decisiones informadas.</p>
                </div>
            </div>

            <hr className="my-8 border-border" />

            <h2 className="font-bold text-2xl mb-6">Para Vendedores: Expande tu Negocio Local</h2>
            
            <div className="space-y-6">
                 <div>
                    <h4 className="font-semibold text-lg">1. Cómo Registrarte</h4>
                    <p className="text-muted-foreground mt-1"><strong>Acción:</strong> Descarga la aplicación y ve al "Panel de Vendedor". Completa tu perfil comercial, incluyendo datos de contacto y descripción de tu emprendimiento. Tus datos personales no se compartirán hasta que se confirme una compra.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">2. Cómo Cargar Productos</h4>
                    <p className="text-muted-foreground mt-1"><strong>Acción:</strong> Accede a la sección "Productos" en tu perfil de vendedor. Sube fotos de alta calidad, describe tus platos, establece precios y stock. También puedes configurar el costo de envío.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">3. Cómo Recibir Pedidos</h4>
                    <p className="text-muted-foreground mt-1"><strong>Acción:</strong> Recibirás notificaciones en tiempo real sobre nuevos pedidos. Gestiona tus pedidos desde el panel de "Ventas": acepta, prepara y actualiza el estado. Para los envíos, puedes crear alertas para que los repartidores disponibles las acepten.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">4. Cómo Conectarse a Mercado Pago</h4>
                    <p className="text-muted-foreground mt-1"><strong>Acción:</strong> Dirígete a tu "Perfil" de vendedor. Vincula tu cuenta de Mercado Pago para procesar cobros de forma segura. Es un paso indispensable para poder vender.</p>
                </div>
                 <div>
                    <h4 className="font-semibold text-lg">5. Cómo Gestionar Entregas y Calificaciones</h4>
                    <p className="text-muted-foreground mt-1"><strong>Acción:</strong> Coordina la entrega y asegura la calidad del servicio. Mantén una comunicación fluida. Las calificaciones positivas de los compradores mejorarán tu reputación en la plataforma.</p>
                </div>
            </div>
        </LegalPageLayout>
    );
}
