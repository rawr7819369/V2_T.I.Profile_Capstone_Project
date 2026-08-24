import { motion } from 'framer-motion'
import SessionTable from '../../components/users/SessionTable'

const sessions = [
  { user: 'Alex Mendoza', browser: 'Chrome', device: 'Surface Laptop', os: 'Windows 11', ip: '192.168.1.22', loginTime: '2026-07-16 08:14', lastActivity: 'Just now' },
  { user: 'Maria Santos', browser: 'Safari', device: 'MacBook Pro', os: 'macOS', ip: '192.168.1.31', loginTime: '2026-07-16 07:28', lastActivity: '10 mins ago' },
  { user: 'Noah Villanueva', browser: 'Edge', device: 'Pixel 8', os: 'Android', ip: '192.168.1.44', loginTime: '2026-07-16 06:50', lastActivity: '41 mins ago' },
]

export default function UserSessions() {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="space-y-4">
      <SessionTable sessions={sessions} />
    </motion.div>
  )
}
