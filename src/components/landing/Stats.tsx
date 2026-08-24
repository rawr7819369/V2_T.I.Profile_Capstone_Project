import { motion } from 'framer-motion'
import AnimatedCounter from './AnimatedCounter'

const stats = [
  { value: 2500, suffix: '+', label: 'Documents Processed' },
  { value: 98, suffix: '%', label: 'OCR Accuracy' },
  { value: 12, suffix: '', label: 'Departments' },
  { value: 18, suffix: '', label: 'Pending Approvals' },
]

export default function Stats() {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl rounded-[32px] border border-slate-200 bg-slate-950 px-6 py-10 text-white shadow-[0_30px_80px_rgba(15,23,42,0.35)] sm:px-8 lg:px-10">
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
              className="rounded-[24px] border border-white/10 bg-white/10 p-6 backdrop-blur-sm"
            >
              <p className="text-3xl font-semibold sm:text-4xl">
                <AnimatedCounter value={stat.value} suffix={stat.suffix} decimals={stat.value % 1 !== 0 ? 1 : 0} />
              </p>
              <p className="mt-2 text-sm text-slate-300">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
