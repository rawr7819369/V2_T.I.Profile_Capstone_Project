interface OCRConfidenceBadgeProps {
  confidence: number
}

export default function OCRConfidenceBadge({ confidence }: OCRConfidenceBadgeProps) {
  const tone = confidence >= 95 ? 'bg-emerald-50 text-emerald-700' : confidence >= 85 ? 'bg-yellow-50 text-yellow-700' : 'bg-rose-50 text-rose-700'

  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>Confidence {confidence}%</span>
}
