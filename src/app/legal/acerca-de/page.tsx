
import { LegalPageLayout } from "@/components/legal-page-layout";
import { Info } from "lucide-react";

export default function AcercaDePage() {
    return (
        <LegalPageLayout 
            title="Acerca de Nosotros"
            subtitle="Conectando la Comunidad"
            icon={<Info className="h-8 w-8" />}
        >
            <p className="lead">En SaborLocal-RC, somos un equipo apasionado por la gastronomía local y el desarrollo de nuestra comunidad.</p>
            <p>En base a ver tanta cantidad de gente vendiendo sus productos en grupos de Facebook y ver que la diversidad de ofertas no están unificadas en un único lugar, creímos viable encontrarles un lugar. Somos emprendedores, desarrolladores, amantes de la buena comida local con una visión clara: potenciar los sabores auténticos de Río Colorado y brindar una plataforma accesible para que productores y consumidores se encuentren.</p>
            <p>También así dar lugar a que las personas puedan trabajar tanto desde el punto de vista productor, y también como repartidor, que permite acceder a personas que tengan alguna movilidad y esten interesadas en generar ingresos extra a trabajar en esta función tan demandante.</p>
            
            <h3 className="font-bold mt-8 mb-4 text-xl">Nuestra Historia</h3>
            <p>Nuestra historia comenzó con la simple idea de que la mejor comida a menudo se encuentra en nuestros propios barrios. Vimos la necesidad de una herramienta que simplificara el proceso de compra y venta de alimentos caseros y artesanales, apoyando a los pequeños emprendedores, ofreciendo opciones frescas y de calidad a los vecinos. Así nació SaborLocal-RC, un proyecto que busca no solo facilitar transacciones, sino construir puentes, fortalecer la economía local y celebrar la riqueza culinaria de nuestra región.</p>
            
            <h3 className="font-bold mt-8 mb-4 text-xl">Nuestro Compromiso</h3>
            <p>Creemos firmemente en el poder de la conexión local. Nuestro compromiso es aportar a la comunidad de Río Colorado una plataforma confiable, segura y fácil de usar, donde la calidad, la transparencia y el apoyo mutuo sean los pilares.</p>
        </LegalPageLayout>
    );
}
