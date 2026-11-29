import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { siteDescription, siteName, siteUrl } from "@/lib/site"
import { Toaster } from "@/components/ui/sonner"
import Providers from "@/components/providers"
import "@/styles/globals.css"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    template: `%s | ${siteName}`,
    default: siteName,
  },
  description: siteDescription,
  keywords: ["next.js", "better-auth", "template", "rbac"],
  creator: "@ezeparziale",
  robots: {
    index: false,
    follow: false,
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <Providers>
          {children}
          <Toaster richColors />
        </Providers>
      </body>
    </html>
  )
}
