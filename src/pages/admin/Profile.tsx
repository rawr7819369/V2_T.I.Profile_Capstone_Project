import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { motion } from 'framer-motion'
import {
  User, Mail, Phone, MapPin, Calendar, Briefcase, Edit3, Save, X,
  Shield, Clock, Monitor, Camera, Loader2, FileText, ChevronLeft,
  ChevronRight, LogIn, LogOut, RefreshCw,
} from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'

const PAGE_SIZE = 10

type ProfileForm = {
  fullName: string
  phone: string
  gender: string
  birthdate: string
  position: string
  officeLocation: string
}

type ProfileRow = {
  full_name: string | null
  phone: string | null
  gender: string | null
  birthdate: string | null
  position: string | null
  office_location: string | null
  avatar_url: string | null
  updated_at: string | null
}

type HistoryRow = {
  id: string
  timestamp: string | null
  event_type: string | null
  device: string | null
  browser: string | null
  status: string | null
}

const emptyForm: ProfileForm = {
  fullName: '', phone: '', gender: '', birthdate: '', position: '', officeLocation: '',
}

function profileToForm(profile: Record<string, unknown> | null): ProfileForm {
  const read = (camel: string, snake: string) =>
    String(profile?.[camel] ?? profile?.[snake] ?? '')
  return {
    fullName: read('fullName', 'full_name'),
    phone: read('phone', 'phone'),
    gender: read('gender', 'gender'),
    birthdate: read('birthdate', 'birthdate').slice(0, 10),
    position: read('position', 'position'),
    officeLocation: read('officeLocation', 'office_location'),
  }
}

function escapeReportHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function displayDate(value: string | null | undefined): string {
  if (!value) return '—'
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleString('en-US')
}

export default function AdminProfile() {
  const { currentUser, userProfile, refreshProfile } = useAuth()
  const userId = currentUser?.id
  const profile = userProfile as unknown as Record<string, unknown> | null
  const [form, setForm] = useState<ProfileForm>(emptyForm)
  const [isEditing, setIsEditing] = useState(false)
  const editingRef = useRef(false)
  const [saving, setSaving] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [avatarPath, setAvatarPath] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const [history, setHistory] = useState<HistoryRow[]>([])
  const [historyPage, setHistoryPage] = useState(1)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [historyCount, setHistoryCount] = useState(0)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)

  const syncProfile = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase.from('profiles')
      .select('full_name, phone, gender, birthdate, position, office_location, avatar_url, updated_at')
      .eq('id', userId).single()
    if (error) {
      setProfileError(error.message)
      return
    }
    const row = data as ProfileRow
    if (!editingRef.current) setForm(profileToForm(row as unknown as Record<string, unknown>))
    setAvatarPath(row.avatar_url ?? '')
    setUpdatedAt(row.updated_at)
  }, [userId])

  useEffect(() => {
    if (!userId) return
    setForm(profileToForm(profile))
    void syncProfile()
  // Only reset when switching accounts; realtime and explicit refresh handle subsequent changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, syncProfile])

  useEffect(() => {
    let active = true
    if (!avatarPath) {
      setAvatarUrl(null)
      return
    }
    if (/^https?:\/\//i.test(avatarPath)) {
      setAvatarUrl(avatarPath)
      return
    }
    void supabase.storage.from('avatars').createSignedUrl(avatarPath, 3600)
      .then(({ data, error }) => {
        if (active) setAvatarUrl(error ? null : data?.signedUrl ?? null)
      })
    return () => { active = false }
  }, [avatarPath])

  const loadHistory = useCallback(async (page: number) => {
    if (!userId) return
    setHistoryLoading(true)
    setHistoryError('')
    const from = (page - 1) * PAGE_SIZE
    let query = supabase.from('login_history')
      .select('id, timestamp, event_type, device, browser, status', { count: 'exact' })
      .eq('user_id', userId)
    if (dateFrom) query = query.gte('timestamp', new Date(`${dateFrom}T00:00:00`).toISOString())
    if (dateTo) query = query.lte('timestamp', new Date(`${dateTo}T23:59:59.999`).toISOString())
    const { data, count, error } = await query
      .order('timestamp', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)
    if (error) {
      setHistoryError(error.message)
      setHistory([])
    } else {
      setHistory((data ?? []) as HistoryRow[])
      setHistoryCount(count ?? 0)
    }
    setHistoryLoading(false)
  }, [userId, dateFrom, dateTo])

  useEffect(() => { setHistoryPage(1) }, [dateFrom, dateTo])

  useEffect(() => { void loadHistory(historyPage) }, [historyPage, loadHistory])

  useEffect(() => {
    if (!userId) return
    const channel = supabase.channel(`admin-profile-live-${userId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
        () => { void syncProfile(); void refreshProfile() })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'login_history', filter: `user_id=eq.${userId}` },
        () => { void loadHistory(historyPage) })
      .subscribe()
    return () => { void supabase.removeChannel(channel) }
  }, [userId, historyPage, loadHistory, syncProfile, refreshProfile])

  const setField = (key: keyof ProfileForm, value: string) => {
    setForm(previous => ({ ...previous, [key]: value }))
    setProfileSuccess('')
  }

  const startEditing = () => {
    editingRef.current = true
    setIsEditing(true)
    setProfileError('')
    setProfileSuccess('')
  }

  const cancelEditing = () => {
    editingRef.current = false
    setIsEditing(false)
    void syncProfile()
  }

  const saveProfile = async () => {
    if (!userId || saving) return
    if (!form.fullName.trim()) {
      setProfileError('Full Name is required.')
      return
    }
    setSaving(true)
    setProfileError('')
    setProfileSuccess('')
    const { data, error } = await supabase.from('profiles').update({
      full_name: form.fullName.trim(),
      phone: form.phone.trim() || null,
      gender: form.gender || null,
      birthdate: form.birthdate || null,
      position: form.position.trim() || null,
      office_location: form.officeLocation.trim() || null,
      updated_at: new Date().toISOString(),
    }).eq('id', userId).select('id').single()
    if (error || !data) {
      setProfileError(error?.message ?? 'Profile update was not saved. Check your Supabase permissions.')
    } else {
      editingRef.current = false
      setIsEditing(false)
      await syncProfile()
      await refreshProfile()
      setProfileSuccess('Profile information saved successfully.')
    }
    setSaving(false)
  }

  const uploadAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !userId) return
    const extension = file.name.split('.').pop()?.toLowerCase()
    if (!['png', 'jpg', 'jpeg'].includes(extension ?? '') || !['image/png', 'image/jpeg'].includes(file.type)) {
      setProfileError('Only PNG, JPG, or JPEG images are allowed.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError('Profile picture must be 5 MB or smaller.')
      return
    }
    setUploadingAvatar(true)
    setProfileError('')
    const path = `${userId}/profile-${Date.now()}.${extension}`
    try {
      const { error: uploadError } = await supabase.storage.from('avatars')
        .upload(path, file, { contentType: file.type, upsert: false })
      if (uploadError) throw uploadError
      const { data, error } = await supabase.from('profiles')
        .update({ avatar_url: path, updated_at: new Date().toISOString() })
        .eq('id', userId).select('id').single()
      if (error || !data) {
        await supabase.storage.from('avatars').remove([path])
        throw error ?? new Error('Profile picture could not be saved.')
      }
      setAvatarPath(path)
      await refreshProfile()
      setProfileSuccess('Profile picture updated successfully.')
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : 'Unable to update profile picture.')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const printReport = async () => {
    if (!userId || exporting) return
    // Open synchronously on the click so browsers do not block the popup.
    const reportWindow = window.open('', '_blank')
    if (!reportWindow) {
      setHistoryError('Allow pop-ups for this site to print the report.')
      return
    }
    reportWindow.document.write('<!doctype html><html><head><title>Preparing Login History Report</title></head><body><p>Preparing report...</p></body></html>')
    setExporting(true)
    setHistoryError('')
    try {
      const all: HistoryRow[] = []
      const batchSize = 500
      for (let offset = 0; ; offset += batchSize) {
        let query = supabase.from('login_history')
          .select('id, timestamp, event_type, device, browser, status')
          .eq('user_id', userId)
        if (dateFrom) query = query.gte('timestamp', new Date(`${dateFrom}T00:00:00`).toISOString())
        if (dateTo) query = query.lte('timestamp', new Date(`${dateTo}T23:59:59.999`).toISOString())
        const { data, error } = await query.order('timestamp', { ascending: false })
          .range(offset, offset + batchSize - 1)
        if (error) throw error
        const rows = (data ?? []) as HistoryRow[]
        all.push(...rows)
        if (rows.length < batchSize) break
      }
      const rowsHtml = all.map(row => {
        const date = row.timestamp ? new Date(row.timestamp) : null
        const dateText = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: '2-digit' }) : '—'
        const timeText = date && !Number.isNaN(date.getTime()) ? date.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }) : '—'
        const event = row.event_type?.toLowerCase() === 'logout' ? 'Logout' : row.event_type?.toLowerCase() === 'login' ? 'Login' : row.event_type || '—'
        return `<tr><td>${escapeReportHtml(dateText)}</td><td>${escapeReportHtml(timeText)}</td><td>${escapeReportHtml(row.device || '—')}</td><td>${escapeReportHtml(row.browser || '—')}</td><td>${escapeReportHtml(event)}</td><td>${escapeReportHtml(row.status || '—')}</td></tr>`
      }).join('')
      const name = String(profile?.fullName ?? profile?.full_name ?? currentUser?.email ?? '—')
      const department = String(profile?.department ?? '—')
      const generated = new Date().toLocaleString('en-PH')
      const filterSummary = dateFrom || dateTo
        ? `<br/><strong>Date Range:</strong> ${escapeReportHtml(dateFrom || 'Beginning')} to ${escapeReportHtml(dateTo || 'Present')}`
        : ''
      reportWindow.document.open()
      reportWindow.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8"/><title>Admin Login History Report</title>
<style>
@page { size: A4 landscape; margin: 12mm; }
* { box-sizing: border-box; }
body { font-family: Arial, Helvetica, sans-serif; color: #111827; margin: 0; font-size: 11px; }
.header { text-align: center; margin-bottom: 18px; }
.header h1 { margin: 0; font-size: 20px; }
.header h2 { margin: 4px 0; font-size: 15px; }
.header p { margin: 4px 0; color: #4b5563; }
.summary { margin-bottom: 12px; padding: 8px 10px; background: #f3f4f6; border: 1px solid #d1d5db; line-height: 1.8; }
table { width: 100%; border-collapse: collapse; }
th, td { border: 1px solid #d1d5db; padding: 6px; text-align: left; vertical-align: top; }
th { background: #e5e7eb; font-weight: 700; }
tr { page-break-inside: avoid; }
thead { display: table-header-group; }
.footer { margin-top: 16px; text-align: right; color: #6b7280; font-size: 10px; }
</style></head><body>
<div class="header"><h1>Technological Institute of the Philippines</h1><h2>T.I.Pro-File Documentation Management System</h2><p>Admin Login History Report</p><p>Generated: ${escapeReportHtml(generated)}</p></div>
<div class="summary"><strong>Administrator:</strong> ${escapeReportHtml(name)} &nbsp; • &nbsp; <strong>Department:</strong> ${escapeReportHtml(department)}<br/><strong>Role:</strong> ${escapeReportHtml(String(profile?.role ?? 'admin').replace(/-/g, ' '))} &nbsp; • &nbsp; <strong>Total Login History Records:</strong> ${all.length}${filterSummary}</div>
<table><thead><tr><th>Date</th><th>Time</th><th>Device</th><th>Browser</th><th>Event</th><th>Status</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="6">No login history available.</td></tr>'}</tbody></table>
<div class="footer">T.I.Pro-File • Admin Login History</div></body></html>`)
      reportWindow.document.close()
      reportWindow.focus()
      reportWindow.setTimeout(() => reportWindow.print(), 300)
    } catch (error) {
      reportWindow.close()
      setHistoryError(error instanceof Error ? error.message : 'Unable to generate report.')
    } finally {
      setExporting(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(historyCount / PAGE_SIZE))
  const role = String(profile?.role ?? 'admin').replace(/-/g, ' ')
  const fieldClass = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white'
  const fields: { key: keyof ProfileForm; label: string; icon: typeof User; type?: string }[] = [
    { key: 'fullName', label: 'Full Name', icon: User },
    { key: 'phone', label: 'Phone Number', icon: Phone, type: 'tel' },
    { key: 'position', label: 'Position', icon: Briefcase },
    { key: 'officeLocation', label: 'Office Location', icon: MapPin },
    { key: 'gender', label: 'Gender', icon: User },
    { key: 'birthdate', label: 'Birthdate', icon: Calendar, type: 'date' },
  ]

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Profile</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage your account information and review account activity.</p>
          </div>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <button type="button" onClick={cancelEditing} disabled={saving} className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600 dark:text-white"><X size={16} />Cancel</button>
                <button type="button" onClick={() => void saveProfile()} disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50">{saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}Save Changes</button>
              </>
            ) : (
              <button type="button" onClick={startEditing} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"><Edit3 size={16} />Edit Profile</button>
            )}
          </div>
        </div>
        {profileError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{profileError}</p>}
        {profileSuccess && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950/30 dark:text-green-300">{profileSuccess}</p>}
        <div className="grid gap-6 lg:grid-cols-3">
          <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                  {avatarUrl ? <img src={avatarUrl} alt="Admin profile" className="h-full w-full object-cover" /> : <User size={48} />}
                </div>
                <input ref={avatarInputRef} type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" className="hidden" aria-label="Choose profile picture" onChange={event => void uploadAvatar(event)} />
                <button type="button" disabled={uploadingAvatar} onClick={() => avatarInputRef.current?.click()} title="Change profile picture" aria-label="Change profile picture" className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white disabled:opacity-50 dark:border-gray-900">{uploadingAvatar ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}</button>
              </div>
              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">PNG, JPG or JPEG · Max 5 MB</p>
              <h2 className="mt-4 text-xl font-semibold text-gray-900 dark:text-white">{form.fullName || 'System Administrator'}</h2>
              <p className="mt-1 text-sm capitalize text-gray-500 dark:text-gray-400">{role}</p>
              <span className="mt-4 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-300">{String(profile?.status ?? 'active')}</span>
            </div>
            <div className="mt-6 space-y-4 border-t border-gray-200 pt-6 text-sm dark:border-gray-700">
              <div className="flex items-start gap-3"><Mail size={18} className="text-gray-400" /><div><p className="text-xs text-gray-500">Email</p><p className="break-all text-gray-700 dark:text-gray-200">{String(profile?.email ?? currentUser?.email ?? '—')}</p></div></div>
              <div className="flex items-start gap-3"><Shield size={18} className="text-gray-400" /><div><p className="text-xs text-gray-500">Role</p><p className="capitalize text-gray-700 dark:text-gray-200">{role}</p></div></div>
              <div className="flex items-start gap-3"><Briefcase size={18} className="text-gray-400" /><div><p className="text-xs text-gray-500">Employee ID</p><p className="text-gray-700 dark:text-gray-200">{String(profile?.employeeId ?? '—')}</p></div></div>
            </div>
          </motion.section>
          <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900 lg:col-span-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Personal Information</h2>
            <p className="mb-6 mt-1 text-sm text-gray-500 dark:text-gray-400">Your information is stored in Supabase and refreshes when updated.</p>
            <div className="grid gap-5 md:grid-cols-2">
              <div><label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">Email Address</label><div className="rounded-lg bg-gray-50 px-3 py-2.5 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-200">{String(profile?.email ?? currentUser?.email ?? '—')}</div></div>
              <div><label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">Department</label><div className="rounded-lg bg-gray-50 px-3 py-2.5 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-200">{String(profile?.department ?? '—')}</div></div>
              {fields.map(({ key, label, icon: Icon, type }) => (
                <div key={key}>
                  <label htmlFor={`profile-${key}`} className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">{label}</label>
                  {isEditing ? key === 'gender' ? (
                    <select id={`profile-${key}`} value={form.gender} onChange={event => setField('gender', event.target.value)} className={fieldClass}>
                      <option value="">Select gender</option><option value="Male">Male</option><option value="Female">Female</option><option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  ) : (
                    <input id={`profile-${key}`} type={type ?? 'text'} value={form[key]} onChange={event => setField(key, event.target.value)} className={fieldClass} />
                  ) : (
                    <div className="flex min-h-11 items-center gap-2 rounded-lg bg-gray-50 px-3 py-2.5 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-200"><Icon size={16} className="text-gray-400" />{form[key] || '—'}</div>
                  )}
                </div>
              ))}
            </div>
          </motion.section>
        </div>
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
          <h2 className="mb-5 text-lg font-semibold text-gray-900 dark:text-white">Account Information</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800"><p className="text-xs text-gray-500">Account Role</p><p className="mt-1 capitalize text-sm font-medium text-gray-900 dark:text-white">{role}</p></div>
            <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800"><p className="text-xs text-gray-500">Account Created</p><p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">{displayDate(typeof profile?.createdAt === 'string' ? profile.createdAt : null)}</p></div>
            <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800"><p className="text-xs text-gray-500">Last Updated</p><p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">{displayDate(updatedAt)}</p></div>
          </div>
        </section>
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-6 dark:border-gray-700">
            <div><h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white"><Clock size={20} className="text-blue-500" />Login History</h2><p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Login and logout activity · 10 records per page</p></div>
            <div className="flex gap-2">
              <button type="button" onClick={() => void loadHistory(historyPage)} disabled={historyLoading} title="Refresh history" aria-label="Refresh history" className="rounded-lg border border-gray-300 p-2 text-gray-700 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200"><RefreshCw size={18} /></button>
              <button type="button" onClick={() => void printReport()} disabled={exporting} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{exporting ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}{exporting ? 'Generating...' : 'Print Report'}</button>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-3 border-b border-gray-200 px-6 py-4 dark:border-gray-700">
            <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-300">
              Date From
              <input type="date" value={dateFrom} max={dateTo || undefined}
                onChange={event => setDateFrom(event.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-300">
              Date To
              <input type="date" value={dateTo} min={dateFrom || undefined}
                onChange={event => setDateTo(event.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
            </label>
            <button type="button" disabled={!dateFrom && !dateTo}
              onClick={() => { setDateFrom(''); setDateTo(''); setHistoryPage(1) }}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 disabled:opacity-40 dark:border-gray-600 dark:text-gray-200">
              <X size={16} />Clear Filters
            </button>
          </div>
          {historyError && <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{historyError}</p>}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500 dark:bg-gray-800/50 dark:text-gray-400"><tr>{['Date', 'Time', 'Device', 'Browser', 'Event', 'Status'].map(label => <th key={label} className="px-6 py-3 font-medium">{label}</th>)}</tr></thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {historyLoading ? <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">Loading login history...</td></tr> : history.length === 0 ? <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">No login history available.</td></tr> : history.map(row => {
                  const date = row.timestamp ? new Date(row.timestamp) : null
                  const logout = row.event_type?.toLowerCase() === 'logout'
                  return <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="whitespace-nowrap px-6 py-4 text-gray-700 dark:text-gray-200">{date ? date.toLocaleDateString('en-US') : '—'}</td>
                    <td className="whitespace-nowrap px-6 py-4 text-gray-700 dark:text-gray-200">{date ? date.toLocaleTimeString('en-US') : '—'}</td>
                    <td className="whitespace-nowrap px-6 py-4 text-gray-700 dark:text-gray-200"><span className="inline-flex items-center gap-2"><Monitor size={16} className="text-gray-400" />{row.device || '—'}</span></td>
                    <td className="whitespace-nowrap px-6 py-4 text-gray-700 dark:text-gray-200">{row.browser || '—'}</td>
                    <td className="whitespace-nowrap px-6 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${logout ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'}`}>{logout ? <LogOut size={13} /> : <LogIn size={13} />}{logout ? 'Logout' : 'Login'}</span></td>
                    <td className="whitespace-nowrap px-6 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${row.status === 'Failed' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'}`}>{row.status || '—'}</span></td>
                  </tr>
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-6 py-4 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
            <span>{historyCount ? `${(historyPage - 1) * PAGE_SIZE + 1}–${Math.min(historyPage * PAGE_SIZE, historyCount)} of ${historyCount} records` : '0 records'}</span>
            <div className="flex items-center gap-3"><span>Page {historyPage} of {totalPages}</span><button type="button" disabled={historyPage <= 1 || historyLoading} onClick={() => setHistoryPage(page => page - 1)} className="rounded-lg border border-gray-300 p-2 disabled:opacity-40 dark:border-gray-600" aria-label="Previous page"><ChevronLeft size={16} /></button><button type="button" disabled={historyPage >= totalPages || historyLoading} onClick={() => setHistoryPage(page => page + 1)} className="rounded-lg border border-gray-300 p-2 disabled:opacity-40 dark:border-gray-600" aria-label="Next page"><ChevronRight size={16} /></button></div>
          </div>
        </section>
      </div>
    </AdminLayout>
  )
}
