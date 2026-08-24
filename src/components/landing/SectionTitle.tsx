interface SectionTitleProps {
  eyebrow: string
  title: string
  description: string
  align?: 'left' | 'center'
}

export default function SectionTitle({ eyebrow, title, description, align = 'center' }: SectionTitleProps) {
  const alignment = align === 'left' ? 'items-start text-left' : 'items-center text-center'

  return (
    <div className={`flex flex-col gap-3 ${alignment}`}>
      <span className="inline-flex w-fit items-center rounded-full border border-yellow-200 bg-yellow-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-yellow-700">
        {eyebrow}
      </span>
      <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
        {title}
      </h2>
      <p className="max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
        {description}
      </p>
    </div>
  )
}
