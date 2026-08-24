import { ArrowUp, Globe, Mail, MessageCircle, Send } from 'lucide-react'
import logo from '../../assets/logos/logo.png'

const quickLinks = ['Home', 'Features', 'OCR Features', 'About', 'FAQ']
const resources = ['Documentation', 'Security', 'APIs', 'Integrations']
const support = ['Contact', 'Help Center', 'Status']

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white/90 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 lg:flex-row lg:justify-between">
        <div className="max-w-sm">
          <div className="flex items-center gap-3">
            <img src={logo} alt="T.I.Pro-File logo" className="h-10 w-10 rounded-2xl object-contain shadow-sm" />
            <div>
              <p className="text-base font-semibold text-slate-900">T.I.Pro-File</p>
              <p className="text-xs text-slate-500">Institutional Document Intelligence</p>
            </div>
          </div>
          <p className="mt-5 text-sm leading-7 text-slate-600">
            Secure, intelligent, and elegant document management for enterprise teams that need clarity at scale.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-900">Quick Links</h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              {quickLinks.map((link) => <li key={link}><a href="#" className="hover:text-slate-900">{link}</a></li>)}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-900">Resources</h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              {resources.map((link) => <li key={link}><a href="#" className="hover:text-slate-900">{link}</a></li>)}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-900">Support</h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              {support.map((link) => <li key={link}><a href="#" className="hover:text-slate-900">{link}</a></li>)}
            </ul>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 flex max-w-7xl flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">© 2026 T.I.Pro-File. All rights reserved.</p>
        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
          <a href="#" className="hover:text-slate-900">Privacy Policy</a>
          <a href="#" className="hover:text-slate-900">Terms</a>
          <div className="flex items-center gap-2">
            <a href="#" aria-label="Website" className="rounded-full border border-slate-200 p-2 hover:bg-slate-50"><Globe className="h-4 w-4" /></a>
            <a href="#" aria-label="Email" className="rounded-full border border-slate-200 p-2 hover:bg-slate-50"><Mail className="h-4 w-4" /></a>
            <a href="#" aria-label="Chat" className="rounded-full border border-slate-200 p-2 hover:bg-slate-50"><MessageCircle className="h-4 w-4" /></a>
            <a href="#" aria-label="Send" className="rounded-full border border-slate-200 p-2 hover:bg-slate-50"><Send className="h-4 w-4" /></a>
          </div>
        </div>
      </div>

      <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="mx-auto mt-8 flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
        <ArrowUp className="h-4 w-4" />
        Back to top
      </button>
    </footer>
  )
}
