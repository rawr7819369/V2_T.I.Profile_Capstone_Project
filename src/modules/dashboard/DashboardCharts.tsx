import { motion } from 'framer-motion'
import { BarChart3, TrendingUp } from 'lucide-react'
import DashboardCard from '../../components/admin/DashboardCard'
import { useTheme } from '../../components/admin/ThemeContext'

const uploads = [40, 62, 54, 71, 86, 95, 112]
const accuracy = [84, 86, 87, 89, 90, 90, 91]

interface DashboardChartsProps {
  isDark?: boolean
}

export default function DashboardCharts({ isDark: propIsDark = false }: DashboardChartsProps) {
  const { isDark: themeIsDark } = useTheme()
  const isDark = propIsDark || themeIsDark
  return (
    <DashboardCard title="Department Analytics" subtitle="Mock performance insights" icon={<BarChart3 className="h-4 w-4" />} isDark={isDark}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Upload Trends</p>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Weekly document volume</p>
            </div>
            <div className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700">+18%</div>
          </div>
          <div className="mt-4 flex h-36 items-end gap-2">
            {uploads.map((value, index) => (
              <motion.div
                key={index}
                initial={{ height: 0 }}
                animate={{ height: `${value}%` }}
                transition={{ duration: 0.45, delay: index * 0.06 }}
                className="flex-1 rounded-t-2xl bg-gradient-to-t from-yellow-500 to-amber-300"
              />
            ))}
          </div>
        </div>

        <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>OCR Accuracy</p>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Model confidence and quality</p>
            </div>
            <div className="rounded-full bg-yellow-100 px-2 py-1 text-xs font-semibold text-yellow-700">Stable</div>
          </div>
          <div className="mt-4 flex h-36 items-end gap-2">
            {accuracy.map((value, index) => (
              <motion.div
                key={index}
                initial={{ height: 0 }}
                animate={{ height: `${value}%` }}
                transition={{ duration: 0.45, delay: index * 0.06 }}
                className="flex-1 rounded-t-2xl bg-gradient-to-t from-slate-800 to-slate-600"
              />
            ))}
          </div>
        </div>
      </div>

      <div className={`mt-4 rounded-[24px] border p-4 ${isDark ? 'border-slate-700 bg-slate-800/70' : 'border-slate-200 bg-slate-50/80'}`}>
        <div className={`flex items-center gap-2 text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
          <TrendingUp className="h-4 w-4 text-yellow-600" />
          Report readiness is strong with 6 pending reviews and 3 archived files ready for export.
        </div>
      </div>
    </DashboardCard>
  )
}
