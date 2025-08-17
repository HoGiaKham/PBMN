import RouteLoading from "@/components/common/RouteLoading";
import "@/styles/globals.css";
import type { Metadata } from "next";
import { Poppins, Roboto } from 'next/font/google';
import { Toaster } from "sonner";
import Providers from './providers';
import Script from "next/script";

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '700', '900'],
  variable: '--font-poppins',
});

export const metadata: Metadata = {
  title: "SocialFlow - Phân Bón Miền Nam",
  icons: {
    icon: '/favicon.png'
  }
};

const cfg = {
  BASE_URL: process.env.BASE_URL ?? null,
  API_BASE_URL: process.env.API_BASE_URL ?? null,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${roboto.className} ${poppins.variable} antialiased`}>
        <Script id="runtime-config" strategy="beforeInteractive">
          {`window.__RUNTIME_CONFIG__=${JSON.stringify(cfg)};`}
        </Script>
        <RouteLoading />
        <Toaster position="bottom-right" visibleToasts={5} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
