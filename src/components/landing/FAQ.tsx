import { motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import SectionTitle from './SectionTitle'

const faqs = [
  {
    question: 'How accurate is the OCR engine?',
    answer: 'The OCR layer is tuned for institutional document processing, including scanned forms, memoranda, approvals, and other administrative records, with high accuracy and review-friendly extraction.',
  },
  {
    question: 'Can AI help with drafting?',
    answer: 'Yes. The platform supports AI-assisted memorandum drafting so staff can accelerate preparation while keeping final content aligned with institutional standards.',
  },
  {
    question: 'How secure is the approval workflow?',
    answer: 'Approvals are handled through role-based access, tracked actions, and audit logs so every decision is transparent and accountable.',
  },
  {
    question: 'What document types are supported?',
    answer: 'The system supports PDFs, image scans, office documents, and archived records, all of which can be indexed, searched, and managed through the platform.',
  },
]

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <section id="faq" className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <SectionTitle eyebrow="Frequently asked questions" title="Everything teams ask before switching to the new workflow" description="A modern knowledge stack should feel clear, intelligent, and easy to govern." />
        <div className="mt-12 space-y-4">
          {faqs.map((item, index) => {
            const isOpen = openIndex === index
            return (
              <motion.div key={item.question} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
                <button type="button" className="flex w-full items-center justify-between px-6 py-5 text-left" onClick={() => setOpenIndex(isOpen ? null : index)}>
                  <span className="text-lg font-semibold text-slate-900">{item.question}</span>
                  <ChevronDown className={`h-5 w-5 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && <div className="border-t border-slate-200 px-6 py-5 text-sm leading-7 text-slate-600">{item.answer}</div>}
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
