
import { motion } from 'framer-motion'
import {
  type LucideIcon,
  Building2,
  ClipboardList,
  FileCheck2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  ScanLine,
  Search,
  Trash2,
  Upload,
  Users,
} from 'lucide-react'
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useAuth } from '../../hooks/useAuth'
import logo from '../../assets/logos/logo.png'
import {
  getAdminSidebarHovered,
  setAdminSidebarHovered,
} from '../../utils/adminSidebarHoverState'

// Retain pointer location across Sidebar remounts during route changes.
let lastPointerPosition: { x: number; y: number } | null = null

interface SidebarNavItem {
  label: string
  icon: LucideIcon
  path: string
}

const navItems: SidebarNavItem[] = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/admin',
  },
  {
    label: 'Document Management',
    icon: FileText,
    path: '/admin/documents',
  },
  {
    label: 'Upload Document',
    icon: Upload,
    path: '/admin/upload',
  },
  {
    label: 'Scanned Document',
    icon: ScanLine,
    path: '/admin/scanned',
  },
  {
    label: 'OCR Document Review',
    icon: FileCheck2,
    path: '/admin/ocr',
  },
  {
    label: 'Smart Search',
    icon: Search,
    path: '/admin/search',
  },
  {
    label: 'Folder Management',
    icon: FolderOpen,
    path: '/admin/folders',
  },
  {
    label: 'Trash',
    icon: Trash2,
    path: '/admin/trash',
  },
  {
    label: 'User Management',
    icon: Users,
    path: '/admin/users',
  },
  {
    label: 'Audit Log',
    icon: ClipboardList,
    path: '/admin/audit',
  },
]

interface SidebarProps {
  mobile?: boolean
  isDark?: boolean
  expanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
}

export default function Sidebar({
  mobile = false,
  isDark = false,
  expanded: controlledExpanded,
  onExpandedChange,
}: SidebarProps) {
  const navigate = useNavigate()
  const location = useLocation()

  const { signOut, userProfile } = useAuth()

  const sidebarRef = useRef<HTMLElement | null>(null)

  const [hovered, setHovered] = useState(
    () => getAdminSidebarHovered()
  )

  // Department assigned to the logged-in Admin in Supabase.
  const departmentName =
    userProfile?.department?.trim() || 'No Department Assigned'

  const updateHover = useCallback(
    (inside: boolean) => {
      if (mobile) return

      setAdminSidebarHovered(inside)
      setHovered(inside)
      onExpandedChange?.(inside)
    },
    [mobile, onExpandedChange]
  )

  useLayoutEffect(() => {
    if (mobile) return

    const checkPointer = () => {
      const element = sidebarRef.current

      if (!element || !lastPointerPosition) return

      const rect = element.getBoundingClientRect()
      const { x, y } = lastPointerPosition

      const effectiveRight = getAdminSidebarHovered()
        ? Math.max(rect.right, rect.left + 288)
        : rect.right

      updateHover(
        x >= rect.left &&
          x < effectiveRight &&
          y >= rect.top &&
          y < rect.bottom
      )
    }

    checkPointer()

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return

      lastPointerPosition = {
        x: event.clientX,
        y: event.clientY,
      }

      checkPointer()
    }

    document.addEventListener(
      'pointermove',
      onPointerMove,
      { passive: true }
    )

    return () => {
      document.removeEventListener(
        'pointermove',
        onPointerMove
      )
    }
  }, [mobile, updateHover])

  const expanded =
    controlledExpanded ?? (mobile || hovered)

  const isActive = (path: string) => {
    if (path === '/admin') {
      return location.pathname === '/admin'
    }

    return (
      location.pathname === path ||
      location.pathname.startsWith(`${path}/`)
    )
  }

  const handleNavigate = (path: string) => {
    navigate(path)
  }

  const handleLogout = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Error signing out:', error)
    } finally {
      navigate('/login', { replace: true })
    }
  }

  const handleMouseEnter = () => {
    if (mobile) return
    updateHover(true)
  }

  const handleMouseLeave = () => {
    if (mobile) return
    updateHover(false)
  }

  const sidebarWidth = mobile
    ? '100%'
    : expanded
      ? 288
      : 80

  const smoothTransition = {
    duration: 0.35,
    ease: [0.22, 1, 0.36, 1],
  } as const

  const itemBaseClass = `
    group relative flex h-11 w-full items-center
    rounded-xl text-left transition-colors duration-300
  `

  const itemSpacingClass = expanded
    ? 'justify-start px-3'
    : 'justify-center px-0'

  const inactiveClass = isDark
    ? 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'

  const activeClass = isDark
    ? 'bg-slate-700/80 text-white shadow-sm'
    : 'bg-white/80 text-slate-900 shadow-sm'

  const iconPositionClass = expanded
    ? 'relative'
    : `
      absolute left-1/2 top-1/2
      -translate-x-1/2 -translate-y-1/2
    `

  return (
    <motion.aside
      ref={sidebarRef}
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
        width: sidebarWidth,
      }}
      transition={smoothTransition}
      onMouseMove={(event) => {
        lastPointerPosition = {
          x: event.clientX,
          y: event.clientY,
        }
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`
        ${
          mobile
            ? 'fixed inset-y-0 left-0 z-[70] w-full'
            : 'fixed left-0 top-0 z-50 hidden lg:flex'
        }
        h-screen shrink-0 flex-col overflow-hidden border-r
        ${
          isDark
            ? `
              border-slate-700
              bg-[linear-gradient(135deg,_#111827_0%,_#1f2937_45%,_#0f172a_100%)]
              text-slate-100
            `
            : `
              border-slate-300/80
              bg-[linear-gradient(135deg,_#fdf8ed_0%,_#f7efe2_45%,_#efe7d8_100%)]
              text-slate-900
            `
        }
      `}
    >
      {/* HEADER */}
      <div
        className={`
          flex h-20 w-full shrink-0 items-center border-b
          ${isDark ? 'border-slate-700' : 'border-slate-300/70'}
          ${expanded ? 'justify-start px-5' : 'justify-center px-0'}
        `}
      >
        <motion.div
          initial={false}
          animate={{
            scale: expanded ? 1 : 0.9,
          }}
          transition={smoothTransition}
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
          "
        >
          <img
            src={logo}
            alt="T.I.Pro-File"
            className="h-11 w-11 object-contain"
          />
        </motion.div>

        <motion.div
          initial={false}
          animate={{
            width: expanded ? 'auto' : 0,
            opacity: expanded ? 1 : 0,
            marginLeft: expanded ? 12 : 0,
          }}
          transition={smoothTransition}
          className="overflow-hidden whitespace-nowrap"
        >
          <div>
            <p
              className={`text-sm font-bold ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              T.I.Pro-File
            </p>

            <p
              className={`text-[10px] font-medium ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Department Admin
            </p>
          </div>
        </motion.div>
      </div>

      {/* NAVIGATION */}
      <nav
        className={`
          flex min-h-0 flex-1 flex-col
          overflow-y-auto overflow-x-hidden py-4
          ${expanded ? 'px-3' : 'px-0'}
        `}
        aria-label="Admin sidebar"
      >
        <div className="w-full space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.path)
            const Icon = item.icon

            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNavigate(item.path)}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                title={expanded ? undefined : item.label}
                className={`
                  ${itemBaseClass}
                  ${itemSpacingClass}
                  ${active ? activeClass : inactiveClass}
                `}
              >
                <span
                  className={`
                    flex h-5 w-5 shrink-0
                    items-center justify-center
                    ${iconPositionClass}
                  `}
                >
                  <Icon
                    className={`
                      h-5 w-5
                      ${
                        active
                          ? isDark
                            ? 'text-white'
                            : 'text-slate-900'
                          : isDark
                            ? 'text-slate-400 group-hover:text-white'
                            : 'text-slate-500 group-hover:text-slate-900'
                      }
                    `}
                  />
                </span>

                <motion.span
                  initial={false}
                  animate={{
                    width: expanded ? 'auto' : 0,
                    opacity: expanded ? 1 : 0,
                    marginLeft: expanded ? 12 : 0,
                  }}
                  transition={smoothTransition}
                  className={`
                    min-w-0 overflow-hidden whitespace-nowrap
                    text-sm font-medium
                    ${expanded ? 'flex-1' : 'flex-none'}
                  `}
                >
                  {item.label}
                </motion.span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* FOOTER: ASSIGNED DEPARTMENT AND LOGOUT */}
      <div
        className={`
          w-full shrink-0 border-t p-3
          ${isDark ? 'border-slate-700' : 'border-slate-300/70'}
        `}
      >
        {/* Assigned Department */}
        <div
          title={departmentName}
          className={`
            flex min-h-12 w-full items-center rounded-xl
            ${expanded ? 'justify-start px-3' : 'justify-center'}
            ${
              isDark
                ? 'bg-slate-800/50'
                : 'bg-white/40'
            }
          `}
        >
          <Building2
            className={`
              h-5 w-5 shrink-0
              ${isDark ? 'text-slate-300' : 'text-slate-600'}
            `}
          />

          <motion.div
            initial={false}
            animate={{
              width: expanded ? 'auto' : 0,
              opacity: expanded ? 1 : 0,
              marginLeft: expanded ? 12 : 0,
            }}
            transition={smoothTransition}
            className="min-w-0 flex-1 overflow-hidden"
          >
            <p
              className={`text-[10px] font-medium ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Assigned Department
            </p>

            <p
              className={`
                truncate text-xs font-semibold
                ${isDark ? 'text-slate-100' : 'text-slate-900'}
              `}
            >
              {departmentName}
            </p>
          </motion.div>
        </div>

        {/* Divider */}
        <div
          className={`
            my-3 border-t
            ${isDark ? 'border-slate-700' : 'border-slate-300/70'}
          `}
        />

        {/* Logout */}
        <button
          type="button"
          onClick={() => void handleLogout()}
          aria-label="Logout"
          title={expanded ? undefined : 'Logout'}
          className={`
            ${itemBaseClass}
            ${itemSpacingClass}
            ${
              isDark
                ? 'text-red-400 hover:bg-red-950/40 hover:text-red-300'
                : 'text-red-600 hover:bg-red-50 hover:text-red-700'
            }
          `}
        >
          <span
            className={`
              flex h-5 w-5 shrink-0
              items-center justify-center
              ${iconPositionClass}
            `}
          >
            <LogOut className="h-5 w-5" />
          </span>

          <motion.span
            initial={false}
            animate={{
              width: expanded ? 'auto' : 0,
              opacity: expanded ? 1 : 0,
              marginLeft: expanded ? 12 : 0,
            }}
            transition={smoothTransition}
            className="
              overflow-hidden whitespace-nowrap
              text-sm font-semibold
            "
          >
            Logout
          </motion.span>
        </button>
      </div>
    </motion.aside>
  )
}
