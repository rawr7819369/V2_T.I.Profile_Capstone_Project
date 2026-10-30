import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard,
  LogOut,
  Users,
  Settings2,
  Building2,
  ClipboardList,
  ChevronLeft,
} from 'lucide-react'
import { useRef } from 'react'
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
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        path: '/super-admin',
      },
    ],
  },
  {
    title: 'Account Management',
    items: [
      {
        id: 'users',
        label: 'Department Admin & Staff',
        icon: Users,
        path: '/super-admin/users',
      },
      {
        id: 'departments',
        label: 'Department Assignment',
        icon: Building2,
        path: '/super-admin/departments',
      },
    ],
  },
  {
    title: 'System',
    items: [
      {
        id: 'settings',
        label: 'System Settings',
        icon: Settings2,
        path: '/super-admin/settings',
      },
      {
        id: 'audit',
        label: 'Audit Log',
        icon: ClipboardList,
        path: '/super-admin/audit',
      },
    ],
  },
]

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobile = false,
  isDark,
  activePath,
  onNavigate,
}: SidebarProps) {
  const { signOut } = useAuth()

  const hoverLockRef = useRef(false)
  const hoverTimerRef = useRef<number | null>(null)

  const handleLogout = async () => {
    await signOut()
    onNavigate('/login')
  }

  const width = mobile
    ? '100%'
    : collapsed
      ? '76px'
      : '280px'

  const clearHoverTimer = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(
        hoverTimerRef.current
      )

      hoverTimerRef.current = null
    }
  }

  const scheduleToggle = () => {
    if (mobile) {
      return
    }

    if (hoverLockRef.current) {
      return
    }

    hoverLockRef.current = true

    clearHoverTimer()

    hoverTimerRef.current =
      window.setTimeout(() => {
        onToggleCollapse()

        hoverTimerRef.current = null

        window.setTimeout(() => {
          hoverLockRef.current = false
        }, 550)
      }, 30)
  }

  const handleMouseEnter = () => {
    if (!mobile && collapsed) {
      scheduleToggle()
    }
  }

  const handleMouseLeave = () => {
    if (!mobile && !collapsed) {
      scheduleToggle()
    }
  }

  return (
    <motion.aside
      initial={false}
      animate={{ width }}
      transition={{
        type: 'spring',
        stiffness: 260,
        damping: 28,
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`
        ${
          mobile
            ? 'flex h-full w-full'
            : 'fixed left-0 top-0 z-50 hidden h-screen lg:flex'
        }
        flex-col
        border-r
        ${
          isDark
            ? 'border-slate-800/70 bg-slate-950'
            : 'border-slate-200 bg-white'
        }
      `}
    >
      {/* HEADER */}
      <div
        className={`
          flex
          h-[72px]
          shrink-0
          items-center
          border-b
          ${
            isDark
              ? 'border-slate-800/70'
              : 'border-slate-200/80'
          }
          ${
            collapsed && !mobile
              ? 'justify-center px-2'
              : 'justify-between px-4'
          }
        `}
      >
        <div
          className={`
            flex
            min-w-0
            items-center
            gap-3
            ${
              collapsed && !mobile
                ? 'justify-center'
                : ''
            }
          `}
        >
          <img
            src={logo}
            alt="T.I.Pro-File"
            className="h-10 w-10 shrink-0 object-contain"
          />

          <AnimatePresence mode="wait">
            {(!collapsed || mobile) && (
              <motion.div
                initial={{
                  opacity: 0,
                  x: -6,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                exit={{
                  opacity: 0,
                  x: -6,
                }}
                transition={{
                  duration: 0.15,
                }}
                className="min-w-0"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-400">
                  Super Admin
                </p>

                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  T.I.Pro-File
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* MOBILE CLOSE BUTTON */}
        {mobile && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`
              rounded-full
              border
              p-1.5
              transition
              hover:text-amber-500
              ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-300'
                  : 'border-slate-200 bg-white text-slate-600'
              }
            `}
            aria-label="Close navigation"
          >
            <ChevronLeft size={18} />
          </button>
        )}
      </div>

      {/* NAVIGATION */}
      <nav
        className={`
          min-h-0
          flex-1
          overflow-y-auto
          overflow-x-hidden
          py-4
          ${
            collapsed && !mobile
              ? 'px-2'
              : 'px-3'
          }
        `}
      >
        <div className="space-y-4">
          {navigationGroups.map((group) => (
            <div key={group.title}>
              {/* GROUP TITLE */}
              <AnimatePresence mode="wait">
                {(!collapsed || mobile) && (
                  <motion.div
                    initial={{
                      opacity: 0,
                    }}
                    animate={{
                      opacity: 1,
                    }}
                    exit={{
                      opacity: 0,
                    }}
                    className={`
                      px-3
                      pb-2
                      pt-1
                      text-[10px]
                      font-semibold
                      uppercase
                      tracking-[0.28em]
                      ${
                        isDark
                          ? 'text-slate-500'
                          : 'text-slate-400'
                      }
                    `}
                  >
                    {group.title}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon

                  const active =
                    activePath === item.path

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        onNavigate(item.path)
                      }
                      title={
                        collapsed && !mobile
                          ? item.label
                          : undefined
                      }
                      className={`
                        group
                        flex
                        w-full
                        items-center
                        gap-3
                        rounded-2xl
                        px-2.5
                        py-2.5
                        text-left
                        transition
                        ${
                          collapsed && !mobile
                            ? 'justify-center'
                            : ''
                        }
                        ${
                          active
                            ? 'bg-amber-400/20 text-amber-700 shadow-sm dark:bg-amber-400/15 dark:text-amber-300'
                            : isDark
                              ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }
                      `}
                      aria-label={item.label}
                    >
                      <span
                        className={`
                          shrink-0
                          rounded-xl
                          p-2
                          ${
                            active
                              ? 'bg-amber-500/15 text-amber-600'
                              : isDark
                                ? 'bg-slate-800 text-slate-300'
                                : 'bg-slate-100 text-slate-500'
                          }
                        `}
                      >
                        <Icon size={17} />
                      </span>

                      <AnimatePresence mode="wait">
                        {(!collapsed ||
                          mobile) && (
                          <motion.span
                            initial={{
                              opacity: 0,
                              x: -5,
                            }}
                            animate={{
                              opacity: 1,
                              x: 0,
                            }}
                            exit={{
                              opacity: 0,
                              x: -5,
                            }}
                            className="truncate text-sm font-medium"
                          >
                            {item.label}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      {/* LOGOUT */}
      <div
        className={`
          shrink-0
          border-t
          p-3
          ${
            isDark
              ? 'border-slate-800/70'
              : 'border-slate-200/80'
          }
        `}
      >
        <button
          type="button"
          onClick={handleLogout}
          title={
            collapsed && !mobile
              ? 'Logout'
              : undefined
          }
          className={`
            flex
            w-full
            items-center
            gap-3
            rounded-2xl
            px-2.5
            py-2.5
            text-left
            text-sm
            font-medium
            transition
            ${
              collapsed && !mobile
                ? 'justify-center'
                : ''
            }
            ${
              isDark
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }
          `}
        >
          <span
            className={`
              shrink-0
              rounded-xl
              p-2
              ${
                isDark
                  ? 'bg-slate-800'
                  : 'bg-slate-100'
              }
            `}
          >
            <LogOut size={17} />
          </span>

          <AnimatePresence mode="wait">
            {(!collapsed || mobile) && (
              <motion.span
                initial={{
                  opacity: 0,
                  x: -5,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                exit={{
                  opacity: 0,
                  x: -5,
                }}
              >
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </motion.aside>
  )
}