import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import { WalletContextProvider } from "@/components/WalletContextProvider";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "El Gran Cocal 3 Hermanos | La Maná, Cotopaxi",
  description:
    "Cocos helados, bolos, pan de yuca y chifles en La Maná. Paga al instante en SOL y acumula sellos (5 = 1 gratis).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${dmSans.className} antialiased`}>
        <WalletContextProvider>{children}</WalletContextProvider>
      </body>
    </html>
  );
}
