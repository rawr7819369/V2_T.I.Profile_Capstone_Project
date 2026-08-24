import { motion } from 'framer-motion'
import { Building2, Mail, Phone, MapPin } from 'lucide-react'

type ProfileCardProps = {
  name: string
  code: string
  head: string
  location: string
  contact: string
  email: string
}

export default function ProfileCard({ name, code, head, location, contact, email }: ProfileCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-[28px] border border-slate-200/80 bg-white/80 shadow-[0_18px_60px_-24px_rgba(15,23,42,0.2)] backdrop-blur"
    >
      <div className="h-24 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500" />
      <div className="p-5">
        <div className="-mt-10 inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-white bg-slate-900 text-amber-300 shadow-lg">
          <Building2 className="h-7 w-7" />
        </div>

        <div className="mt-4">
          <h3 className="text-lg font-semibold text-slate-900">{name}</h3>
          <p className="mt-1 text-sm text-slate-500">Department Code: {code}</p>
        </div>

        <div className="mt-4 grid gap-3 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-amber-600" />
            <span>{email}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-amber-600" />
            <span>{contact}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-amber-600" />
            <span>{location}</span>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">Department Head</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{head}</p>
        </div>
      </div>
    </motion.div>
  )
}
