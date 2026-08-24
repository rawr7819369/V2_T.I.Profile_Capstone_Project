interface StorageWarningSliderProps {
  value: number
  onChange: (value: number) => void
}

export default function StorageWarningSlider({ value, onChange }: StorageWarningSliderProps) {
  return (
    <div className="rounded-[20px] border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Storage Warning Threshold</p>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">{value}%</span>
      </div>
      <input
        aria-label="Storage warning threshold"
        type="range"
        min={70}
        max={95}
        step={5}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 dark:bg-slate-600"
      />
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">Storage warning will appear when storage usage reaches {value}%.</p>
    </div>
  )
}
