import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import type { ProfileFormValues } from '../../types/profile'

interface PersonalInformationProps {
  defaultValues: ProfileFormValues
}

export default function PersonalInformation({ defaultValues }: PersonalInformationProps) {
  const { register } = useForm<ProfileFormValues>({ defaultValues })

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold text-slate-900">Personal Information</h3>
          <p className="mt-1 text-sm text-slate-500">Manage the identity details visible to your team.</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">
          <span className="mb-2 block">First Name</span>
          <input {...register('firstName')} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none ring-0 transition focus:border-yellow-400" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          <span className="mb-2 block">Middle Name</span>
          <input {...register('middleName')} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-yellow-400" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          <span className="mb-2 block">Last Name</span>
          <input {...register('lastName')} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-yellow-400" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          <span className="mb-2 block">Gender</span>
          <select {...register('gender')} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-yellow-400">
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Non-binary">Non-binary</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          <span className="mb-2 block">Birthdate</span>
          <input type="date" {...register('birthdate')} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-yellow-400" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          <span className="mb-2 block">Position</span>
          <input {...register('position')} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-yellow-400" />
        </label>
      </div>
    </motion.section>
  )
}
