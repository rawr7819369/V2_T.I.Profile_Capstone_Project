import { AnimatePresence, motion } from 'framer-motion'
import { Download, Share2, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { FileItem } from '../../types/fileManagement'
import TagChip from '../../components/files/TagChip'

interface FilePreviewDrawerProps {
  file: FileItem | null
  onClose: () => void
}

export default function FilePreviewDrawer({ file, onClose }: FilePreviewDrawerProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (file && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0
    }
  }, [file])

  return (
    <AnimatePresence>
      {file && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 z-40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            ref={scrollContainerRef}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-[32px] bg-white shadow-2xl scrollbar-hide"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            <style>{`
              .scrollbar-hide::-webkit-scrollbar {
                display: none;
              }
            `}</style>
            <div className="p-8 space-y-6">
              <div className="flex items-center justify-between sticky top-0 bg-white z-10">
                <h2 className="text-2xl font-semibold text-slate-900">File Details</h2>
                <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition">
                  <X className="h-6 w-6 text-slate-600" />
                </button>
              </div>

              <div className="aspect-square rounded-[24px] bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center">
                <div className="text-center">
                  <p className="text-5xl font-bold text-slate-300">{file.type.slice(0, 3).toUpperCase()}</p>
                  <p className="text-sm text-slate-400 mt-2">{file.type}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">File Name</p>
                  <p className="mt-2 font-semibold text-slate-900 truncate">{file.name}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">File Size</p>
                  <p className="mt-2 font-semibold text-slate-900">{file.size}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Owner</p>
                  <p className="mt-2 font-semibold text-slate-900">{file.owner}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Department</p>
                  <p className="mt-2 font-semibold text-slate-900">{file.department}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Uploaded</p>
                  <p className="mt-2 font-semibold text-slate-900">{file.uploadedAt}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Modified</p>
                  <p className="mt-2 font-semibold text-slate-900">{file.modifiedAt}</p>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">Tags</p>
                <div className="flex flex-wrap gap-2">
                  {file.tags.map((tag) => (
                    <TagChip key={tag} label={tag} />
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 rounded-[24px] p-6 border border-slate-200">
                <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">OCR Extract</p>
                <p className="text-sm text-slate-600 leading-relaxed">{file.previewText}</p>
              </div>

              <div className="flex gap-3 pt-6 border-t border-slate-200 sticky bottom-0 bg-white">
                <button className="flex-1 flex items-center justify-center gap-2 rounded-full bg-yellow-400 px-4 py-3 text-sm font-semibold text-slate-900 hover:bg-yellow-500 transition">
                  <Download className="h-4 w-4" />
                  Download
                </button>
                <button className="flex-1 flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition">
                  <Share2 className="h-4 w-4" />
                  Share
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
