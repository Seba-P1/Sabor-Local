
import type { Metadata } from "next";
import { UserProvider } from '@/context/auth-context';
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
      <UserProvider>
        <div className="min-h-screen overflow-hidden">
          {children}
        </div>
      </UserProvider>
    </ThemeProvider>
  );
}
