
import { LegalPageLayout } from "@/components/legal-page-layout";
import { CreditCard } from "lucide-react";

export default function PagosPage() {
    return (
        <LegalPageLayout title="Gestión de Pagos y Cobros con Mercado Pago" icon={<CreditCard className="h-8 w-8" />}>
            <p className="lead">En SaborLocal-RC, hemos elegido Mercado Pago como nuestro aliado exclusivo para la gestión de todos los pagos y cobros. Esta integración garantiza la seguridad, transparencia y eficiencia en cada transacción, ofreciéndote múltiples medios de pago y la confianza de una plataforma líder en la región.</p>
            
            <h3>1. Seguridad y Medios de Pago</h3>
            <p>Todos los pagos realizados en SaborLocal-RC se procesan íntegramente a través de la pasarela segura de Mercado Pago integrada en el carrito de compras. Esto significa que tu información financiera está protegida por los protocolos de seguridad más avanzados. Mercado Pago acepta una amplia variedad de medios de pago, incluyendo tarjetas de crédito, débito, y saldo en cuenta de Mercado Pago.</p>
            
            <h3>2. Conexión de Cuentas para Vendedores</h3>
            <p>Para poder publicar y vender tus productos en SaborLocal-RC, es obligatorio que conectes tu cuenta de Mercado Pago a tu perfil de vendedor. Este proceso es sencillo y se realiza desde la sección "Perfil" dentro de tu panel de vendedor. Una vez vinculada, tus cobros se acreditarán directamente en tu cuenta de Mercado Pago.</p>
            
            <h3>3. Pagos Directos a Vendedores</h3>
            <p>Es fundamental entender que los compradores realizan los pagos directamente al vendedor a través de la infraestructura de Mercado Pago. SaborLocal-RC actúa como facilitador de la conexión entre ambas partes, pero no interviene ni retiene fondos de las transacciones.</p>
            
            <h3>4. Política de Comisiones de SaborLocal-RC</h3>
            <p>Actualmente, SaborLocal-RC cobra comisiones sobre las ventas realizadas por los vendedores a través de la plataforma de un 8.8% del valor total de la venta. Nuestro objetivo es apoyar el crecimiento de los emprendimientos locales. Mercado Pago puede aplicar sus propias tarifas y comisiones por el procesamiento de pagos, las cuales son ajenas a SaborLocal-RC que rondan los 7% y estas están incluidas al precio a cargo del COMPRADOR y pueden ser consultadas directamente en los términos y condiciones de Mercado Pago. De esta manera las comisiones son repartidas entre "Comprador y Mercado Pago" y "Vendedor y SaborLocal-RC", dando lugar a una distribución de ganancias correcta y beneficiosa para todos. Ya que las mismas son utilizadas para el mantenimiento y gastos de pagina, servidores, conexiones con las tecnologías implementadas en la plataforma.</p>
            
            <h3>5. Gestión de Reclamos y Problemas</h3>
            <p>En caso de cualquier problema o reclamo relacionado con un pago o cobro, la gestión se realizará directamente a través de la plataforma de Mercado Pago, que cuenta con sus propios mecanismos de resolución de disputas para proteger tanto a compradores como a vendedores. SaborLocal-RC podrá brindar asistencia y mediación en la comunicación, pero la resolución final del conflicto financiero recae en Mercado Pago. Te recomendamos familiarizarte con las políticas de protección al comprador y vendedor de Mercado Pago.</p>
        </LegalPageLayout>
    );
}
