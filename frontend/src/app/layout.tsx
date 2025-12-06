import "@/styles/globals.css"
import type { Metadata } from "next"
import { Poppins, Roboto } from "next/font/google"
import { Toaster } from "sonner"
import Providers from "./providers"

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
  display: "swap",
})

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  variable: "--font-poppins",
})

export const metadata: Metadata = {
  title: "SocialFlow - Phân Bón Miền Nam",
  icons: {
    icon: "/favicon.png",
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className={`${roboto.className} ${roboto.variable} ${poppins.variable} antialiased`}>
        <Toaster position="bottom-right" visibleToasts={5} duration={10000} />
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
