import { motion } from 'framer-motion'
import CTA from '../../components/landing/CTA'
import ContactSection from '../../components/landing/ContactSection'
import DashboardPreview from '../../components/landing/DashboardPreview'
import FAQ from '../../components/landing/FAQ'
import Features from '../../components/landing/Features'
import Footer from '../../components/landing/Footer'
import Hero from '../../components/landing/Hero'
import Navbar from '../../components/landing/Navbar'
import Stats from '../../components/landing/Stats'
import TechStack from '../../components/landing/TechStack'
import WhyChooseUs from '../../components/landing/WhyChooseUs'
import Workflow from '../../components/landing/Workflow'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,_#ffffff_0%,_#fffef2_100%)] text-slate-900">
      <Navbar />

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <Hero />
        <section id="about" className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl rounded-[32px] border border-slate-200 bg-white/80 p-8 shadow-[0_20px_50px_rgba(15,23,42,0.06)] backdrop-blur sm:p-10 lg:p-12">
            <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.25em] text-yellow-700">About T.I.Pro-File</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">A modern document lifecycle system for TIP Quezon City.</h2>
              </div>
              <div className="space-y-4 text-lg leading-8 text-slate-600">
                <p>T.I.Pro-File is a web-based institutional document management platform designed to digitize, organize, process, and secure essential records across departments.</p>
                <p>It helps solve the challenges of fragmented filing, slow approvals, and difficult document retrieval by introducing OCR-based processing, AI-assisted drafting, and structured digital workflows.</p>
              </div>
            </div>
          </div>
        </section>
        <Features />
        <Workflow />
        <DashboardPreview />
        <Stats />
        <WhyChooseUs />
        <TechStack />
        <FAQ />
        <ContactSection />
        <CTA />
      </motion.main>

      <Footer />
    </div>
  )
}
