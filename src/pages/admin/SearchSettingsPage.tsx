import AdminLayout from '../../layouts/AdminLayout'
import SearchSettings from '../../modules/search/SearchSettings'

export default function SearchSettingsPage() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="rounded-[30px] border border-slate-200/70 bg-white/70 p-5 shadow-[0_20px_80px_-35px_rgba(17,24,39,0.45)] backdrop-blur-xl">
          <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-500" />
            Smart Search
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">Search Settings</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Configure the default search experience, history retention, OCR behavior, and display preferences for the admin workspace.
          </p>
        </div>

        <SearchSettings />
      </div>
    </AdminLayout>
  )
}
