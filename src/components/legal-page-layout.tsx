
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
                <Button asChild variant="ghost" className="text-muted-foreground hover:text-primary">
                    <Link href="/legal" className="flex items-center text-sm">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Volver al Centro de Ayuda
                    </Link>
                </Button>
            </div>
            <header className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-8">
                 <div className="bg-primary/10 p-4 rounded-full text-primary flex-shrink-0">
                    {icon}
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold font-headline text-foreground">{title}</h1>
            </header>
            <div className="prose prose-lg max-w-none prose-p:text-muted-foreground prose-headings:text-foreground prose-strong:text-foreground prose-ul:text-muted-foreground prose-a:text-primary hover:prose-a:underline">
                {children}
            </div>
        </div>
    )
}
