import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";
import ScrollToTop from "@/app/components/common/ScrollToTop";
import "./globals.css";

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "600", "700", "800"],
  display: "swap",
  variable: "--font-open-sans",
});

export const metadata: Metadata = {
  title: "I.E.P. Cayros | Chincha Alta",
  description:
    "Plataforma institucional y sistema de gestión académica de I.E.P. Cayros - Chincha Alta, Ica.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={openSans.variable}>
      <body
        className={`${openSans.className} bg-gray-50 text-gray-900 antialiased`}
      >
        <ScrollToTop />
        {children}
      </body>
    </html>
  );
}