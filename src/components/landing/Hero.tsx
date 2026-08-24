import { motion } from 'framer-motion'
import { ArrowRight, Bot, BrainCircuit, Cloud, FileText, Search, ShieldCheck } from 'lucide-react'
import Button from './Button'
import GlassCard from './GlassCard'

const floatingCards = [
  { icon: FileText, title: 'OCR Scan', description: 'Instant extraction' },
  { icon: Search, title: 'AI Search', description: 'Semantic recall' },
  { icon: ShieldCheck, title: 'Secure Vault', description: 'Role-based access' },
]

export default function Hero() {
  return (
    <section id="home" className="relative overflow-hidden px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.25),_transparent_35%),radial-gradient(circle_at_80%_20%,_rgba(15,23,42,0.08),_transparent_25%)]" />
      <div className="absolute inset-0 -z-10 opacity-40 [background-image:linear-gradient(rgba(148,163,184,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.12)_1px,transparent_1px)] [background-size:42px_42px]" />

      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
        <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-yellow-200 bg-yellow-50 px-4 py-2 text-sm font-medium text-yellow-700">
            <BrainCircuit className="h-4 w-4" />
            OCR-powered enterprise intelligence
          </div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-7xl">
            Smarter file management powered by{' '}
            <span className="bg-gradient-to-r from-yellow-500 via-amber-400 to-yellow-300 bg-clip-text text-transparent">
              AI & OCR
            </span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-600 sm:text-xl">
            T.I.Pro-File digitizes institutional records, accelerates OCR-based processing, supports AI-assisted memorandum drafting, and enables secure digital approvals for TIP Quezon City.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button className="min-w-[170px]">Get Started <ArrowRight className="ml-2 h-4 w-4" /></Button>
            <Button variant="secondary" className="min-w-[170px]">Watch Demo</Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4 text-sm text-slate-600">
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-2">
              <Cloud className="h-4 w-4 text-yellow-500" />
              Institutional workflow automation
            </div>
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-2">
              <Bot className="h-4 w-4 text-yellow-500" />
              AI-assisted memo drafting
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }} className="relative">
          <div className="absolute -left-10 top-10 h-28 w-28 rounded-full bg-yellow-200/70 blur-3xl" />
          <div className="absolute bottom-6 right-0 h-36 w-36 rounded-full bg-slate-200/70 blur-3xl" />

          <GlassCard className="relative overflow-hidden p-6 sm:p-8">
            <div className="absolute right-5 top-5 h-3 w-3 rounded-full bg-yellow-400" />
            <div className="mb-5 flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-950 px-4 py-3 text-white">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Institutional Insights</p>
                <p className="font-semibold">1,248 documents synced</p>
              </div>
              <div className="rounded-full bg-yellow-400/20 px-3 py-1 text-sm font-medium text-yellow-300">Live</div>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-[24px] border border-slate-200 bg-gradient-to-br from-slate-950 to-slate-800 p-5 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-400">OCR Results</p>
                    <p className="mt-1 text-xl font-semibold">Memo 2026-04.pdf</p>
                  </div>
                  <div className="rounded-full bg-yellow-400/20 px-3 py-1 text-sm text-yellow-300">97% match</div>
                </div>
                <div className="mt-6 space-y-3 text-sm text-slate-300">
                  <div className="rounded-2xl bg-white/10 p-3">• Memorandum sections detected · 8 sections</div>
                  <div className="rounded-2xl bg-white/10 p-3">• Departments and signatories recognized</div>
                </div>
              </div>
              <div className="space-y-3">
                <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Departments</p>
                  <div className="mt-3 space-y-2 text-sm text-slate-600">
                    <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-yellow-500" /> Registrar</div>
                    <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-yellow-500" /> Finance</div>
                    <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-yellow-500" /> Academic Affairs</div>
                  </div>
                </div>
                <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">AI Search</p>
                  <div className="mt-2 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
                    <Search className="h-4 w-4 text-yellow-500" />
                    Search policy documents
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {floatingCards.map((card, index) => {
                const Icon = card.icon
                return (
                  <motion.div
                    key={card.title}
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: [0, -8, 0], opacity: 1 }}
                    transition={{ duration: 2.6, delay: index * 0.2, repeat: Infinity, repeatType: 'mirror' }}
                    className="rounded-[20px] border border-slate-200 bg-white/90 p-4 shadow-sm"
                  >
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-yellow-100">
                      <Icon className="h-5 w-5 text-yellow-600" />
                    </div>
                    <p className="font-semibold text-slate-900">{card.title}</p>
                    <p className="text-sm text-slate-500">{card.description}</p>
                  </motion.div>
                )
              })}
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </section>
  )
}
