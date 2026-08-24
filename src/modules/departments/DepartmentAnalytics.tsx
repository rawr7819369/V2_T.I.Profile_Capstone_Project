import { motion } from 'framer-motion'
import { TrendingUp } from 'lucide-react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const analyticsData = [
  { month: 'Jan', departments: 18, staff: 210 },
  { month: 'Feb', departments: 19, staff: 224 },
  { month: 'Mar', departments: 20, staff: 241 },
  { month: 'Apr', departments: 21, staff: 262 },
  { month: 'May', departments: 22, staff: 281 },
  { month: 'Jun', departments: 24, staff: 312 },
]

export default function DepartmentAnalytics() {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }} className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Department Growth</p>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Capacity and staffing trajectory</h3>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-2 text-emerald-600 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">
          <TrendingUp size={16} />
        </div>
      </div>

      <div className="mt-6 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={analyticsData}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="departments" stroke="#FACC15" strokeWidth={3} dot={{ r: 4 }} />
            <Line type="monotone" dataKey="staff" stroke="#111827" strokeWidth={3} dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  )
}
