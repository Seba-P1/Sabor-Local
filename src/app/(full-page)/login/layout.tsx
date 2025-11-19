
import type { Metadata } from "next";
import { ThemeProvider } from "@/context/theme-provider";


export const metadata: Metadata = {
  title: "Ingresar a SaborLocalRC",
  description: "Ingresa o regístrate para continuar.",
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      forcedTheme="dark"
      disableTransitionOnChange
    >
      <div className="min-h-screen overflow-hidden">
        {children}
      </div>
    </ThemeProvider>
  );
}
