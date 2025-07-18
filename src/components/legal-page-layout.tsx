
'use client';

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { type ReactNode } from "react";
import { Button } from "./ui/button";

interface LegalPageLayoutProps {
    title: string;
    icon: ReactNode;
    children: ReactNode;
}

export function LegalPageLayout({ title, icon, children }: LegalPageLayoutProps) {
    return (
        <div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
            <div className="mb-8">
                <Button asChild variant="ghost">
                    <Link href="/legal" className="flex items-center text-sm text-muted-foreground hover:text-primary">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Volver al Centro de Ayuda
                    </Link>
                </Button>
            </div>
            <div className="flex items-center gap-4 mb-6">
                 <div className="bg-primary/10 p-4 rounded-full text-primary">
                    {icon}
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold font-headline">{title}</h1>
            </div>
            <div className="prose prose-lg max-w-none text-foreground prose-h2:font-bold prose-h2:text-xl prose-h3:font-semibold prose-h3:text-lg prose-strong:text-foreground prose-a:text-primary hover:prose-a:underline">
                {children}
            </div>
        </div>
    )
}
