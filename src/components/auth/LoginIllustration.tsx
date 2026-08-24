import { motion } from 'framer-motion'
import { Bot, Cloud, FileText, ScanSearch, ShieldCheck, Workflow } from 'lucide-react'

export default function LoginIllustration() {
  return (
    <div className="relative mx-auto flex max-w-[520px] items-center justify-center">
      <div className="absolute inset-0 rounded-[32px] bg-gradient-to-br from-yellow-200/60 via-transparent to-slate-100 blur-3xl" />
      <motion.div
        animate={{ y: [0, -10, 0], rotate: [0, -1, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="relative w-full rounded-[32px] border border-white/70 bg-white/70 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl"
      >
        <div className="rounded-[28px] border border-slate-200 bg-slate-950 p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">T.I.Pro-File</p>
              <p className="mt-2 text-2xl font-semibold">Secure institutional workflows</p>
            </div>
            <div className="rounded-full bg-yellow-400/20 p-3 text-yellow-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[20px] border border-white/10 bg-white/10 p-4">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <ScanSearch className="h-4 w-4 text-yellow-400" />
                OCR scanning
              </div>
              <div className="mt-4 h-2 rounded-full bg-slate-800">
                <div className="h-2 w-[82%] rounded-full bg-gradient-to-r from-yellow-400 to-amber-300" />
              </div>
            </div>
            <div className="rounded-[20px] border border-white/10 bg-white/10 p-4">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Bot className="h-4 w-4 text-yellow-400" />
                AI Document Assistant
              </div>
              <div className="mt-4 flex items-center gap-2 text-sm text-slate-200">
                <FileText className="h-4 w-4" /> Draft Memorandum
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-[20px] border border-white/10 bg-white/10 p-4">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Cloud className="h-4 w-4 text-yellow-400" />
                Secure Document Vault
              </div>
              <div className="mt-4 space-y-2">
                {['Contracts', 'Memos', 'Approvals'].map((item) => (
                  <div key={item} className="rounded-2xl bg-slate-900/70 px-3 py-2 text-sm text-slate-300">
                    {item}
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-[20px] border border-white/10 bg-white/10 p-4">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Workflow className="h-4 w-4 text-yellow-400" />
                Approvals
              </div>
              <div className="mt-4 rounded-2xl bg-slate-900/70 p-3 text-sm text-slate-300">
                12 pending • 4 reviewed
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
