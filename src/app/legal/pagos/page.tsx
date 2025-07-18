
import { LegalPageLayout } from "@/components/legal-page-layout";
import { CreditCard } from "lucide-react";

export default function PagosPage() {
    return (
        <LegalPageLayout title="Gestión de Pagos y Cobros con Mercado Pago" icon={<CreditCard className="h-8 w-8" />}>
            <p className="lead">En SaborLocal-RC, hemos elegido Mercado Pago como nuestro aliado exclusivo para la gestión de todos los pagos y cobros. Esta integración garantiza la seguridad, transparencia y eficiencia en cada transacción.</p>
            
            <div className="space-y-6 mt-8">
                <div>
                    <h4 className="font-semibold text-lg">1. Seguridad y Medios de Pago</h4>
                    <p className="text-muted-foreground mt-1">Todos los pagos se procesan a través de la pasarela segura de Mercado Pago. Tu información financiera está protegida por los protocolos más avanzados. Se aceptan tarjetas de crédito, débito y saldo en cuenta.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">2. Conexión de Cuentas para Vendedores</h4>
                    <p className="text-muted-foreground mt-1">Es obligatorio que los vendedores conecten su cuenta de Mercado Pago desde su perfil para poder publicar y vender productos. Una vez vinculada, los cobros se acreditan directamente en su cuenta.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">3. Pagos Directos a Vendedores</h4>
                    <p className="text-muted-foreground mt-1">Los compradores realizan los pagos directamente al vendedor a través de la infraestructura de Mercado Pago. SaborLocal-RC actúa como facilitador de la conexión, pero no interviene ni retiene fondos de las transacciones.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">4. Política de Comisiones</h4>
                    <p className="text-muted-foreground mt-1">SaborLocal-RC cobra una comisión del 8.8% sobre el valor total de la venta, que se destina al mantenimiento y mejora de la plataforma. Adicionalmente, Mercado Pago aplica sus propias tarifas por procesamiento (aprox. 7%), que son asumidas por el comprador en el precio final. Esta estructura distribuye los costos de manera equitativa.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">5. Gestión de Reclamos y Problemas</h4>
                    <p className="text-muted-foreground mt-1">Cualquier problema relacionado con un pago se gestiona a través de la plataforma de Mercado Pago, que cuenta con sus propios mecanismos de resolución de disputas para proteger a ambas partes. SaborLocal-RC puede asistir en la comunicación, pero la resolución final recae en Mercado Pago.</p>
                </div>
            </div>
        </LegalPageLayout>
    );
}
