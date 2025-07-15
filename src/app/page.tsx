import Image from "next/image";
import { Header } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import type { Product } from "@/types";
import { Flame } from "lucide-react";

const products: Product[] = [
  {
    id: "1",
    name: "Pizza Muzzarella",
    description: "Clásica pizza con salsa de tomate y muzzarella.",
    price: 3500,
    image: "https://placehold.co/600x400.png",
    dataAiHint: "pizza cheese",
    category: "Pizzas",
  },
  {
    id: "2",
    name: "Hamburguesa Clásica",
    description: "Carne, lechuga, tomate, queso y pan de sésamo.",
    price: 2800,
    image: "https://placehold.co/600x400.png",
    dataAiHint: "classic hamburger",
    category: "Hamburguesas",
  },
  {
    id: "3",
    name: "Empanadas de Carne",
    description: "Docena de empanadas de carne cortada a cuchillo.",
    price: 4200,
    image: "https://placehold.co/600x400.png",
    dataAiHint: "meat empanadas",
    category: "Empanadas",
  },
  {
    id: "4",
    name: "Sushi Combinado",
    description: "15 piezas de sushi variado.",
    price: 5500,
    image: "https://placehold.co/600x400.png",
    dataAiHint: "sushi combo",
    category: "Sushi",
  },
  {
    id: "5",
    name: "Ensalada César",
    description: "Pollo grillado, lechuga, croutones y aderezo.",
    price: 2600,
    image: "https://placehold.co/600x400.png",
    dataAiHint: "caesar salad",
    category: "Ensaladas",
  },
  {
    id: "6",
    name: "Tiramisú",
    description: "Postre italiano con mascarpone y café.",
    price: 1800,
    image: "https://placehold.co/600x400.png",
    dataAiHint: "tiramisu dessert",
    category: "Postres",
  },
    {
    id: "7",
    name: "Pizza Napolitana",
    description: "Muzzarella, rodajas de tomate y ajo.",
    price: 3800,
    image: "https://placehold.co/600x400.png",
    dataAiHint: "neapolitan pizza",
    category: "Pizzas",
  },
  {
    id: "8",
    name: "Hamburguesa Doble Cheddar",
    description: "Doble carne, doble cheddar y panceta crocante.",
    price: 3500,
    image: "https://placehold.co/600x400.png",
    dataAiHint: "double hamburger",
    category: "Hamburguesas",
  },
];

const categories = ["Pizzas", "Hamburguesas", "Empanadas", "Sushi", "Ensaladas", "Postres"];

export default function Home() {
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
