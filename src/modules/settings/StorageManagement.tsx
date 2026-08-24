import { motion } from 'framer-motion'
import { HardDrive, ShieldCheck } from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts'
import SettingCard from '../../components/settings/SettingCard'
import ProgressRing from '../../components/settings/ProgressRing'

const storageUsage = [
  { month: 'Jan', used: 48 },
  { month: 'Feb', used: 56 },
  { month: 'Mar', used: 61 },
  { month: 'Apr', used: 69 },
  { month: 'May', used: 72 },
  { month: 'Jun', used: 81 },
]

const fileTypes = [
  { name: 'PDF', value: 42, color: '#FACC15' },
  { name: 'Images', value: 28, color: '#111827' },
  { name: 'DOCX', value: 18, color: '#6B7280' },
  { name: 'Others', value: 12, color: '#F59E0B' },
]

export default function StorageManagement() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          ['Total Storage', '4.0 TB', 'Capacity'],
          ['Used Storage', '3.4 TB', '85% utilized'],
          ['Available Storage', '0.6 TB', 'Flexible'],
          ['OCR Storage', '780 GB', 'Indexed'],
          ['Archive Storage', '1.2 TB', 'Retained'],
          ['Shared Storage', '420 GB', 'Cross-team'],
        ].map(([label, value, detail]) => (
          <motion.div key={label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200/80 bg-white/80 p-5 shadow-[0_18px_60px_-24px_rgba(15,23,42,0.16)]">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{label}</p>
              <div className="rounded-xl bg-slate-50 p-2 text-amber-600"><HardDrive className="h-4 w-4" /></div>
            </div>
            <p className="mt-3 text-2xl font-semibold text-slate-900">{value}</p>
            <p className="mt-1 text-sm text-slate-500">{detail}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <SettingCard title="Storage Usage" subtitle="Historical department storage growth" badge="Trend">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={storageUsage}>
                <defs>
                  <linearGradient id="storageGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FACC15" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#FACC15" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="used" stroke="#FACC15" fill="url(#storageGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SettingCard>

        <SettingCard title="Largest File Types" subtitle="Current storage distribution" badge="Overview">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={fileTypes} dataKey="value" nameKey="name" innerRadius={58} outerRadius={90} paddingAngle={4}>
                  {fileTypes.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SettingCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <SettingCard title="Storage Controls" subtitle="Set department storage guardrails" badge="Config">
          <div className="space-y-4">
            {[
              ['Storage Limit', '4.0 TB'],
              ['Warning Threshold', '85%'],
              ['Maximum Upload Size', '500 MB'],
              ['Default Upload Folder', 'Registrar / Incoming'],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{label}</p>
                  <p className="text-sm text-slate-500">Current configuration</p>
                </div>
                <span className="text-sm font-semibold text-slate-700">{value}</span>
              </div>
            ))}
          </div>
        </SettingCard>

        <SettingCard title="Capacity Health" subtitle="Operational readiness" badge="Healthy">
          <div className="grid gap-4 md:grid-cols-2">
            <ProgressRing value={85} label="Used capacity" tone="amber" />
            <div className="space-y-3">
              {[
                ['Backup retention', 'Enabled'],
                ['Low storage alert', 'Active'],
                ['Auto-archive', 'Scheduled'],
              ].map(([label, status]) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                    {label}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{status}</p>
                </div>
              ))}
            </div>
          </div>
        </SettingCard>
      </div>
    </div>
  )
}
