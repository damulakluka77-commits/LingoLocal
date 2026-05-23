import CTA from "@/components/Cta"
import Demo from "@/components/Demo"
import Features from "@/components/Features"
import Footer from "@/components/Footer"
import Header from "@/components/Header"
import Hero from "@/components/Hero"

export const LandingPage = () => {
    return (
        <main className={`min-h-screen bg-linear-to-br from-background via-background to-secondary/20`}>
            <Header />
            <Hero />
            <Features />
            <Demo />
            <CTA />
            <Footer />
        </main>
    )
} 