import RouteLoading from '@/components/common/RouteLoading'
import '@/styles/globals.css'
import type { Metadata } from 'next'
import { Toaster } from 'sonner'
import Providers from './providers'
import { Poppins, Roboto } from 'next/font/google'
// import localFont from "next/font/local";

// const roboto = localFont({
//   src: [
//     { path: "./fonts/roboto/roboto-latin-400-normal.woff2", weight: "400", style: "normal" },
//     { path: "./fonts/roboto/roboto-latin-500-normal.woff2", weight: "500", style: "normal" },
//     { path: "./fonts/roboto/roboto-latin-700-normal.woff2", weight: "700", style: "normal" },
//   ],
//   display: "swap",
// });

// const poppins = localFont({
//   src: [
//     { path: "./fonts/poppins/poppins-latin-400-normal.woff2", weight: "400", style: "normal" },
//     { path: "./fonts/poppins/poppins-latin-700-normal.woff2", weight: "700", style: "normal" },
//     { path: "./fonts/poppins/poppins-latin-900-normal.woff2", weight: "900", style: "normal" },
//   ],
//   variable: "--font-poppins",
//   display: "swap",
// });

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
})

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '700', '900'],
  variable: '--font-poppins',
})

export const metadata: Metadata = {
  title: 'SocialFlow - Phân Bón Miền Nam',
  icons: {
    icon: '/favicon.png',
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${roboto.className} ${poppins.variable} antialiased`}>
        {/* <RouteLoading /> */}
        <Toaster position="bottom-right" visibleToasts={5} duration={10000} />
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
