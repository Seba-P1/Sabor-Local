
import type { Metadata } from "next";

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
    <>
      {children}
    </>
  );
}
