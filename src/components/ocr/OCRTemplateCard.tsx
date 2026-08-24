interface OCRTemplateCardProps {
  name: string
  description: string
  fields: string[]
}

export default function OCRTemplateCard({ name, description, fields }: OCRTemplateCardProps) {
  return (
    <div className="rounded-[24px] border border-yellow-500/20 bg-white/90 p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-base font-semibold text-slate-900">{name}</h4>
        <span className="rounded-full bg-yellow-400/15 px-3 py-1 text-xs font-semibold text-yellow-700">Template</span>
      </div>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {fields.map((field) => (
          <span key={field} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{field}</span>
        ))}
      </div>
    </div>
  )
}
