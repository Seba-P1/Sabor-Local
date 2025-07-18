
import { LegalPageLayout } from "@/components/legal-page-layout";
import { FileText } from "lucide-react";

export default function TerminosPage() {
    return (
        <LegalPageLayout title="Términos y Condiciones de Uso" icon={<FileText className="h-8 w-8" />}>
            <p className="lead">Bienvenido/a a SaborLocal-RC. Estos Términos y Condiciones de Uso ("Términos") rigen tu acceso y uso de la aplicación móvil y plataforma web SaborLocal-RC ("la Aplicación"). Al acceder o utilizar la Aplicación, aceptas cumplir con estos Términos, nuestra Política de Privacidad y todas las leyes y regulaciones aplicables. Si no estás de acuerdo con estos Términos, no debes utilizar la Aplicación.</p>

            <h3>1. Aceptación de los Términos</h3>
            <p>El uso de la Aplicación implica la aceptación plena y sin reservas de estos Términos. Es obligatorio aceptar estos Términos al crear tu cuenta, ya sea como comprador o vendedor.</p>

            <h3>2. Descripción del Servicio</h3>
            <p>SaborLocal-RC es una plataforma que facilita la conexión entre vendedores locales de comida y compradores, permitiendo la compraventa de productos gastronómicos. SaborLocal-RC actúa como un intermediario tecnológico y no es el productor, distribuidor o vendedor directo de los productos ofrecidos.</p>

            <h3>3. Reglas de Uso para Compradores y Vendedores</h3>
            <ul>
                <li><strong>Registro de Cuenta:</strong> Debes proporcionar información veraz, completa y actualizada para el registro. Eres responsable de mantener la confidencialidad de tu contraseña.</li>
                <li><strong>Comportamiento Aceptable:</strong> Te comprometes a utilizar la Aplicación de manera ética y legal, respetando a otros usuarios y no realizando actividades fraudulentas, difamatorias o que violen derechos de terceros.</li>
                <li><strong>Calificaciones y Reseñas:</strong> Los usuarios pueden dejar calificaciones y reseñas. Estas deben ser honestas, objetivas y no difamatorias. SaborLocal-RC se reserva el derecho de eliminar contenido inapropiado.</li>
            </ul>

            <h3>4. Límites de Responsabilidad de la Aplicación</h3>
            <ul>
                <li><strong>Calidad de Productos:</strong> SaborLocal-RC no es responsable de la calidad, seguridad, legalidad o veracidad de los productos ofrecidos por los vendedores. La responsabilidad recae exclusivamente en el vendedor.</li>
                <li><strong>Transacciones:</strong> SaborLocal-RC no es parte de las transacciones de compraventa entre compradores y vendedores. La aplicación no asume responsabilidad por disputas, fraudes o incumplimientos contractuales entre usuarios.</li>
                <li><strong>Funcionamiento de Terceros:</strong> No somos responsables por el funcionamiento, disponibilidad o políticas de privacidad de servicios de terceros como Mercado Pago o enlaces externos.</li>
                <li><strong>Disponibilidad de la Aplicación:</strong> SaborLocal-RC se esforzará por mantener la Aplicación disponible, pero no garantiza un funcionamiento ininterrumpido o libre de errores.</li>
            </ul>

            <h3>5. Reglas de Uso de Pagos</h3>
            <ul>
                <li>Todas las transacciones se realizan a través de Mercado Pago. Al utilizar Mercado Pago, aceptas sus propios términos y condiciones.</li>
                <li>SaborLocal-RC no almacena información de tarjetas de crédito o débito.</li>
                <li>Los vendedores son los únicos responsables de los cobros y de cumplir con sus obligaciones fiscales.</li>
            </ul>
            
            <h3>6. Gestión de Entregas y Reclamos</h3>
            <ul>
                <li>La coordinación de las entregas es responsabilidad exclusiva del vendedor y del comprador. SaborLocal-RC puede ofrecer herramientas para facilitar la comunicación.</li>
                <li>Los reclamos relacionados con productos, entregas o calidad deben ser dirigidos directamente al vendedor. En caso de disputas de pago, Mercado Pago es el canal de resolución.</li>
            </ul>

            <h3>7. Finalización o Suspensión de Cuentas</h3>
            <ul>
                <li>SaborLocal-RC se reserva el derecho de suspender o finalizar tu cuenta, de forma temporal o permanente, sin previo aviso, si detectamos un incumplimiento de estos Términos, actividades fraudulentas, o cualquier acción que ponga en riesgo la integridad de la plataforma o la comunidad.</li>
                <li>Puedes solicitar la eliminación de tu cuenta en cualquier momento contactándonos.</li>
            </ul>

            <h3>8. Propiedad Intelectual</h3>
            <p>Todo el contenido de la Aplicación (diseño, código, textos, gráficos, logos) es propiedad de SaborLocal-RC o de sus licenciantes y está protegido por leyes de propiedad intelectual.</p>

            <h3>9. Modificaciones de los Términos</h3>
            <p>Nos reservamos el derecho de modificar estos Términos en cualquier momento. Te notificaremos sobre cambios sustanciales mediante la Aplicación o por correo electrónico. El uso continuado de la Aplicación después de la publicación de las modificaciones constituirá tu aceptación de los nuevos Términos.</p>

            <h3>10. Ley Aplicable y Jurisdicción</h3>
            <p>Estos Términos se rigen por las leyes de Argentina, Provincia de Río Negro. Cualquier disputa derivada de estos Términos será sometida a la jurisdicción de los tribunales competentes de Río Colorado, Río Negro.</p>

            <p className="mt-6 text-sm text-muted-foreground"><strong>Fecha de Última Actualización:</strong> 18 de julio de 2025</p>
        </LegalPageLayout>
    );
}
