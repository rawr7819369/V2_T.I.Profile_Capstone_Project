import StaffLayout from '../../layouts/StaffLayout'
import UploadAndScanCenter from '../../modules/ocr/UploadAndScanCenter'

export default function StaffScan() {
  return (
    <StaffLayout>
      <div className="space-y-6">
        <section>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Scan Hardcopy Document</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Add scanned page images or PDFs, arrange them into one document,
            and submit the result through the same OCR and duplicate check as a
            normal upload.
          </p>
        </section>
        <UploadAndScanCenter enablePageCapture />
      </div>
    </StaffLayout>
  )
}
