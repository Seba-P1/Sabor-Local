
import { LegalPageLayout } from "@/components/legal-page-layout";
import { FileText } from "lucide-react";

export default function TerminosPage() {
    return (
        <LegalPageLayout 
            title="Términos y Condiciones"
            subtitle="Las reglas de nuestra comunidad"
            icon={<FileText className="h-8 w-8" />}
        >
            <p className="lead">Bienvenido/a a SaborLocal-RC. Estos Términos y Condiciones rigen tu acceso y uso de la aplicación. Al utilizarla, aceptas cumplir con estos Términos, nuestra Política de Privacidad y todas las leyes aplicables.</p>

            <div className="space-y-6 mt-8">
                <div>
                    <h4 className="font-semibold text-lg">1. Aceptación y Descripción del Servicio</h4>
                    <p className="text-muted-foreground mt-1">SaborLocal-RC es una plataforma que facilita la conexión entre vendedores locales de comida y compradores. Actuamos como un intermediario tecnológico y no somos el productor o vendedor directo de los productos ofrecidos. El uso de la Aplicación implica la aceptación plena y sin reservas de estos Términos.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">2. Reglas de Uso</h4>
                    <ul className="list-disc list-inside text-muted-foreground mt-2 space-y-1">
                        <li><strong>Cuentas:</strong> Debes proporcionar información veraz y mantener la confidencialidad de tu contraseña.</li>
                        <li><strong>Comportamiento:</strong> Te comprometes a usar la app de manera ética, respetando a otros usuarios y no realizando actividades fraudulentas.</li>
                        <li><strong>Calificaciones:</strong> Las reseñas deben ser honestas y objetivas. Nos reservamos el derecho de eliminar contenido inapropiado.</li>
                    </ul>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">3. Límites de Responsabilidad</h4>
                     <ul className="list-disc list-inside text-muted-foreground mt-2 space-y-1">
                        <li><strong>Calidad de Productos:</strong> SaborLocal-RC no es responsable de la calidad, seguridad o legalidad de los productos, ya que esta recae exclusivamente en el vendedor.</li>
                        <li><strong>Transacciones:</strong> No somos parte de la transacción de compraventa ni responsables de disputas entre usuarios.</li>
                        <li><strong>Funcionamiento de Terceros:</strong> No somos responsables por el funcionamiento o políticas de servicios de terceros como Mercado Pago.</li>
                        <li><strong>Disponibilidad:</strong> Nos esforzamos por mantener la Aplicación disponible, pero no garantizamos un funcionamiento ininterrumpido.</li>
                    </ul>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">4. Pagos, Entregas y Reclamos</h4>
                     <ul className="list-disc list-inside text-muted-foreground mt-2 space-y-1">
                        <li>Todas las transacciones se realizan a través de Mercado Pago, y al usarlo, aceptas sus términos.</li>
                        <li>La coordinación de entregas y los reclamos sobre productos son responsabilidad del vendedor y el comprador.</li>
                         <li>Los vendedores son los únicos responsables de los cobros y de cumplir con sus obligaciones fiscales.</li>
                    </ul>
                </div>
                 <div>
                    <h4 className="font-semibold text-lg">5. Suspensión de Cuentas</h4>
                    <p className="text-muted-foreground mt-1">Nos reservamos el derecho de suspender o finalizar cuentas que incumplan estos Términos o pongan en riesgo la integridad de la plataforma.</p>
                </div>
                 <div>
                    <h4 className="font-semibold text-lg">6. Propiedad Intelectual y Modificaciones</h4>
                    <p className="text-muted-foreground mt-1">Todo el contenido de la aplicación es propiedad de SaborLocal-RC. Nos reservamos el derecho de modificar estos Térmicos, notificando a los usuarios de cambios sustanciales.</p>
                </div>
                 <div>
                    <h4 className="font-semibold text-lg">7. Ley Aplicable y Jurisdicción</h4>
                    <p className="text-muted-foreground mt-1">Estos Términos se rigen por las leyes de Argentina. Cualquier disputa será sometida a los tribunales competentes de Río Colorado, Río Negro.</p>
                </div>
            </div>
            
            <p className="mt-8 text-sm text-muted-foreground/80"><strong>Fecha de Última Actualización:</strong> 18 de julio de 2025</p>
        </LegalPageLayout>
    );
}
