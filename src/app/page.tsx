import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import type { Product } from "@/types";
import { Flame } from "lucide-react";

// Forzamos el estado vacío para la demostración. 
// En un caso real, aquí iría la llamada a la base de datos.
const products: Product[] = [];

// Lista actualizada de categorías
const categories = ["Pizzas", "Hamburguesas", "Empanadas", "Sushi", "Ensaladas", "Postres", "Sándwiches", "Helados", "Panaderías"];

export default function Home() {
  // Si no hay productos, mostramos la pantalla de oportunidad.
  if (products.length === 0) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <main className="flex-grow">
          <PantallaDeOportunidad />
        </main>
        <footer className="bg-muted/50 text-muted-foreground text-center p-6">
          <p>&copy; 2024 SaborLocalRC. Todos los derechos reservados.</p>
        </footer>
      </div>
    );
  }

  // Si hay productos, mostramos la grilla de productos.
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <section className="mb-12">
          <h2 className="text-3xl font-bold mb-4 font-headline flex items-center gap-2">
            <Flame className="text-primary" />
            Categorías Populares
          </h2>
          <div className="flex flex-wrap gap-3">
            {categories.map((category) => (
              <Button key={category} variant="outline" className="rounded-full text-base px-5 py-2 transition-transform transform hover:scale-105">
                {category}
              </Button>
            ))}
          </div>
        </section>
        <section>
          <h2 className="text-3xl font-bold mb-8 font-headline">Nuestros Productos</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </main>
      <footer className="bg-muted/50 text-muted-foreground text-center p-6 mt-12">
        <p>&copy; 2024 SaborLocalRC. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
