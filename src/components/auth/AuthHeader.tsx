interface AuthHeaderProps {
  title: string
  subtitle: string
}

export default function AuthHeader({ title, subtitle }: AuthHeaderProps) {
  return (
    <div className="space-y-2 text-center sm:text-left">
      <p className="text-sm font-semibold uppercase tracking-[0.25em] text-yellow-600">Secure sign in</p>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
      <p className="text-sm leading-7 text-slate-600">{subtitle}</p>
    </div>
  )
}
