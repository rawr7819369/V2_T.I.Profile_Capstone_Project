interface RememberMeProps {
  checked: boolean
  onChange: (checked: boolean) => void
}

export default function RememberMe({ checked, onChange }: RememberMeProps) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-slate-300 text-yellow-500 focus:ring-yellow-400"
      />
      <span>Remember me</span>
    </label>
  )
}
