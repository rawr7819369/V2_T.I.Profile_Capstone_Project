import { motion } from 'framer-motion'
import { Plus } from 'lucide-react'

export default function OCRFloatingActionButton() {
  return (
    <motion.button whileTap={{ scale: 0.97 }} className="fixed bottom-5 right-5 flex h-14 w-14 items-center justify-center rounded-full bg-slate-950 text-white shadow-[0_18px_45px_rgba(15,23,42,0.25)]">
      <Plus className="h-6 w-6" />
    </motion.button>
  )
}
