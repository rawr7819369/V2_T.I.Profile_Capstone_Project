import { motion } from 'framer-motion'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'

const growthData = [
  { month: 'Jan', users: 180 },
  { month: 'Feb', users: 192 },
  { month: 'Mar', users: 205 },
  { month: 'Apr', users: 221 },
  { month: 'May', users: 236 },
  { month: 'Jun', users: 248 },
]

const departmentData = [
  { name: 'IT', users: 84 },
  { name: 'HR', users: 41 },
  { name: 'Finance', users: 38 },
  { name: 'Admissions', users: 34 },
  { name: 'Library', users: 29 },
]

const roleData = [
  { name: 'Faculty', value: 96 },
  { name: 'Staff', value: 84 },
  { name: 'Department Admin', value: 18 },
  { name: 'Super Admin', value: 3 },
]

const loginData = [
  { month: 'Jan', logins: 6200 },
  { month: 'Feb', logins: 6900 },
  { month: 'Mar', logins: 7500 },
  { month: 'Apr', logins: 8100 },
  { month: 'May', logins: 8800 },
  { month: 'Jun', logins: 9400 },
]

const registrationData = [
  { month: 'Jan', registrations: 18 },
  { month: 'Feb', registrations: 24 },
  { month: 'Mar', registrations: 19 },
  { month: 'Apr', registrations: 22 },
  { month: 'May', registrations: 27 },
  { month: 'Jun', registrations: 31 },
]

const COLORS = ['#facc15', '#111827', '#6b7280', '#f59e0b']

export default function UserAnalytics() {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-sm">
          <p className="text-sm font-semibold text-slate-600">User Growth</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Line type="monotone" dataKey="users" stroke="#facc15" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-sm">
          <p className="text-sm font-semibold text-slate-600">Users by Department</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Bar dataKey="users" radius={[10, 10, 0, 0]} fill="#111827" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-sm">
          <p className="text-sm font-semibold text-slate-600">Users by Role</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={roleData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={2}>
                  {roleData.map((entry, index) => (
                    <Cell key={`${entry.name}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-sm">
          <p className="text-sm font-semibold text-slate-600">Login Activity</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={loginData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Area type="monotone" dataKey="logins" stroke="#6b7280" fill="#fde68a" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-sm">
        <p className="text-sm font-semibold text-slate-600">Monthly User Registrations</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={registrationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Bar dataKey="registrations" radius={[10, 10, 0, 0]} fill="#facc15" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  )
}
