import { motion } from 'framer-motion'
import {
  Code2,
  Cpu,
  Database,
  Rocket,
  ScanSearch,
  Server,
  Sparkles,
  Workflow,
} from 'lucide-react'
import SectionTitle from './SectionTitle'

const stack = [
  { name: 'React', description: 'Component-driven UI foundation', icon: Code2 },
  { name: 'TypeScript', description: 'Strong typing for reliable product delivery', icon: Cpu },
  { name: 'Vite', description: 'Fast local development and optimized builds', icon: Rocket },
  { name: 'Tailwind CSS', description: 'Elegant, responsive design system', icon: Sparkles },
  { name: 'Framer Motion', description: 'Fluid interactions and scroll reveal', icon: Workflow },
  { name: 'Supabase', description: 'Authentication, database, storage, and real-time services', icon: Database },
  { name: 'Node.js', description: 'Secure backend services and integrations', icon: Server },
  { name: 'Tesseract.js', description: 'OCR extraction for document processing', icon: ScanSearch },
]

export default function TechStack() {
  return (
    <section id="technology" className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionTitle
          eyebrow="Technology"
          title="Built on a modern, reliable foundation"
          description="T.I.Pro-File combines performant frontend architecture with enterprise-ready document intelligence tooling."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {stack.map((item, index) => {
            const Icon = item.icon
            return (
              <motion.article
                key={item.name}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: index * 0.05 }}
                className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.06)]"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-yellow-100 text-yellow-700">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{item.name}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-600">{item.description}</p>
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}