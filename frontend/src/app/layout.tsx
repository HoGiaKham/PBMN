import RouteLoading from "@/components/common/RouteLoading";
import "@/styles/globals.css";
import type { Metadata } from "next";
import Script from "next/script";
import { Toaster } from "sonner";
import Providers from './providers';
import localFont from "next/font/local";

const roboto = localFont({
  src: [
    { path: "./fonts/roboto/roboto-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/roboto/roboto-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/roboto/roboto-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
});

const poppins = localFont({
  src: [
    { path: "./fonts/poppins/poppins-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/poppins/poppins-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "./fonts/poppins/poppins-latin-900-normal.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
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
