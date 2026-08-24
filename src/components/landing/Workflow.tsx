import { motion } from 'framer-motion'
import { ArrowRight, BrainCircuit, CloudCog, FileText, Search, ShieldCheck } from 'lucide-react'
import SectionTitle from './SectionTitle'

const steps = [
  { title: 'Upload File', description: 'Drag in contracts, invoices, or scans.', icon: FileText },
  { title: 'OCR Processing', description: 'Extract text and metadata instantly.', icon: BrainCircuit },
  { title: 'AI Text Extraction', description: 'Classify context and intent.', icon: CloudCog },
  { title: 'Smart Search', description: 'Query content with semantic recall.', icon: Search },
  { title: 'Store Securely', description: 'Archive within governed, searchable vaults.', icon: ShieldCheck },
]

export default function Workflow() {
  return (
    <section id="workflow" className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionTitle eyebrow="OCR workflow" title="From file intake to insight in seconds" description="Each step is designed for compliance, speed, and clarity across modern teams." />

        <div className="mt-12 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {steps.map((step, index) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
              className="flex flex-1 flex-col items-center text-center"
            >
              <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.06)]">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-100">
                  <step.icon className="h-6 w-6 text-yellow-600" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-600">{step.description}</p>
              </div>
              {index < steps.length - 1 && (
                <div className="my-3 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 lg:my-0 lg:ml-2 lg:mr-2">
                  <ArrowRight className="h-4 w-4" />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
