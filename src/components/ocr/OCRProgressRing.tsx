interface OCRProgressRingProps {
  progress: number
  label: string
}

export default function OCRProgressRing({ progress, label }: OCRProgressRingProps) {
  const radius = 38
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (progress / 100) * circumference

  return (
    <div className="flex flex-col items-center">
      <svg width="100" height="100" viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r={radius} stroke="#e5e7eb" strokeWidth="10" fill="none" />
        <circle cx="50" cy="50" r={radius} stroke="#facc15" strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} />
      </svg>
      <p className="mt-2 text-sm font-semibold text-slate-900">{progress}%</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  )
}
