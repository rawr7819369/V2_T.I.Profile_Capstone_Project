import StaffLayout from '../../layouts/StaffLayout'
import UploadAndScanCenter from '../../modules/ocr/UploadAndScanCenter'

export default function StaffScan() {
  return (
    <StaffLayout>
      <div className="space-y-6">
        <section>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Scan Hardcopy Document</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Scan hardcopy pages or add JPG, PNG, or PDF files to create one document.
          </p>
        </section>
        <UploadAndScanCenter enablePageCapture />
      </div>
    </StaffLayout>
  )
}
