import AdminLayout from '../../../layouts/AdminLayout'
import OCRDashboard from '../../../modules/ocr/OCRDashboard'
import { useNavigate } from 'react-router-dom'

export default function OCROverviewPage() {
  const navigate = useNavigate()

  return (
    <AdminLayout>
      <div className="space-y-6">
        <OCRDashboard
          onAction={(action) => {
            if (action === 'upload' || action === 'scan') {
              navigate('/ocr-center/upload')
            } else if (
              action === 'batch' ||
              action === 'search' ||
              action === 'history'
            ) {
              const routes: Record<string, string> = {
                batch: '/ocr-center/queue',
                search: '/ocr-center/search',
                history: '/ocr-center/history',
              }

              navigate(routes[action])
            }
          }}
        />
      </div>
    </AdminLayout>
  )
}
