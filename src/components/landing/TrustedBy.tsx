import { motion } from 'framer-motion'
import { Building2, GraduationCap, Landmark, ShieldCheck } from 'lucide-react'

const partners = [
  { label: 'Government', icon: Landmark },
  { label: 'Universities', icon: GraduationCap },
  { label: 'Businesses', icon: Building2 },
  { label: 'Organizations', icon: ShieldCheck },
]

export default function TrustedBy() {
  return (
    <section className="px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl rounded-[28px] border border-slate-200 bg-slate-50/80 px-6 py-8 sm:px-8">
        <p className="text-center text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">Trusted by modern organizations</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {partners.map((partner, index) => {
            const Icon = partner.icon
            return (
              <motion.div
                key={partner.label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: index * 0.06 }}
                whileHover={{ scale: 1.02, filter: 'grayscale(0)' }}
                className="flex items-center justify-center gap-3 rounded-[20px] border border-slate-200 bg-white px-4 py-4 text-slate-600 shadow-sm grayscale transition-all duration-300 hover:text-slate-950"
              >
                <Icon className="h-5 w-5 text-yellow-600" />
                <span className="font-semibold">{partner.label}</span>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
