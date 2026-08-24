import { motion } from 'framer-motion'
import { ImagePlus, UploadCloud } from 'lucide-react'
import { useCallback, useState } from 'react'

interface ImageUploaderProps {
  label: string
  description: string
  previewUrl?: string
  isDark?: boolean
  onUpload?: (file: File) => void
}

export default function ImageUploader({ label, description, previewUrl, isDark = false, onUpload }: ImageUploaderProps) {
  const [dragActive, setDragActive] = useState(false)

  const handleDrop = useCallback((event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setDragActive(false)
    const file = event.dataTransfer.files?.[0]
    if (file && onUpload) onUpload(file)
  }, [onUpload])

  return (
    <label
      onDragOver={(event) => { event.preventDefault(); setDragActive(true) }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      className={`group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[24px] border border-dashed px-4 py-6 text-center transition ${dragActive ? 'border-amber-400 bg-amber-50/70' : isDark ? 'border-slate-700 bg-slate-950/50 hover:border-amber-400/60' : 'border-slate-300 bg-slate-50/70 hover:border-amber-400/60'}`}
    >
      <input type="file" className="hidden" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file && onUpload) onUpload(file) }} />
      {previewUrl ? (
        <motion.img initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} src={previewUrl} alt={label} className="h-28 w-full rounded-2xl object-cover shadow-sm" />
      ) : (
        <div className={`rounded-2xl p-3 ${isDark ? 'bg-slate-800/80 text-slate-100' : 'bg-white text-slate-700'}`}>
          <UploadCloud size={20} />
        </div>
      )}
      <div>
        <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{label}</p>
        <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{description}</p>
      </div>
      <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${isDark ? 'border-slate-700 bg-slate-800/80 text-slate-200' : 'border-slate-200 bg-white text-slate-700'}`}>
        <ImagePlus size={14} />
        Drag or choose image
      </div>
    </label>
  )
}
