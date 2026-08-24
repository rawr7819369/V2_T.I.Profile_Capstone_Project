import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import type { ProfileFormValues } from '../../types/profile'

interface ContactInformationProps {
  defaultValues: ProfileFormValues
}

export default function ContactInformation({ defaultValues }: ContactInformationProps) {
  const { register } = useForm<ProfileFormValues>({ defaultValues })

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
    >
      <div>
        <h3 className="text-xl font-semibold text-slate-900">Contact Information</h3>
        <p className="mt-1 text-sm text-slate-500">Keep your office and communication details current.</p>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="text-sm font-medium text-slate-700 md:col-span-2">
          <span className="mb-2 block">Email Address</span>
          <input type="email" {...register('email')} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-yellow-400" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          <span className="mb-2 block">Mobile Number</span>
          <input {...register('mobileNumber')} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-yellow-400" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          <span className="mb-2 block">Telephone</span>
          <input {...register('telephone')} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-yellow-400" />
        </label>
      </div>
    </motion.section>
  )
}
