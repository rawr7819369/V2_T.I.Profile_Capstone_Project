import AdminLayout from '../../../layouts/AdminLayout'
import UploadAndScanCenter from '../../../modules/ocr/UploadAndScanCenter'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ScanLine, ChevronRight } from 'lucide-react'

export default function OCRUploadPage({
  enablePageCapture = false,
}: {
  enablePageCapture?: boolean
}) {
  const navigate = useNavigate()

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
        {/* Page Header */}
        <section className="rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_30px_90px_-30px_rgba(15,23,42,0.2)] backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-600 dark:text-amber-400">
            <ScanLine size={16} /> OCR Center
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {enablePageCapture ? 'Scan Hardcopy Document' : 'Upload & Scan Center'}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <button type="button" onClick={() => navigate('/ocr-center/overview')} className="hover:text-slate-900 dark:hover:text-slate-100">OCR Center</button>
            <ChevronRight size={14} />
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {enablePageCapture ? 'Scanned Document' : 'Upload & Scan'}
            </span>
          </p>
          <p className="mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            {enablePageCapture
              ? 'Scan hardcopy pages or add JPG, PNG, or PDF files to create one document.'
              : <>Drop image files (PNG, JPEG, TIFF, PDF) for real-time <strong>Tesseract.js OCR</strong> processing. Extracted text, confidence scores, document metadata, and per-word heat maps are shown instantly. DOCX uploads are queued for review.</>}
          </p>
        </section>

        <UploadAndScanCenter
          isAdmin={true}
          enablePageCapture={enablePageCapture}
        />
      </motion.div>
    </AdminLayout>
  )
}
