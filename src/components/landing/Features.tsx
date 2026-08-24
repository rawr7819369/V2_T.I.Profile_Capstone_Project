import { motion } from 'framer-motion'
import {
  Archive,
  BadgeCheck,
  Camera,
  Files,
  MessageSquareText,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  TimerReset,
  Users,
} from 'lucide-react'
import FeatureCard from './FeatureCard'
import SectionTitle from './SectionTitle'

const features = [
  { icon: ScanSearch, title: 'OCR Document Recognition', description: 'Extract text, tables, metadata, and structure from scans, PDFs, and images with remarkable speed.' },
  { icon: Sparkles, title: 'AI Memorandum Drafting', description: 'Generate structured academic or administrative memoranda with AI assistance and editable drafts.' },
  { icon: Files, title: 'Smart OCR Search', description: 'Locate files using extracted content, keywords, tags, and document context across departments.' },
  { icon: Users, title: 'Digital Approval Workflow', description: 'Route forms, notices, and memos through secure approval chains with clear status tracking.' },
  { icon: ShieldCheck, title: 'Role-Based Access', description: 'Control access to sensitive records through institutional roles and department permissions.' },
  { icon: Camera, title: 'QR Code Sharing', description: 'Share documents safely with scannable links that open directly to the relevant record.' },
  { icon: TimerReset, title: 'File Version History', description: 'Track document changes and revert to earlier iterations without losing context.' },
  { icon: BadgeCheck, title: 'Audit Trail', description: 'Record every action for compliance visibility, board reporting, and internal accountability.' },
  { icon: MessageSquareText, title: 'Smart Notifications', description: 'Alert teams when approvals, updates, or critical events need attention.' },
  { icon: Archive, title: 'Secure Archive', description: 'Preserve inactive documents in a clean, searchable archive with retention policies.' },
  { icon: Sparkles, title: 'Analytics Dashboard', description: 'Monitor document throughput, approvals, OCR health, and active institutional workflows.' },
  { icon: Users, title: 'Department Collaboration', description: 'Keep departments aligned with shared review, filing, and approval experiences.' },
]

export default function Features() {
  return (
    <section id="features" className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionTitle eyebrow="Features" title="An intelligent operating layer for every file" description="Built for premium SaaS teams that want sophisticated search, secure collaboration, and polished workflows." />
        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {features.map((feature, index) => (
            <motion.div key={feature.title} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.35, delay: index * 0.04 }}>
              <FeatureCard {...feature} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
