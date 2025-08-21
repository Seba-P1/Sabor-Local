
import type { Metadata } from "next";
import { AuthProvider } from '@/context/auth-context';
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
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <AuthProvider>
        <div className="h-screen overflow-hidden">
          {children}
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}
