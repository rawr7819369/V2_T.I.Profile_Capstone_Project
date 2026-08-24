import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { UploadCloud } from 'lucide-react'

interface OCRUploadZoneProps {
  onFilesAdded?: (files: File[]) => void
}

export default function OCRUploadZone({ onFilesAdded }: OCRUploadZoneProps) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    onFilesAdded?.(acceptedFiles)
  }, [onFilesAdded])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/tiff': ['.tiff', '.tif'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    multiple: true,
  })

  return (
    <div {...getRootProps()} className={`rounded-[28px] border-2 border-dashed p-6 transition ${isDragActive ? 'border-yellow-500 bg-yellow-50' : 'border-slate-300 bg-white/80'}`}>
      <input {...getInputProps()} />
      <div className="flex flex-col items-center justify-center gap-3 text-center">
        <div className="rounded-full bg-slate-950 p-3 text-white">
          <UploadCloud className="h-6 w-6" />
        </div>
        <div>
          <p className="text-base font-semibold text-slate-900">Drop documents to begin OCR intake</p>
          <p className="mt-1 text-sm text-slate-600">Supports PDF, JPG, PNG, TIFF, DOCX, and multi-page uploads</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">Drag & Drop</span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">Browse Files</span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">Multi-file Queue</span>
        </div>
      </div>
    </div>
  )
}
