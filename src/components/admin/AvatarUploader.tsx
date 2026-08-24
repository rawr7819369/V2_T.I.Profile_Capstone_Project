import { motion } from 'framer-motion'
import { Camera } from 'lucide-react'

interface AvatarUploaderProps {
  avatar: string
  name: string
}

export default function AvatarUploader({ avatar, name }: AvatarUploaderProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
    >
      <div className="flex flex-col items-center text-center">
        <div className="group relative">
          <img src={avatar} alt={name} className="h-28 w-28 rounded-[28px] border border-slate-200 object-cover shadow-lg" />
          <button type="button" className="absolute inset-0 flex items-center justify-center rounded-[28px] bg-slate-950/60 opacity-0 transition-opacity group-hover:opacity-100" aria-label="Upload profile picture">
            <Camera className="h-5 w-5 text-white" />
          </button>
        </div>
        <p className="mt-4 text-lg font-semibold text-slate-900">{name}</p>
        <p className="mt-1 text-sm text-slate-500">PNG, JPG, or WEBP up to 5MB</p>
      </div>
    </motion.div>
  )
}
