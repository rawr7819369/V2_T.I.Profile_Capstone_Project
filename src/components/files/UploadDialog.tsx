import { AnimatePresence, motion } from 'framer-motion'
import { Upload, X } from 'lucide-react'
import { useCallback, useState } from 'react'

interface UploadDialogProps {
  isOpen: boolean
  onClose: () => void
  onUpload: (files: File[]) => void
}

export default function UploadDialog({ isOpen, onClose, onUpload }: UploadDialogProps) {
  const [dragActive, setDragActive] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(e.type === 'dragenter' || e.type === 'dragover')
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFiles(Array.from(e.dataTransfer.files))
    }
  }, [])

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files))
    }
  }

  const handleUpload = () => {
    if (selectedFiles.length > 0) {
      onUpload(selectedFiles)
      setSelectedFiles([])
      onClose()
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/20 z-40"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            className="fixed top-[8vh] left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-4xl max-h-[86vh] overflow-y-auto rounded-[32px] bg-white p-8 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-slate-900">Upload Files</h2>
              <button
                onClick={onClose}
                className="p-2 hover:bg-slate-100 rounded-full"
              >
                <X className="h-5 w-5 text-slate-600" />
              </button>
            </div>

            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-[24px] p-10 text-center cursor-pointer transition ${
                dragActive
                  ? 'border-yellow-400 bg-yellow-50'
                  : 'border-slate-300 bg-slate-50 hover:border-slate-400'
              }`}
            >
              <Upload className="h-12 w-12 mx-auto mb-3 text-slate-400" />
              <p className="text-sm font-semibold text-slate-900 mb-1">
                Drag files here or click to browse
              </p>
              <p className="text-xs text-slate-500">Supports all file types</p>
              <input
                type="file"
                multiple
                onChange={handleFileInput}
                className="hidden"
                id="file-input"
              />
              <label htmlFor="file-input" className="cursor-pointer" />
            </div>

            {selectedFiles.length > 0 && (
              <div className="mt-6 space-y-2 max-h-48 overflow-y-auto">
                <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                  Selected Files ({selectedFiles.length})
                </p>
                {selectedFiles.map((file, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                  >
                    <span className="text-sm font-medium text-slate-900 truncate">
                      {file.name}
                    </span>
                    <span className="text-xs text-slate-500 whitespace-nowrap ml-2">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-3 rounded-full border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={selectedFiles.length === 0}
                className="flex-1 px-4 py-3 rounded-full bg-yellow-400 text-slate-900 font-semibold hover:bg-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Upload ({selectedFiles.length})
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
