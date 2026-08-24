import { motion } from 'framer-motion'
import { Mail, MapPin, PhoneCall } from 'lucide-react'
import SectionTitle from './SectionTitle'

export default function ContactSection() {
  return (
    <section id="contact" className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl rounded-[32px] border border-slate-200 bg-white p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)] sm:p-8 lg:p-10">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <SectionTitle
              eyebrow="Contact"
              title="Connect with the T.I.Pro-File team"
              description="Whether you are planning a pilot program or exploring institutional deployment, we would love to hear from you."
              align="left"
            />
            <div className="mt-8 space-y-4">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <Mail className="h-5 w-5 text-yellow-600" />
                <span className="text-sm text-slate-700">support@tiprofile.edu.ph</span>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <PhoneCall className="h-5 w-5 text-yellow-600" />
                <span className="text-sm text-slate-700">+63 (2) 8280-0000</span>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <MapPin className="mt-0.5 h-5 w-5 text-yellow-600" />
                <span className="text-sm text-slate-700">Technological Institute of the Philippines – Quezon City, Philippines</span>
              </div>
            </div>
          </div>

          <motion.form initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} className="rounded-[28px] border border-slate-200 bg-slate-950 p-6 text-white">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-slate-300">
                Name
                <input className="mt-2 w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white outline-none ring-0 placeholder:text-slate-400" placeholder="Juan Dela Cruz" />
              </label>
              <label className="text-sm text-slate-300">
                Email
                <input className="mt-2 w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white outline-none ring-0 placeholder:text-slate-400" placeholder="juan@tip.edu.ph" />
              </label>
            </div>
            <label className="mt-4 block text-sm text-slate-300">
              Institution
              <input className="mt-2 w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white outline-none ring-0 placeholder:text-slate-400" placeholder="Department or office" />
            </label>
            <label className="mt-4 block text-sm text-slate-300">
              Message
              <textarea className="mt-2 min-h-[140px] w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white outline-none ring-0 placeholder:text-slate-400" placeholder="Tell us about your document workflow needs..." />
            </label>
            <button type="submit" className="mt-6 inline-flex items-center justify-center rounded-full bg-yellow-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-yellow-300">
              Send Inquiry
            </button>
          </motion.form>
        </div>
      </div>
    </section>
  )
}
