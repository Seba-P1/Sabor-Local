
import { LegalPageLayout } from "@/components/legal-page-layout";
import { Compass } from "lucide-react";

export default function GuiaDeUsoPage() {
    return (
        <LegalPageLayout title="Guía de Uso de SaborLocal-RC" icon={<Compass className="h-8 w-8" />}>
            <p className="lead">Bienvenido/a a SaborLocal-RC, tu plataforma para conectar con la mejor oferta gastronómica local. Esta guía te ayudará a navegar por la aplicación y aprovechar al máximo sus funcionalidades, ya seas comprador o vendedor.</p>
            
            <hr className="my-8" />

            <h2>Para Compradores: Descubre y Disfruta</h2>
            
            <h3>1. Cómo Registrarte</h3>
            <p><strong>Acción:</strong> Descarga la aplicación y selecciona "Registrarse".</p>
            <p><strong>Descripción:</strong> Completa los campos solicitados (email, contraseña). Recibirás un correo de verificación para activar tu cuenta.</p>
            
            <h3>2. Cómo Buscar Productos</h3>
            <p><strong>Acción:</strong> Utiliza la barra de búsqueda o explora las categorías disponibles. También aparecen productos directamente en la pantalla principal.</p>
            <p><strong>Descripción:</strong> Puedes filtrar por tipo de comida, distancia o vendedor. Descubre opciones deliciosas cerca de ti.</p>
            
            <h3>3. Cómo Hacer Pedidos</h3>
            <p><strong>Acción:</strong> Selecciona los productos deseados y añádelos al carrito.</p>
            <p><strong>Descripción:</strong> Revisa tu pedido, dirección de entrega y método de pago antes de confirmar.</p>
            
            <h3>4. Cómo Pagar con Mercado Pago</h3>
            <p><strong>Acción:</strong> Elige Mercado Pago como tu método de pago al finalizar la compra.</p>
            <p><strong>Descripción:</strong> Serás redirigido a la pasarela segura de Mercado Pago para completar la transacción dentro de la app de SaborLocal-RC. Admite diversos medios de pago.</p>
            
            <h3>5. Cómo Dejar Calificaciones</h3>
            <p><strong>Acción:</strong> Una vez recibido tu pedido, podrás calificar al vendedor y el producto.</p>
            <p><strong>Descripción:</strong> Tu opinión es valiosa para la comunidad. Ayuda a otros compradores a tomar decisiones informadas y a los vendedores a mejorar.</p>

            <hr className="my-8" />

            <h2>Para Vendedores: Expande tu Negocio Local</h2>
            
            <h3>1. Cómo Registrarte</h3>
            <p><strong>Acción:</strong> Descarga la aplicación y selecciona "Registrarse como Vendedor".</p>
            <p><strong>Descripción:</strong> Ve al PANEL DE VENDEDOR. Completa tu perfil comercial, incluyendo datos de contacto y descripción de tu emprendimiento. Tus datos personales no se darán hasta una vez hecho el pago de los productos por seguridad.</p>

            <h3>2. Cómo Cargar Productos</h3>
            <p><strong>Acción:</strong> Accede a la sección "Panel de Vendedor" e ingresa a "Productos" en tu perfil de vendedor.</p>
            <p><strong>Descripción:</strong> Sube fotos de alta calidad, describe tus platos, establece precios y disponibilidad. También puedes agregar el valor de "Envíos" si ofreces, sino lo puedes dejar a cargo del Repartidor.</p>

            <h3>3. Cómo Recibir Pedidos</h3>
            <p><strong>Acción:</strong> Recibirás notificaciones en tiempo real sobre nuevos pedidos.</p>
            <p><strong>Descripción:</strong> Gestiona tus pedidos desde el panel de "Ventas": acepta, prepara y actualiza el estado de la entrega. Si ya está listo para enviar, marca la opción. En la pestaña "Envío" puedes poner alertas de envíos para que los repartidores que estén conectados las puedan aceptar y ponerse en contacto con vos.</p>

            <h3>4. Cómo Conectarse a Mercado Pago</h3>
            <p><strong>Acción:</strong> Dirígete a tu Panel de Vendedor e ingresa en la sección "Perfil".</p>
            <p><strong>Descripción:</strong> Vincula tu cuenta de Mercado Pago para procesar cobros de forma segura y eficiente. Es un paso INDISPENSABLE para publicar tus productos.</p>

            <h3>5. Cómo Gestionar Entregas y Calificaciones</h3>
            <p><strong>Acción:</strong> Coordina la entrega con el comprador y asegura la calidad del servicio.</p>
            <p><strong>Descripción:</strong> Mantén una comunicación fluida. Las calificaciones positivas de los compradores mejorarán tu reputación en la plataforma.</p>
        </LegalPageLayout>
    );
}
