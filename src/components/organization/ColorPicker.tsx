interface ColorPickerProps {
  label: string
  value: string
  onChange: (value: string) => void
  isDark?: boolean
}

export default function ColorPicker({ label, value, onChange, isDark = false }: ColorPickerProps) {
  return (
    <div className={`rounded-[22px] border p-3 ${isDark ? 'border-slate-800/90 bg-slate-950/40' : 'border-slate-200/80 bg-white/70'}`}>
      <div className="mb-3 flex items-center justify-between">
        <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{label}</label>
        <span className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{value}</span>
      </div>
      <div className="flex items-center gap-3">
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} className="h-12 w-16 cursor-pointer rounded-2xl border border-slate-300 bg-transparent p-1" aria-label={label} />
        <input type="text" value={value} onChange={(event) => onChange(event.target.value)} className={`w-full rounded-2xl border px-3 py-2 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
      </div>
    </div>
  )
}
