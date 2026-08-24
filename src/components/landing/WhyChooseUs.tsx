import { motion } from 'framer-motion'
import { CheckCircle2, CloudCog, Radar, ShieldCheck, Sparkles, UserRoundCog } from 'lucide-react'
import GlassCard from './GlassCard'

const benefits = [
  'Faster document processing for academic and administrative operations',
  'AI-assisted drafting that speeds up memoranda and formal communications',
  'Centralized document management for departments across TIP Quezon City',
  'OCR-powered search for instant retrieval of processed records',
  'Secure approval workflow with role-based access and audit readiness',
  'Institutional-grade visibility for compliance, records, and accountability',
]

export default function WhyChooseUs() {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.6 }}>
            <GlassCard className="overflow-hidden p-8 sm:p-10">
              <div className="rounded-[28px] border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-8 text-white">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-yellow-400/20 text-yellow-300">
                    <Radar className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Why teams switch</p>
                    <p className="text-xl font-semibold">One elegant operating system</p>
                  </div>
                </div>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white/10 p-4">
                    <Sparkles className="h-6 w-6 text-yellow-300" />
                    <p className="mt-3 text-sm text-slate-300">AI-first capture and retrieval</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <CloudCog className="h-6 w-6 text-yellow-300" />
                    <p className="mt-3 text-sm text-slate-300">Flexible cloud deployment</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <ShieldCheck className="h-6 w-6 text-yellow-300" />
                    <p className="mt-3 text-sm text-slate-300">Built-in compliance controls</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <UserRoundCog className="h-6 w-6 text-yellow-300" />
                    <p className="mt-3 text-sm text-slate-300">Department-ready UX for all roles</p>
                  </div>
                </div>
              </div>
            </GlassCard>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.6 }}>
            <div className="space-y-5">
              <div className="space-y-3">
                <p className="text-sm font-semibold uppercase tracking-[0.25em] text-yellow-700">Why choose us</p>
                <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Built for institutional efficiency without sacrificing governance.</h2>
                <p className="text-lg leading-8 text-slate-600">T.I.Pro-File brings structure to every document lifecycle, helping TIP Quezon City move from paper-heavy processes to a polished, secure digital standard.</p>
              </div>
              <div className="space-y-3">
                {benefits.map((benefit) => (
                  <div key={benefit} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 text-yellow-600" />
                    <span className="text-slate-700">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
