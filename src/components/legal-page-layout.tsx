
'use client';

import { type ReactNode } from "react";

interface LegalPageLayoutProps {
    title: string;
    subtitle?: string;
    icon: ReactNode;
    children: ReactNode;
}

export function LegalPageLayout({ title, subtitle, icon, children }: LegalPageLayoutProps) {
    return (
        <div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
            <header className="flex flex-row items-center gap-4 mb-8 pt-8 md:pt-0">
                 <div className="bg-primary/10 p-3 rounded-full text-primary flex-shrink-0">
                    {icon}
                </div>
                <div>
                    <h1 className="text-lg sm:text-xl md:text-2xl font-bold font-headline text-foreground">{title}</h1>
                    {subtitle && <p className="text-sm sm:text-base text-primary">{subtitle}</p>}
                </div>
            </header>
            <div className="prose prose-base sm:prose-lg max-w-none prose-p:text-muted-foreground prose-headings:text-foreground prose-strong:text-foreground prose-ul:text-muted-foreground prose-a:text-primary hover:prose-a:underline">
                {children}
            </div>
        </div>
    )
}
