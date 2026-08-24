import { ShieldCheck } from 'lucide-react'

export default function SecurityBadge() {
  return (
    <div className="flex items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 sm:justify-start">
      <ShieldCheck className="h-4 w-4" />
      Protected by role-based authentication
    </div>
  )
}
