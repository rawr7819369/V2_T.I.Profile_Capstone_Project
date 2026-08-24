import { motion } from 'framer-motion'
import { BarChart3, Bell, FileText, Layers, Search, ShieldCheck } from 'lucide-react'
import logo from '../../assets/logos/logo.png'
import GlassCard from './GlassCard'

export default function DashboardPreview() {
  return (
    <section id="about" className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col gap-3 text-center">
          <span className="mx-auto inline-flex w-fit items-center rounded-full border border-yellow-200 bg-yellow-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-yellow-700">
            Live workspace preview
          </span>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Control every file, every workflow, every team.
          </h2>
        </div>

        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.6 }}>
          <GlassCard className="overflow-hidden p-4 sm:p-6 lg:p-8">
            <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
              <div className="rounded-[24px] border border-slate-200 bg-slate-950 p-5 text-white">
                <div className="flex items-center gap-3">
                  <img src={logo} alt="T.I.Pro-File logo" className="h-10 w-10 rounded-2xl object-contain bg-white/90 p-1" />
                  <div>
                    <p className="font-semibold">T.I.Pro-File</p>
                    <p className="text-sm text-slate-400">Operations Hub</p>
                  </div>
                </div>
                <div className="mt-6 space-y-2 text-sm text-slate-400">
                  {['Dashboard', 'Documents', 'OCR Hub', 'AI Search', 'Archive'].map((item) => (
                    <div key={item} className="flex items-center gap-2 rounded-2xl px-3 py-2 hover:bg-white/10">
                      <Layers className="h-4 w-4" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-[24px] border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-slate-500">Current storage</p>
                      <p className="text-3xl font-semibold text-slate-950">84.2%</p>
                    </div>
                    <div className="rounded-full border border-yellow-200 bg-yellow-50 px-3 py-1 text-sm font-medium text-yellow-700">
                      8.5 TB available
                    </div>
                  </div>
                  <div className="mt-4 h-2.5 rounded-full bg-slate-200">
                    <div className="h-2.5 w-[84%] rounded-full bg-gradient-to-r from-yellow-400 to-amber-300" />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-[1.1fr_0.9fr]">
                  <div className="rounded-[24px] border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-slate-900">Recent files</p>
                      <button type="button" className="text-sm text-slate-500">View all</button>
                    </div>
                    <div className="mt-4 space-y-3">
                      {['Quarterly Report.pdf', 'Invoice 2047.pdf', 'Board Notes.docx'].map((file) => (
                        <div key={file} className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-3 text-sm text-slate-600">
                          <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-yellow-600" /> {file}</div>
                          <span className="text-slate-400">2h ago</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-[24px] border border-slate-200 bg-slate-950 p-4 text-white">
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-400">OCR accuracy</p>
                        <ShieldCheck className="h-5 w-5 text-yellow-400" />
                      </div>
                      <p className="mt-2 text-3xl font-semibold">99.9%</p>
                    </div>
                    <div className="rounded-[24px] border border-slate-200 bg-white p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-slate-900">Search activity</p>
                        <Search className="h-5 w-5 text-yellow-600" />
                      </div>
                      <div className="mt-3 flex items-end gap-2">
                        {[40, 70, 52, 80, 76].map((height) => (
                          <div key={height} className="flex-1 rounded-t-full bg-gradient-to-t from-yellow-400 to-yellow-200" style={{ height: `${height}px` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 rounded-[24px] border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-3">
                    <Bell className="h-5 w-5 text-yellow-600" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">5 new approvals</p>
                      <p className="text-xs text-slate-500">Awaiting your review</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-3">
                    <BarChart3 className="h-5 w-5 text-yellow-600" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Weekly workflow gain</p>
                      <p className="text-xs text-slate-500">+38% faster retrieval</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </section>
  )
}
