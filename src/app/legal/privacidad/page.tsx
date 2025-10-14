
import { LegalPageLayout } from "@/components/legal-page-layout";
import { ShieldCheck } from "lucide-react";

export default function PrivacidadPage() {
    return (
        <LegalPageLayout 
            title="Política de Privacidad"
            subtitle="Cómo cuidamos tus datos"
            icon={<ShieldCheck className="h-8 w-8" />}
        >
            <p className="lead">En SaborLocal-RC, la protección de tu privacidad y la seguridad de tus datos son nuestra máxima prioridad. Esta política detalla cómo recopilamos, usamos, protegemos y, en ciertos casos, compartimos tu información cuando utilizas nuestra aplicación.</p>

            <div className="space-y-6 mt-8">
                <div>
                    <h4 className="font-semibold text-lg">1. Datos Personales que Recopilamos</h4>
                    <p className="text-muted-foreground mt-2">Al registrarte y utilizar SaborLocal-RC, podemos recopilar la siguiente información personal:</p>
                    <ul className="list-disc list-inside text-muted-foreground mt-2 space-y-1">
                        <li><strong>Información de Registro:</strong> Nombre, email, número de teléfono.</li>
                        <li><strong>Información de Perfil:</strong> Dirección de envío/ubicación (para compradores), dirección comercial (para vendedores).</li>
                        <li><strong>Datos de Transacción:</strong> Detalles de pedidos (no almacenamos datos de tarjetas, son gestionados por Mercado Pago).</li>
                        <li><strong>Datos de Uso y Técnicos:</strong> Interacciones con la app, tipo de dispositivo, etc., para mejorar el servicio.</li>
                    </ul>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">2. Cómo Usamos tus Datos</h4>
                     <p className="text-muted-foreground mt-2">Utilizamos la información recopilada para:</p>
                    <ul className="list-disc list-inside text-muted-foreground mt-2 space-y-1">
                        <li><strong>Operación de la Aplicación:</strong> Para procesar pedidos y facilitar la comunicación.</li>
                        <li><strong>Mejora de la Experiencia:</strong> Para personalizar el contenido y optimizar la app.</li>
                        <li><strong>Seguridad:</strong> Para proteger la plataforma de fraudes.</li>
                        <li><strong>Comunicación:</strong> Para enviarte notificaciones relevantes sobre tus pedidos y la app.</li>
                         <li><strong>Cumplimiento Legal:</strong> Para cumplir con nuestras obligaciones legales y regulatorias.</li>
                    </ul>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">3. Cómo Protegemos tu Información</h4>
                    <p className="text-muted-foreground mt-1">Implementamos medidas de seguridad robustas, incluyendo cifrado de datos y almacenamiento en plataformas seguras como Firebase, para proteger tu información contra accesos no autorizados.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">4. Servicios de Terceros</h4>
                    <p className="text-muted-foreground mt-1">Utilizamos Mercado Pago para el procesamiento de pagos. La información financiera es gestionada directamente por ellos bajo sus propias políticas de privacidad, las cuales te recomendamos revisar.</p>
                </div>
                <div>
                    <h4 className="font-semibold text-lg">5. Eliminación de Cuenta y Contacto</h4>
                    <p className="text-muted-foreground mt-1">Tienes derecho a solicitar la eliminación de tu cuenta y datos personales. Si tienes alguna pregunta, por favor contáctanos.</p>
                </div>
                 <div>
                    <h4 className="font-semibold text-lg">6. Cambios en la Política</h4>
                    <p className="text-muted-foreground mt-1">Nos reservamos el derecho de modificar esta política. Cualquier cambio será comunicado a través de la aplicación. El uso continuado de la app implica la aceptación de los nuevos términos.</p>
                </div>
            </div>
        </LegalPageLayout>
    );
}
