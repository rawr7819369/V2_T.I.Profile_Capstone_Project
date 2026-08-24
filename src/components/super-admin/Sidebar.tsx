import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, LayoutDashboard, LogOut, Users, Settings2, Building2, ClipboardList } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import logo from '../../assets/logos/logo.png'

interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  mobile?: boolean
  isDark: boolean
  activePath: string
  onNavigate: (path: string) => void
}

const navigationGroups = [
  {
    title: 'Main',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/super-admin' },
    ],
  },
  {
    title: 'Account Management',
    items: [
      { id: 'users', label: 'Department Admin & Staff', icon: Users, path: '/super-admin/users' },
      { id: 'departments', label: 'Department Assignment', icon: Building2, path: '/super-admin/departments' },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'settings', label: 'System Settings', icon: Settings2, path: '/super-admin/settings' },
      { id: 'audit', label: 'Audit Log', icon: ClipboardList, path: '/super-admin/audit' },
    ],
  },
]

export default function Sidebar({ collapsed, onToggleCollapse, mobile = false, isDark, activePath, onNavigate }: SidebarProps) {
  const { signOut } = useAuth()

  const handleLogout = async () => {
    await signOut()
    onNavigate('/login')
  }

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 88 : 280 }}
      transition={{ type: 'spring', stiffness: 220, damping: 24 }}
      className={`flex h-full flex-col border-r ${isDark ? 'border-slate-800/70 bg-slate-950/80' : 'border-slate-200/80 bg-white/70'} backdrop-blur-xl ${mobile ? 'w-full' : ''}`}
    >
      <div className={`flex items-center justify-between px-4 py-4 ${collapsed ? 'px-3' : 'px-4'}`}>
        <div className={`flex min-w-0 items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
          <img src={logo} alt="T.I.Pro-File" className="h-10 w-10 object-contain" />
          <AnimatePresence mode="wait">
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                className="min-w-0"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-400">Super Admin</p>
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">T.I.Pro-File</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          className={`rounded-full border ${isDark ? 'border-slate-700 bg-slate-900/70 text-slate-300' : 'border-slate-200 bg-white/80 text-slate-600'} p-1.5 transition hover:scale-105 hover:text-amber-500`}
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      <nav className="flex-1 space-y-3 overflow-y-auto px-2 pb-4">
        {navigationGroups.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <div className={`px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.28em] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                {group.title}
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon
                const active = activePath === item.path
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.path)}
                    className={`group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${active ? 'bg-amber-400/20 text-amber-700 shadow-sm dark:bg-amber-400/15 dark:text-amber-300' : isDark ? 'text-slate-300 hover:bg-slate-800/70 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
                    aria-label={item.label}
                  >
                    <span className={`rounded-xl p-2 ${active ? 'bg-amber-500/15 text-amber-600' : isDark ? 'bg-slate-800/70 text-slate-300' : 'bg-slate-100 text-slate-500'}`}>
                      <Icon size={16} />
                    </span>
                    {!collapsed && <span className="truncate text-sm font-medium">{item.label}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className={`border-t ${isDark ? 'border-slate-800/70' : 'border-slate-200/80'} p-3`}>
        <button
          type="button"
          onClick={handleLogout}
          className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium transition ${isDark ? 'text-slate-300 hover:bg-slate-800/70 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
        >
          <span className={`rounded-xl p-2 ${isDark ? 'bg-slate-800/70' : 'bg-slate-100'}`}>
            <LogOut size={16} />
          </span>
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </motion.aside>
  )
}
