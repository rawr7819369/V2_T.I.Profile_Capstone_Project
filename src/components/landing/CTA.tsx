import { ArrowRight, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from './Button'

export default function CTA() {
  const navigate = useNavigate()

  return (
    <section id="contact" className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl rounded-[32px] border border-yellow-200 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-16 text-center shadow-[0_30px_80px_rgba(15,23,42,0.28)] sm:px-8 lg:px-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-400/20 text-yellow-300">
          <Sparkles className="h-6 w-6" />
        </div>
        <h2 className="mx-auto mt-6 max-w-3xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Ready to transform your file management?
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-slate-300">
          Give your teams the speed of search, the confidence of governance, and the elegance of a modern knowledge workspace.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button className="min-w-[180px]" onClick={() => navigate('/login')}>Start Free <ArrowRight className="ml-2 h-4 w-4" /></Button>
          <Button variant="secondary" className="min-w-[180px] border-white/20 bg-white/10 text-white hover:bg-white/20" onClick={() => navigate('/login')}>Login</Button>
        </div>
      </div>
    </section>
  )
}
