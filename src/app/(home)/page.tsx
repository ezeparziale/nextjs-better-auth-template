import type { Metadata } from "next"
import { Features } from "./_components/features"
import { Footer } from "./_components/footer"
import { Header } from "./_components/header"
import { Hero } from "./_components/hero"

export const metadata: Metadata = {
  robots: {
    index: true,
    follow: true,
  },
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Hero />
        <Features />
      </main>
      <Footer />
    </div>
  )
}
