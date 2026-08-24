import { ArrowLeft } from 'lucide-react'

export default function AuthFooter() {
  return (
    <div className="mt-6 text-center text-sm text-slate-500 sm:text-left">
      <a href="/" className="inline-flex items-center gap-2 font-medium text-slate-700 transition hover:text-slate-950">
        <ArrowLeft className="h-4 w-4" />
        Return to landing page
      </a>
    </div>
  )
}
