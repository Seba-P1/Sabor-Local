
import { LegalPageLayout } from "@/components/legal-page-layout";
import { ShieldCheck } from "lucide-react";

export default function PrivacidadPage() {
    return (
        <LegalPageLayout title="Política de Privacidad y Seguridad" icon={<ShieldCheck className="h-8 w-8" />}>
            <p className="lead">En SaborLocal-RC, la protección de tu privacidad y la seguridad de tus datos son nuestra máxima prioridad. Esta política detalla cómo recopilamos, usamos, protegemos y, en ciertos casos, compartimos tu información cuando utilizas nuestra aplicación.</p>

            <h3>1. Datos Personales que Recopilamos</h3>
            <p>Al registrarte y utilizar SaborLocal-RC, podemos recopilar la siguiente información personal:</p>
            <ul>
                <li><strong>Información de Registro:</strong> Nombre completo, dirección de correo electrónico, número de teléfono.</li>
                <li><strong>Información de Perfil:</strong> Dirección de envío/ubicación (para compradores), dirección comercial y detalles del emprendimiento (para vendedores).</li>
                <li><strong>Datos de Transacción:</strong> Detalles de los pedidos realizados, historial de compras/ventas (no almacenamos datos sensibles de tarjetas de crédito; estos son gestionados por Mercado Pago).</li>
                <li><strong>Datos de Uso:</strong> Información sobre cómo interactúas con la aplicación, como productos vistos, búsquedas realizadas, tiempo de permanencia.</li>
                <li><strong>Datos Técnicos:</strong> Dirección IP, tipo de dispositivo, sistema operativo.</li>
            </ul>

            <h3>2. Cómo Usamos tus Datos</h3>
            <p>Utilizamos la información recopilada para:</p>
            <ul>
                <li><strong>Operación de la Aplicación:</strong> Permitir el registro, procesar pedidos, facilitar la comunicación entre compradores y vendedores.</li>
                <li><strong>Mejora de la Experiencia:</strong> Personalizar tu experiencia, mostrarte productos relevantes, mejorar nuestras funcionalidades.</li>
                <li><strong>Seguridad:</strong> Proteger la aplicación de fraudes y usos indebidos.</li>
                <li><strong>Comunicación:</strong> Enviarte notificaciones sobre pedidos, actualizaciones de la aplicación o información relevante (con tu consentimiento).</li>
                <li><strong>Cumplimiento Legal:</strong> Cumplir con nuestras obligaciones legales y regulatorias.</li>
            </ul>

            <h3>3. Cómo Protegemos tu Información</h3>
            <p>Implementamos medidas de seguridad robustas para proteger tus datos contra acceso no autorizado, alteración, divulgación o destrucción. Esto incluye:</p>
            <ul>
                <li><strong>Cifrado de Datos:</strong> Uso de protocolos de cifrado para la transmisión de datos sensibles.</li>
                <li><strong>Seguridad en la Nube:</strong> Almacenamiento de datos en plataformas seguras como Firebase Auth y Firestore, que ofrecen sólidas garantías de seguridad.</li>
                <li><strong>Acceso Restringido:</strong> Acceso limitado a la información personal solo para el personal autorizado que lo requiera para el desempeño de sus funciones.</li>
            </ul>

            <h3>4. Enlaces Externos y Servicios de Terceros</h3>
            <p>Nuestra aplicación integra servicios de terceros esenciales para su funcionamiento, como:</p>
            <ul>
                <li><strong>Mercado Pago:</strong> Para el procesamiento seguro de pagos. La información financiera es gestionada directamente por Mercado Pago bajo sus propias políticas de privacidad y seguridad. Te recomendamos revisar sus términos.</li>
                <li><strong>Redes Sociales:</strong> Si interactúas con enlaces a nuestras redes sociales, tus datos estarán sujetos a las políticas de privacidad de esas plataformas.</li>
            </ul>

            <h3>5. Eliminación de Cuenta y Contacto</h3>
            <p>Tienes derecho a solicitar la eliminación de tu cuenta y los datos personales asociados. Para hacerlo, o si tienes alguna pregunta sobre nuestra política de privacidad, por favor contáctanos. Procesaremos tu solicitud de acuerdo con la legislación vigente.</p>

            <h3>6. Cambios en la Política de Privacidad</h3>
            <p>Nos reservamos el derecho de modificar esta política en cualquier momento. Cualquier cambio será comunicado a través de la aplicación o nuestros canales oficiales. El uso continuado de la aplicación después de dichas modificaciones constituirá tu aceptación de los nuevos términos.</p>
        </LegalPageLayout>
    );
}
