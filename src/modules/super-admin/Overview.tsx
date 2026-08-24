import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Activity, Building2, HardDrive, Users2, ShieldCheck } from 'lucide-react'
import StatCard from '../../components/super-admin/StatCard'
import { getAllUsers } from '../../firebase/firestore'

interface StatData {
  title: string
  value: string
  detail: string
  icon: React.ReactNode
  trend: string
  accent: 'amber' | 'emerald' | 'slate' | 'rose'
}

export default function Overview() {
  const [stats, setStats] = useState<StatData[]>([
    { title: 'Total Users', value: '0', detail: 'Loading...', icon: <Users2 size={20} />, trend: '+0%', accent: 'amber' },
    { title: 'Active Users', value: '0', detail: 'Loading...', icon: <Activity size={20} />, trend: '+0%', accent: 'emerald' },
    { title: 'Total Departments', value: '0', detail: 'Loading...', icon: <Building2 size={20} />, trend: '+0', accent: 'slate' },
    { title: 'Department Admins', value: '0', detail: 'Loading...', icon: <ShieldCheck size={20} />, trend: '+0', accent: 'rose' },
    { title: 'Institution Storage Used', value: '0%', detail: 'Loading...', icon: <HardDrive size={20} />, trend: '+0%', accent: 'amber' },
  ])

  useEffect(() => {
    loadStats()
    // Refresh stats every 30 seconds for real-time updates
    const interval = setInterval(loadStats, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadStats = async () => {
    try {
      const users = await getAllUsers()
      const now = Date.now()
      const thirtyDaysAgo = now - (30 * 24 * 60 * 60 * 1000)

      // Calculate total users
      const totalUsers = users.length

      // Calculate active users (last login within 30 days)
      const activeUsers = users.filter((user) => {
        if (!user.lastLoginAt) return false
        let lastLoginTime: number
        if (typeof user.lastLoginAt === 'object' && 'toMillis' in user.lastLoginAt) {
          lastLoginTime = user.lastLoginAt.toMillis()
        } else {
          lastLoginTime = new Date(user.lastLoginAt as any).getTime()
        }
        return lastLoginTime > thirtyDaysAgo
      }).length

      // Calculate unique departments
      const departments = new Set(users.map((user) => user.department || 'General')).size

      // Calculate department admins
      const adminCount = users.filter((user) => user.role === 'admin').length

      // Calculate active percentage
      const activePercentage = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0

      setStats([
        {
          title: 'Total Users',
          value: totalUsers.toLocaleString(),
          detail: `Across ${departments} departments`,
          icon: <Users2 size={20} />,
          trend: '+0%',
          accent: 'amber',
        },
        {
          title: 'Active Users',
          value: activeUsers.toLocaleString(),
          detail: `${activePercentage}% active in the last 30 days`,
          icon: <Activity size={20} />,
          trend: '+0%',
          accent: 'emerald',
        },
        {
          title: 'Total Departments',
          value: departments.toString(),
          detail: 'Active departments',
          icon: <Building2 size={20} />,
          trend: '+0',
          accent: 'slate',
        },
        {
          title: 'Department Admins',
          value: adminCount.toString(),
          detail: 'Provisioned for governance',
          icon: <ShieldCheck size={20} />,
          trend: '+0',
          accent: 'rose',
        },
        {
          title: 'Institution Storage Used',
          value: '0%',
          detail: 'Storage tracking coming soon',
          icon: <HardDrive size={20} />,
          trend: '+0%',
          accent: 'amber',
        },
      ])
    } catch (error) {
      console.error('Error loading stats:', error)
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-5 md:grid-cols-2">
      {stats.map((stat, index) => (
        <motion.div key={stat.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
          <StatCard {...stat} />
        </motion.div>
      ))}
    </div>
  )
}
