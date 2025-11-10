
"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

interface CategoryCardProps {
  category: string;
  isSelected: boolean;
  onClick: () => void;
}

/**
 * Normaliza el nombre de una categoría para que coincida con el nombre del archivo SVG.
 * Ej: "Papas fritas" -> "papas%20fritas"
 */
const normalizeCategoryName = (name: string) => {
  return name.toLowerCase()
    .replace(/ /g, '%20') // Codifica los espacios para URLs
    .replace(/[áäâà]/g, 'a')
    .replace(/[éëêè]/g, 'e')
    .replace(/[íïîì]/g, 'i')
    .replace(/[óöôò]/g, 'o')
    .replace(/[úüûù]/g, 'u');
};

export function CategoryCard({ category, isSelected, onClick }: CategoryCardProps) {
  const svgPath = `/${normalizeCategoryName(category)}.svg`;

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center p-2 rounded-lg transition-all duration-200 w-28 h-28 group",
        "bg-transparent" // Fondo siempre transparente
      )}
      aria-label={`Filtrar por ${category}`}
    >
      <div className="relative h-16 w-20 mb-1">
        <Image
          src={svgPath}
          alt={`Ícono de ${category}`}
          fill
          className="object-contain"
          unoptimized // Esencial para que los SVGs se muestren correctamente
        />
      </div>
      <p className={cn(
        "text-xs font-semibold text-center truncate w-full text-foreground",
        isSelected ? "text-primary" : "text-foreground group-hover:text-primary"
      )}>
        {category}
      </p>
    </button>
  );
}
