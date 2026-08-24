import { Camera } from 'lucide-react'

interface ProfileAvatarProps {
  name: string
  role: string
  image?: string
}

export default function ProfileAvatar({ name, role, image }: ProfileAvatarProps) {
  return (
    <div className="relative flex-shrink-0">
      <button
        type="button"
        aria-label="Change profile photo"
        className="group relative h-24 w-24 overflow-hidden rounded-[28px] border border-white/70 bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-500 shadow-[0_20px_45px_-24px_rgba(15,23,42,0.45)] transition hover:scale-[1.02] sm:h-28 sm:w-28"
      >
        {image ? (
          <img src={image} alt={name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-3xl font-semibold text-slate-900">{name.split(' ').map((piece) => piece[0]).slice(0, 2).join('')}</div>
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-slate-950/45 opacity-0 transition group-hover:opacity-100">
          <Camera size={22} className="text-white" />
        </span>
      </button>
      <div className="mt-3 text-center sm:text-left">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{role}</p>
      </div>
    </div>
  )
}
