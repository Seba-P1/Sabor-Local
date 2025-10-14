
'use client';

import { type ReactNode } from "react";

interface LegalPageLayoutProps {
    title: string;
    icon: ReactNode;
    children: ReactNode;
}

export function LegalPageLayout({ title, icon, children }: LegalPageLayoutProps) {
    return (
        <div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
            <header className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-8 pt-12 md:pt-0">
                 <div className="bg-primary/10 p-3 sm:p-4 rounded-full text-primary flex-shrink-0">
                    {icon}
                </div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold font-headline text-foreground">{title}</h1>
            </header>
            <div className="prose prose-base sm:prose-lg max-w-none prose-p:text-muted-foreground prose-headings:text-foreground prose-strong:text-foreground prose-ul:text-muted-foreground prose-a:text-primary hover:prose-a:underline">
                {children}
            </div>
        </div>
    )
}
