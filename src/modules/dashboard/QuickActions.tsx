import { FolderPlus, Search, Upload, Workflow } from 'lucide-react'
import DashboardCard from '../../components/admin/DashboardCard'
import QuickActionButton from '../../components/admin/QuickActionButton'
import { useTheme } from '../../components/admin/ThemeContext'

const actions = [
  { label: 'Upload File', description: 'Add new documents', icon: <Upload className="h-4 w-4" /> },
  { label: 'Create Folder', description: 'Organize department files', icon: <FolderPlus className="h-4 w-4" /> },
  { label: 'OCR Scan', description: 'Run document extraction', icon: <Workflow className="h-4 w-4" /> },
  { label: 'Search Files', description: 'Find archived content', icon: <Search className="h-4 w-4" /> },
]

export default function QuickActions() {
  const { isDark } = useTheme()

  return (
    <DashboardCard title="Quick Actions" subtitle="Department-safe shortcuts" icon={<Upload className="h-4 w-4" />} isDark={isDark}>
      <div className="grid gap-3">
        {actions.map((action) => (
          <QuickActionButton key={action.label} {...action} isDark={isDark} />
        ))}
      </div>
    </DashboardCard>
  )
}
