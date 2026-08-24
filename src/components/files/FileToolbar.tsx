import { Download, Eye, MoreVertical, Share2, Star } from 'lucide-react'
import { useState } from 'react'

interface FileToolbarProps {
  onPreview: () => void
  onDownload: () => void
  onShare: () => void
  onDelete: () => void
  isFavorite?: boolean
  onToggleFavorite?: () => void
}

export default function FileToolbar({
  onPreview,
  onDownload,
  onShare,
  onDelete,
  isFavorite = false,
  onToggleFavorite,
}: FileToolbarProps) {
  const [showMore, setShowMore] = useState(false)

  return (
    <div className="flex items-center gap-1">
      <button
        onClick={onPreview}
        className="p-2 hover:bg-slate-100 rounded-full transition"
        title="Preview"
      >
        <Eye className="h-4 w-4 text-slate-600" />
      </button>
      <button
        onClick={onDownload}
        className="p-2 hover:bg-slate-100 rounded-full transition"
        title="Download"
      >
        <Download className="h-4 w-4 text-slate-600" />
      </button>
      <button
        onClick={onShare}
        className="p-2 hover:bg-slate-100 rounded-full transition"
        title="Share"
      >
        <Share2 className="h-4 w-4 text-slate-600" />
      </button>
      {onToggleFavorite && (
        <button
          onClick={onToggleFavorite}
          className="p-2 hover:bg-slate-100 rounded-full transition"
          title={isFavorite ? 'Remove favorite' : 'Add favorite'}
        >
          <Star
            className="h-4 w-4"
            fill={isFavorite ? '#FACC15' : 'none'}
            color={isFavorite ? '#FACC15' : '#6B7280'}
          />
        </button>
      )}
      <div className="relative">
        <button
          onClick={() => setShowMore(!showMore)}
          className="p-2 hover:bg-slate-100 rounded-full transition"
          title="More options"
        >
          <MoreVertical className="h-4 w-4 text-slate-600" />
        </button>
        {showMore && (
          <div className="absolute right-0 top-full mt-1 rounded-2xl bg-white border border-slate-200 shadow-lg z-10 min-w-48">
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 first:rounded-t-2xl">
              Rename
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50">
              Move
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50">
              Copy
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50">
              Version History
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50">
              Properties
            </button>
            <button
              onClick={() => {
                onDelete()
                setShowMore(false)
              }}
              className="w-full text-left px-4 py-2 text-sm hover:bg-red-50 text-red-600 last:rounded-b-2xl"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
