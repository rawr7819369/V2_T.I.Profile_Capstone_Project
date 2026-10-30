
import { motion } from 'framer-motion'
import {
  type LucideIcon,
  ChevronLeft,
  ClipboardList,
  FileCheck,
  FileSearch,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  ScanLine,
  Search,
  Send,
  Trash2,
  Upload,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import logo from '../../assets/logos/logo.png'

interface SidebarNavItem {
  label: string
  icon: LucideIcon
  path: string
}

interface SidebarNavSection {
  title: string
  items: SidebarNavItem[]
}

const navSections: SidebarNavSection[] = [
  {
    title: 'Workspace',
    items: [
      {
        label: 'Dashboard',
        icon: LayoutDashboard,
        path: '/staff',
      },
      {
        label: 'Upload Document',
        icon: Upload,
        path: '/staff/upload',
      },
      {
        label: 'Scan Document',
        icon: ScanLine,
        path: '/staff/scan',
      },
      {
        label: 'OCR Review',
        icon: FileCheck,
        path: '/staff/ocr-review',
      },
      {
        label: 'Document Management',
        icon: FileText,
        path: '/staff/documents',
      },
      {
        label: 'Search Documents',
        icon: Search,
        path: '/staff/search',
      },
      {
        label: 'Folder Management',
        icon: FolderOpen,
        path: '/staff/folders',
      },
      {
        label: 'Submitted Documents',
        icon: Send,
        path: '/staff/submitted',
      },
      {
        label: 'Filtered Documents',
        icon: FileSearch,
        path: '/staff/filtered',
      },
      {
        label: 'Trash',
        icon: Trash2,
        path: '/staff/trash',
      },
      {
        label: 'Audit Log',
        icon: ClipboardList,
        path: '/staff/audit-log',
      },
    ],
  },
]

interface SidebarProps {
  collapsed?: boolean
  onToggleCollapse: () => void
  mobile?: boolean
  expanded?: boolean
  isDark: boolean
}

export default function Sidebar({
  onToggleCollapse,
  mobile = false,
  expanded = false,
  isDark,
}: SidebarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { signOut, userProfile } = useAuth()

  const isActive = (path: string) => {
    if (path === '/staff') {
      return location.pathname === '/staff'
    }

    return (
      location.pathname === path ||
      location.pathname.startsWith(`${path}/`)
    )
  }

  const handleNavigate = (path: string) => {
    navigate(path)

    if (mobile) {
      onToggleCollapse()
    }
  }

  const handleLogout = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Failed to sign out:', error)
    } finally {
      navigate('/login', { replace: true })
    }
  }

  const sidebarBackground = isDark
    ? 'bg-[#020618]'
    : 'bg-white'

  const sidebarBorder = isDark
    ? 'border-slate-800'
    : 'border-slate-200'

  const primaryText = isDark
    ? 'text-slate-100'
    : 'text-slate-800'

  const secondaryText = isDark
    ? 'text-slate-400'
    : 'text-slate-500'

  const department =
    userProfile?.department?.trim() ||
    'No department assigned'

  return (
    <motion.aside
      initial={
        mobile
          ? {
              x: -24,
              opacity: 0,
            }
          : false
      }
      animate={{
        x: 0,
        opacity: 1,
      }}
      transition={{
        duration: 0.35,
        ease: [0.4, 0, 0.2, 1],
      }}
      data-expanded={mobile || expanded}
      className={`
        group flex h-full w-full flex-col
        overflow-hidden border-r shadow-xl
        ${sidebarBorder}
        ${sidebarBackground}
      `}
    >
      {/* ====================================================== */}
      {/* SIDEBAR HEADER                                         */}
      {/* ====================================================== */}

      <div
        className={`
          flex h-20 shrink-0 items-center
          border-b ${sidebarBorder}
          ${
            mobile
              ? 'justify-between px-5'
              : `
                justify-center px-2
                transition-all duration-300
                group-data-[expanded=true]:justify-between
                group-data-[expanded=true]:px-5
              `
          }
        `}
      >
        <div
          className={`
            flex min-w-0 items-center
            ${
              mobile
                ? 'gap-3'
                : `
                  justify-center gap-0
                  transition-all duration-300
                  group-data-[expanded=true]:gap-3
                `
            }
          `}
        >
          <img
            src={logo}
            alt="T.I.Pro-File"
            className="h-10 w-10 shrink-0 object-contain"
          />

          <div
            className={`
              min-w-0 overflow-hidden whitespace-nowrap
              ${
                mobile
                  ? 'block'
                  : `
                    w-0 opacity-0
                    transition-all duration-300
                    group-data-[expanded=true]:w-auto
                    group-data-[expanded=true]:opacity-100
                  `
              }
            `}
          >
            <p
              className={`text-sm font-bold ${primaryText}`}
            >
              T.I.Pro-File
            </p>

            <p
              className={`text-[11px] ${secondaryText}`}
            >
              Staff Portal
            </p>
          </div>
        </div>

        {mobile && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`
              rounded-lg p-2 transition
              ${
                isDark
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }
            `}
            aria-label="Close sidebar"
          >
            <ChevronLeft size={20} />
          </button>
        )}
      </div>

      {/* ====================================================== */}
      {/* NAVIGATION                                             */}
      {/* ====================================================== */}

      <nav
        className="
          flex-1 overflow-x-hidden overflow-y-auto
          px-3 py-5
        "
      >
        <div className="space-y-6">
          {navSections.map(section => (
            <div
              key={section.title}
              className="space-y-2"
            >
              <p
                className={`
                  overflow-hidden whitespace-nowrap px-3
                  text-[10px] font-semibold uppercase
                  tracking-[0.18em] ${secondaryText}
                  ${
                    mobile
                      ? ''
                      : `
                        h-0 opacity-0
                        transition-all duration-300
                        group-data-[expanded=true]:h-4
                        group-data-[expanded=true]:opacity-100
                      `
                  }
                `}
              >
                {section.title}
              </p>

              <div className="space-y-1">
                {section.items.map(item => {
                  const Icon = item.icon
                  const active = isActive(item.path)

                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() =>
                        handleNavigate(item.path)
                      }
                      aria-current={
                        active ? 'page' : undefined
                      }
                      title={
                        mobile
                          ? undefined
                          : item.label
                      }
                      className={`
                        flex w-full items-center
                        rounded-xl py-3 text-left
                        transition-all duration-200
                        ${
                          mobile
                            ? 'gap-3 px-3'
                            : `
                              justify-center gap-0 px-2
                              group-data-[expanded=true]:justify-start
                              group-data-[expanded=true]:gap-3
                              group-data-[expanded=true]:px-3
                            `
                        }
                        ${
                          active
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10'
                            : isDark
                              ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                        }
                      `}
                    >
                      <Icon
                        size={20}
                        strokeWidth={
                          active ? 2.4 : 2
                        }
                        className="shrink-0"
                      />

                      <span
                        className={`
                          min-w-0 overflow-hidden
                          whitespace-nowrap
                          text-sm font-medium
                          ${
                            mobile
                              ? ''
                              : `
                                w-0 opacity-0
                                transition-all duration-300
                                group-data-[expanded=true]:w-auto
                                group-data-[expanded=true]:opacity-100
                              `
                          }
                        `}
                      >
                        {item.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      {/* ====================================================== */}
      {/* DEPARTMENT INFORMATION                                 */}
      {/* ====================================================== */}

      <div
        className={`
          shrink-0 overflow-hidden px-3 pb-3
          ${
            mobile
              ? ''
              : `
                h-0 opacity-0
                transition-all duration-300
                group-data-[expanded=true]:h-[92px]
                group-data-[expanded=true]:opacity-100
              `
          }
        `}
      >
        <div
          className={`
            rounded-xl border p-3
            ${sidebarBorder}
            ${
              isDark
                ? 'bg-slate-900/70'
                : 'bg-slate-50'
            }
          `}
        >
          <p
            className={`
              text-[10px] font-semibold
              uppercase tracking-wider
              ${secondaryText}
            `}
          >
            Department
          </p>

          <p
            title={department}
            className={`
              mt-1 truncate text-xs font-medium
              ${primaryText}
            `}
          >
            {department}
          </p>
        </div>
      </div>

      {/* ====================================================== */}
      {/* LOGOUT                                                 */}
      {/* ====================================================== */}

      <div
        className={`
          shrink-0 border-t p-3
          ${sidebarBorder}
        `}
      >
        <button
          type="button"
          onClick={() => {
            void handleLogout()
          }}
          title={
            mobile
              ? undefined
              : 'Logout'
          }
          className={`
            flex w-full items-center
            rounded-xl py-3 text-left
            transition-all duration-200
            ${
              mobile
                ? 'gap-3 px-3'
                : `
                  justify-center gap-0 px-2
                  group-data-[expanded=true]:justify-start
                  group-data-[expanded=true]:gap-3
                  group-data-[expanded=true]:px-3
                `
            }
            ${
              isDark
                ? 'text-red-400 hover:bg-red-500/10 hover:text-red-300'
                : 'text-red-600 hover:bg-red-50 hover:text-red-700'
            }
          `}
        >
          <LogOut
            size={20}
            className="shrink-0"
          />

          <span
            className={`
              overflow-hidden whitespace-nowrap
              text-sm font-medium
              ${
                mobile
                  ? ''
                  : `
                    w-0 opacity-0
                    transition-all duration-300
                    group-data-[expanded=true]:w-auto
                    group-data-[expanded=true]:opacity-100
                  `
              }
            `}
          >
            Logout
          </span>
        </button>
      </div>
    </motion.aside>
  )
}
