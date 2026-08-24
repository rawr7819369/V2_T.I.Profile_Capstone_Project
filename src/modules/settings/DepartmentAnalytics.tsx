import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Activity, ArrowUpRight, BarChart3, FileText, ScanSearch, Users2 } from 'lucide-react'
import { ResponsiveContainer, CartesianGrid, XAxis, YAxis, Tooltip, BarChart, Bar, LineChart, Line } from 'recharts'
import SettingCard from '../../components/settings/SettingCard'

const monthlyData = [
  { month: 'Jan', uploads: 82, ocr: 64, approvals: 29 },
  { month: 'Feb', uploads: 97, ocr: 71, approvals: 34 },
  { month: 'Mar', uploads: 112, ocr: 88, approvals: 41 },
  { month: 'Apr', uploads: 126, ocr: 96, approvals: 47 },
  { month: 'May', uploads: 138, ocr: 104, approvals: 52 },
  { month: 'Jun', uploads: 152, ocr: 118, approvals: 57 },
]

const categories = [
  { name: 'Memorandums', value: 34 },
  { name: 'Forms', value: 28 },
  { name: 'Policies', value: 21 },
  { name: 'Reports', value: 17 },
]

const metricCards: Array<{ label: string; value: string; icon: ReactNode }> = [
  { label: 'Documents Created', value: '1,284', icon: <FileText className="h-4 w-4" /> },
  { label: 'OCR Usage', value: '641', icon: <ScanSearch className="h-4 w-4" /> },
  { label: 'Storage Growth', value: '+18%', icon: <ArrowUpRight className="h-4 w-4" /> },
  { label: 'Pending Approvals', value: '14', icon: <Activity className="h-4 w-4" /> },
]

export default function DepartmentAnalytics() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metricCards.map((card) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200 bg-white/80 p-5 shadow-[0_18px_60px_-24px_rgba(15,23,42,0.16)]">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{card.label}</p>
              <div className="rounded-xl bg-slate-50 p-2 text-amber-600">{card.icon}</div>
            </div>
            <p className="mt-3 text-2xl font-semibold text-slate-900">{card.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <SettingCard title="Monthly Uploads" subtitle="Department activity trend" badge="Charts">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="uploads" stroke="#111827" strokeWidth={3} />
                <Line type="monotone" dataKey="ocr" stroke="#FACC15" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SettingCard>

        <SettingCard title="File Categories" subtitle="Distribution across document classes" badge="Overview">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categories}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#FACC15" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SettingCard>
      </div>

      <SettingCard title="Department Activity" subtitle="Operational pulse for the department" badge="Active">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { label: 'Most Active Users', value: 'Alicia Dela Cruz, Kim Santos', icon: <Users2 className="h-4 w-4" /> },
            { label: 'Approval Turnaround', value: '1.2 days average', icon: <BarChart3 className="h-4 w-4" /> },
            { label: 'Archive Growth', value: '+12% this quarter', icon: <ArrowUpRight className="h-4 w-4" /> },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                <div className="rounded-xl bg-white p-2 text-amber-600 shadow-sm">{item.icon}</div>
              </div>
              <p className="mt-3 text-sm text-slate-600">{item.value}</p>
            </div>
          ))}
        </div>
      </SettingCard>
    </div>
  )
}
