import { motion } from 'framer-motion'
import StorageSummaryCard from '../../components/storage/StorageSummaryCard'
import StorageUsageCard from '../../components/storage/StorageUsageCard'
import type { StorageSummary } from '../../mock/storageData'

interface StorageDashboardProps {
  summary: StorageSummary
}

export default function StorageDashboard({ summary }: StorageDashboardProps) {
  const percentUsed = Math.round((summary.usedGB / summary.capacityGB) * 100)

  return (
    <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
      <StorageSummaryCard used={summary.usedGB} available={summary.capacityGB - summary.usedGB} percentUsed={percentUsed} />
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.08 }}>
        <StorageUsageCard used={summary.usedGB} capacity={summary.capacityGB} lastUpdated={summary.lastUpdated} />
      </motion.div>
    </div>
  )
}
