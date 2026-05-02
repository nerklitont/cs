import type { Metadata } from "next";
import "./globals.css";
import { Inter, Russo_One } from "next/font/google";
import { Providers } from "@/components/providers";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { Toaster } from "sonner";

const sans = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-sans" });
const display = Russo_One({ weight: "400", subsets: ["latin", "cyrillic"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "Driftcase — CS2 cases & upgrades",
  description: "Open premium CS2 cases, upgrade your skins, withdraw to Steam.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body className="font-sans antialiased">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <Toaster theme="dark" position="top-right" richColors closeButton />
        </Providers>
      </body>
    </html>
  );
}
