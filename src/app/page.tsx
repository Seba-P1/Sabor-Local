import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { PantallaDeOportunidad } from "@/components/pantalla-de-oportunidad";
import type { Product } from "@/types";
import { Flame } from "lucide-react";
import { auth } from "@/lib/firebase";
import { currentUser } from "@/lib/auth/server";
import { Button } from "@/components/ui/button";

const sampleProducts: Product[] = [
    {
      id: "1",
      name: "Pizza Muzzarella Grande",
      description: "Clásica pizza de muzzarella con salsa de tomate casera y aceitunas verdes.",
      price: 8500,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "pizza mozzarella",
      category: "Pizzas",
    },
    {
      id: "2",
      name: "Hamburguesa Doble Cheddar",
      description: "Doble medallón de carne, doble cheddar, panceta y salsa especial.",
      price: 7500,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "cheeseburger bacon",
      category: "Hamburguesas",
    },
    {
      id: "3",
      name: "Docena de Empanadas",
      description: "Empanadas de carne cortada a cuchillo, jugosas y sabrosas.",
      price: 9000,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "empanadas meat",
      category: "Empanadas",
    },
    {
      id: "4",
      name: "Sandwich de Milanesa Completo",
      description: "Milanesa de ternera, lechuga, tomate, jamón, queso y huevo frito.",
      price: 6800,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "schnitzel sandwich",
      category: "Sándwiches",
    },
     {
      id: "5",
      name: "Sushi - 20 Piezas Variadas",
      description: "Selección del chef con 20 piezas de sushi fresco y rolls.",
      price: 12500,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "sushi assortment",
      category: "Sushi",
    },
    {
      id: "6",
      name: "1/4 kg de Helado Artesanal",
      description: "Dos sabores a elección del mejor helado artesanal.",
      price: 3500,
      image: "https://placehold.co/600x400.png",
      dataAiHint: "ice cream",
      category: "Helados",
    },
];

const categories = ["Pizzas", "Hamburguesas", "Empanadas", "Sushi", "Ensaladas", "Postres", "Sándwiches", "Helados", "Panaderías"];

export default async function Home() {
  const user = await currentUser();

  // Si el usuario no está logueado, mostramos la pantalla de oportunidad.
  if (!user) {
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

  // Si el usuario está logueado, mostramos los productos de ejemplo.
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
            {sampleProducts.map((product) => (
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
