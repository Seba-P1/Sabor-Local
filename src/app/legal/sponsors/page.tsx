
import { LegalPageLayout } from "@/components/legal-page-layout";
import { Handshake } from "lucide-react";

export default function SponsorsPage() {
    return (
        <LegalPageLayout title="Nuestros Colaboradores y Sponsors Locales" icon={<Handshake className="h-8 w-8" />}>
            <p className="lead">En SaborLocal-RC, valoramos el apoyo de quienes impulsan el desarrollo de nuestra comunidad.</p>
            <p>Esta sección es un agradecimiento a los comercios locales, instituciones y organizaciones que confían en nuestro proyecto y contribuyen a su crecimiento. Su apoyo es fundamental para que SaborLocal-RC pueda seguir conectando a los productores con los consumidores de Río Colorado.</p>
            <p>Todos los interesados en colaborar con el proyecto pueden contactarnos y coordinar.</p>

            <div className="mt-8 p-6 bg-muted rounded-lg text-center">
                <h3 className="font-bold text-lg mb-2">Agradecemos a:</h3>
                <p className="text-muted-foreground">[Espacio para logos de sponsors, texto corto o enlaces]</p>
            </div>
        </LegalPageLayout>
    );
}
