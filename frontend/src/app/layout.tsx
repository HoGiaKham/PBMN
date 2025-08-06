import "@/styles/globals.css";
import type { Metadata } from "next";
import { Poppins, Roboto } from 'next/font/google';
import Providers from './providers'; // 👈 thêm dòng này
import RouteLoading from "@/components/common/RouteLoading";
import { Toaster } from "sonner";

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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${roboto.className} ${poppins.variable} antialiased`}>
        <RouteLoading />
        <Toaster position="bottom-right" richColors closeButton={true} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
