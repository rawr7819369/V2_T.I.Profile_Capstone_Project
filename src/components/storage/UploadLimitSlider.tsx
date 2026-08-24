interface UploadLimitSliderProps {
  value: number
  onChange: (value: number) => void
}

export default function UploadLimitSlider({ value, onChange }: UploadLimitSliderProps) {
  return (
    <div className="rounded-[20px] border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Maximum Upload Size</p>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">{value} GB</span>
      </div>
      <input
        aria-label="Maximum upload size"
        type="range"
        min={1}
        max={20}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 dark:bg-slate-600"
      />
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Limit large uploads to maintain performance and compliance.</p>
    </div>
  )
}
