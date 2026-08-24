import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import SectionTitle from './SectionTitle'

const testimonials = [
  {
    name: 'Alicia Chen',
    role: 'VP of Operations',
    company: 'Northstar Health',
    quote: 'We replaced three legacy tools with a single AI-native workspace and cut document retrieval time by 74%.',
  },
  {
    name: 'Marcus Bell',
    role: 'Head of Compliance',
    company: 'Apex Capital',
    quote: 'The OCR accuracy and audit controls gave our teams confidence across every department.',
  },
  {
    name: 'Sana Patel',
    role: 'IT Director',
    company: 'Crest University',
    quote: 'It feels premium, intuitive, and powerful. Our digital transformation finally feels cohesive.',
  },
]

export default function Testimonials() {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionTitle eyebrow="Institutional feedback" title="Trusted by leaders building smarter operations" description="Modern departments rely on T.I.Pro-File to make every document searchable, secure, and actionable." />
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <motion.article
              key={testimonial.name}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.4, delay: index * 0.08 }}
              className="rounded-[24px] border border-slate-200 bg-white p-7 shadow-[0_20px_55px_rgba(15,23,42,0.06)]"
            >
              <div className="flex items-center gap-1 text-yellow-500">
                {Array.from({ length: 5 }).map((_, starIndex) => (
                  <Star key={`${testimonial.name}-${starIndex}`} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="mt-5 text-base leading-8 text-slate-600">“{testimonial.quote}”</p>
              <div className="mt-6">
                <p className="font-semibold text-slate-900">{testimonial.name}</p>
                <p className="text-sm text-slate-500">{testimonial.role}</p>
                <p className="text-sm font-medium text-yellow-700">{testimonial.company}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
