import { motion } from 'framer-motion'
import { Calendar, File, HardDrive, User } from 'lucide-react'
import type { FileItem } from '../../types/fileManagement'

interface MetadataPanelProps {
  file: FileItem
}

export default function MetadataPanel({ file }: MetadataPanelProps) {
  const metadata = [
    { icon: File, label: 'File Type', value: file.type },
    { icon: HardDrive, label: 'File Size', value: file.size },
    { icon: User, label: 'Owner', value: file.owner },
    { icon: Calendar, label: 'Created', value: file.uploadedAt },
    { icon: Calendar, label: 'Modified', value: file.modifiedAt },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <div>
        <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">
          Metadata
        </p>
        <div className="space-y-3">
          {metadata.map((item) => (
            <div key={item.label} className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-slate-100">
                <item.icon className="h-4 w-4 text-slate-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider">{item.label}</p>
                <p className="text-sm font-medium text-slate-900">{item.value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-200 pt-4">
        <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">
          Sharing
        </p>
        <div className="flex gap-2">
          {file.shared && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
              🔗 Shared
            </span>
          )}
          {file.favorite && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
              ⭐ Favorite
            </span>
          )}
          {file.archived && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
              📦 Archived
            </span>
          )}
        </div>
      </div>

      <div className="border-t border-slate-200 pt-4">
        <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">
          Version
        </p>
        <p className="text-sm font-medium text-slate-900">{file.version}</p>
      </div>
    </motion.div>
  )
}
