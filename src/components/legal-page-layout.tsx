
'use client';

import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface LegalPageLayoutProps {
    title: string;
    subtitle: string;
    icon: ReactNode;
    children: ReactNode;
}

export function LegalPageLayout({ title, subtitle, icon, children }: LegalPageLayoutProps) {
    return (
        <div className="container mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
            <header className="flex flex-row items-center gap-4 mb-8 pt-12 md:pt-0">
                 <div className="bg-primary/10 p-3 rounded-full text-primary flex-shrink-0">
                    {icon}
                </div>
                <div>
                    <h1 className={cn(
                        "font-bold font-headline text-foreground",
                        "text-base sm:text-lg md:text-xl lg:text-2xl"
                    )}>
                        {title}
                    </h1>
                    <p className="text-sm text-primary font-medium">{subtitle}</p>
                </div>
            </header>
            <div className="prose prose-base sm:prose-lg max-w-none prose-p:text-muted-foreground prose-headings:text-foreground prose-strong:text-foreground prose-ul:text-muted-foreground prose-a:text-primary hover:prose-a:underline">
                {children}
            </div>
        </div>
    )
}
