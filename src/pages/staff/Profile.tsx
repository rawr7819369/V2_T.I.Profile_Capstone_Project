import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Save,
  User,
  X,
} from 'lucide-react'

import StaffLayout from '../../layouts/StaffLayout'
import { useAuth } from '../../hooks/useAuth'
import { updateUser } from '../../supabase/profiles'
import { supabase } from '../../supabase/config'

const AVATAR_BUCKET = 'avatars'
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

function readThemeMode(): boolean {
  try {
    const saved = localStorage.getItem('theme-mode')

    if (saved === 'true') return true
    if (saved === 'false' || saved === null) return false

    return JSON.parse(saved) === true
  } catch {
    return false
  }
}

export default function StaffProfilePage() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { currentUser, userProfile, refreshProfile } = useAuth()

  const [isDark, setIsDark] = useState(readThemeMode)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error'>(
    'success',
  )

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [gender, setGender] = useState('')
  const [birthdate, setBirthdate] = useState('')
  const [position, setPosition] = useState('')
  const [officeLocation, setOfficeLocation] = useState('')

  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState('')

  // Keep the profile theme synchronized with the staff layout.
  useEffect(() => {
    const syncTheme = () => {
      setIsDark(readThemeMode())
    }

    // The Topbar changes the theme in the same tab.
    // The storage event covers changes made in another tab.
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'))
    })

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })

    window.addEventListener('storage', syncTheme)
    syncTheme()

    return () => {
      observer.disconnect()
      window.removeEventListener('storage', syncTheme)
    }
  }, [])

  useEffect(() => {
    if (!userProfile) return

    const fullName = userProfile.fullName?.trim() ?? ''
    const nameParts = fullName.split(/\s+/).filter(Boolean)

    setFirstName(nameParts[0] ?? '')
    setLastName(nameParts.slice(1).join(' '))
    setPhone(userProfile.phone ?? '')
    setGender(userProfile.gender ?? '')
    setBirthdate(userProfile.birthdate?.slice(0, 10) ?? '')
    setPosition(userProfile.position ?? '')
    setOfficeLocation(userProfile.officeLocation ?? '')
  }, [userProfile])

  useEffect(() => {
    if (!selectedPhoto) {
      setPhotoPreview('')
      return
    }

    const objectUrl = URL.createObjectURL(selectedPhoto)
    setPhotoPreview(objectUrl)

    return () => URL.revokeObjectURL(objectUrl)
  }, [selectedPhoto])

  const showMessage = (
    message: string,
    type: 'success' | 'error',
  ) => {
    setSaveMessage(message)
    setMessageType(type)
  }

  const handlePhotoSelection = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

    if (!allowedTypes.includes(file.type)) {
      showMessage('Choose a JPG, PNG, or WebP image.', 'error')
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      showMessage('The image must be 5 MB or smaller.', 'error')
      return
    }

    setSelectedPhoto(file)
    showMessage('Photo selected. Save changes to upload it.', 'success')
  }

  const uploadPhoto = async (): Promise<string | undefined> => {
    if (!selectedPhoto || !currentUser?.id) return undefined

    setIsUploadingPhoto(true)

    try {
      const extensionByType: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
      }

      const extension = extensionByType[selectedPhoto.type]
      const filePath = `${currentUser.id}/avatar-${Date.now()}.${extension}`

      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(filePath, selectedPhoto, {
          cacheControl: '3600',
          contentType: selectedPhoto.type,
          upsert: false,
        })

      if (uploadError) throw uploadError

      const { data } = supabase.storage
        .from(AVATAR_BUCKET)
        .getPublicUrl(filePath)

      if (!data.publicUrl) {
        throw new Error('Supabase did not return a public image URL.')
      }

      return data.publicUrl
    } finally {
      setIsUploadingPhoto(false)
    }
  }

  const handleSave = async () => {
    if (!currentUser?.id) {
      showMessage(
        'Unable to save your profile because your user session is unavailable.',
        'error',
      )
      return
    }

    if (!firstName.trim()) {
      showMessage('First name is required.', 'error')
      return
    }

    setIsSaving(true)
    setSaveMessage('')

    try {
      const fullName = [firstName.trim(), lastName.trim()]
        .filter(Boolean)
        .join(' ')

      const uploadedAvatar = await uploadPhoto()

      await updateUser(currentUser.id, {
        fullName,
        phone: phone.trim(),
        gender: gender || undefined,
        birthdate: birthdate || undefined,
        position: position.trim(),
        officeLocation: officeLocation.trim(),
        ...(uploadedAvatar ? { avatar: uploadedAvatar } : {}),
      })

      await refreshProfile()

      setSelectedPhoto(null)
      showMessage('Profile updated successfully.', 'success')
    } catch (error) {
      console.error('Failed to update staff profile:', error)

      const errorMessage =
        error instanceof Error ? error.message : ''

      if (
        errorMessage.toLowerCase().includes('bucket') ||
        errorMessage.toLowerCase().includes('storage')
      ) {
        showMessage(
          'Photo upload failed. Check that the avatars bucket and its storage policies are configured in Supabase.',
          'error',
        )
      } else {
        showMessage(
          errorMessage
            ? `Unable to save your profile: ${errorMessage}`
            : 'Failed to update your profile. Please try again.',
          'error',
        )
      }
    } finally {
      setIsSaving(false)
    }
  }

  const fullName =
    userProfile?.fullName?.trim() ||
    [firstName.trim(), lastName.trim()].filter(Boolean).join(' ') ||
    'Staff User'

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  const displayedPhoto = photoPreview || userProfile?.avatar || ''

  const inputClass = `w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${
    isDark
      ? 'border-slate-700 bg-[#020618] text-slate-100 placeholder:text-slate-500'
      : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400'
  }`

  const readOnlyInputClass = `w-full rounded-xl border px-4 py-3 text-sm outline-none ${
    isDark
      ? 'border-slate-700 bg-slate-800 text-slate-400'
      : 'border-slate-200 bg-slate-100 text-slate-500'
  }`

  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500'

  const cardClass = `rounded-2xl border p-5 sm:p-6 ${
    isDark
      ? 'border-slate-800 bg-slate-900/80 shadow-xl shadow-black/10'
      : 'border-slate-200 bg-white shadow-sm'
  }`

  const labelClass = `mb-2 block text-sm font-semibold ${
    isDark ? 'text-slate-200' : 'text-slate-700'
  }`

  return (
    <StaffLayout>
      <div
        className={`min-h-full rounded-2xl transition-colors duration-300 ${
          isDark
            ? 'bg-[#020618] text-slate-100'
            : 'bg-slate-50 text-slate-900'
        }`}
      >
        <div className="mx-auto max-w-6xl px-3 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold">My Profile</h1>
              <p className={`mt-1 text-sm ${mutedText}`}>
                Manage your personal information and profile picture.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/staff')}
              className={`inline-flex w-fit items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className={`${cardClass} h-fit`}
            >
              <div className="flex flex-col items-center text-center">
                <div className="relative">
                  <div
                    className={`flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 ${
                      isDark
                        ? 'border-slate-700 bg-slate-800'
                        : 'border-slate-100 bg-slate-100'
                    }`}
                  >
                    {displayedPhoto ? (
                      <img
                        src={displayedPhoto}
                        alt="Profile"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span
                        className={`text-3xl font-bold ${
                          isDark ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {initials || <User size={42} />}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isSaving}
                    title="Choose profile picture"
                    aria-label="Choose profile picture"
                    className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Camera size={16} />
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoSelection}
                    className="hidden"
                  />
                </div>

                <h2 className="mt-4 break-words text-lg font-bold">
                  {fullName}
                </h2>

                <p className={`mt-1 text-sm ${mutedText}`}>
                  {userProfile?.position || 'Staff'}
                </p>

                <div
                  className={`mt-4 rounded-full px-3 py-1 text-xs font-semibold ${
                    isDark
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'bg-emerald-50 text-emerald-600'
                  }`}
                >
                  {userProfile?.status || 'Active'}
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSaving}
                  className={`mt-5 inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
                    isDark
                      ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <ImagePlus size={16} />
                  Change Photo
                </button>

                {selectedPhoto && (
                  <div className="mt-3 flex items-center gap-2">
                    <p className={`max-w-40 truncate text-xs ${mutedText}`}>
                      {selectedPhoto.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedPhoto(null)}
                      aria-label="Remove selected photo"
                      title="Remove selected photo"
                      className="rounded-full p-1 text-red-500 hover:bg-red-500/10"
                    >
                      <X size={15} />
                    </button>
                  </div>
                )}

                <p className={`mt-3 text-xs ${mutedText}`}>
                  JPG, PNG, or WebP. Maximum 5 MB.
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className={cardClass}
            >
              <div className="mb-6">
                <h2 className="text-lg font-bold">Personal Information</h2>
                <p className={`mt-1 text-sm ${mutedText}`}>
                  Update your information and save your changes.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="firstName" className={labelClass}>
                    First Name
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    className={inputClass}
                    placeholder="Enter first name"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="lastName" className={labelClass}>
                    Last Name
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    className={inputClass}
                    placeholder="Enter last name"
                  />
                </div>

                <div>
                  <label htmlFor="email" className={labelClass}>
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={userProfile?.email ?? ''}
                    readOnly
                    className={readOnlyInputClass}
                  />
                </div>

                <div>
                  <label htmlFor="employeeId" className={labelClass}>
                    Employee ID
                  </label>
                  <input
                    id="employeeId"
                    type="text"
                    value={userProfile?.employeeId ?? ''}
                    readOnly
                    className={readOnlyInputClass}
                  />
                </div>

                <div>
                  <label htmlFor="phone" className={labelClass}>
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    className={inputClass}
                    placeholder="Enter phone number"
                  />
                </div>

                <div>
                  <label htmlFor="gender" className={labelClass}>
                    Gender
                  </label>
                  <select
                    id="gender"
                    value={gender}
                    onChange={(event) => setGender(event.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">
                      Prefer not to say
                    </option>
                  </select>
                </div>

                <div>
                  <label htmlFor="birthdate" className={labelClass}>
                    Birthdate
                  </label>
                  <input
                    id="birthdate"
                    type="date"
                    value={birthdate}
                    onChange={(event) => setBirthdate(event.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="position" className={labelClass}>
                    Position
                  </label>
                  <input
                    id="position"
                    type="text"
                    value={position}
                    onChange={(event) => setPosition(event.target.value)}
                    className={inputClass}
                    placeholder="Enter position"
                  />
                </div>

                <div>
                  <label htmlFor="department" className={labelClass}>
                    Department
                  </label>
                  <input
                    id="department"
                    type="text"
                    value={userProfile?.department ?? ''}
                    readOnly
                    className={readOnlyInputClass}
                  />
                </div>

                <div>
                  <label htmlFor="officeLocation" className={labelClass}>
                    Office Location
                  </label>
                  <input
                    id="officeLocation"
                    type="text"
                    value={officeLocation}
                    onChange={(event) => setOfficeLocation(event.target.value)}
                    className={inputClass}
                    placeholder="Enter office location"
                  />
                </div>
              </div>

              <div
                className={`mt-8 flex flex-col gap-4 border-t pt-5 sm:flex-row sm:items-center sm:justify-between ${
                  isDark ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <div aria-live="polite" className="min-w-0 flex-1">
                  {saveMessage && (
                    <p
                      className={`flex items-start gap-2 text-sm ${
                        messageType === 'success'
                          ? 'text-emerald-500'
                          : 'text-red-500'
                      }`}
                    >
                      {messageType === 'success' ? (
                        <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                      ) : (
                        <X size={17} className="mt-0.5 shrink-0" />
                      )}
                      <span>{saveMessage}</span>
                    </p>
                  )}

                  {isUploadingPhoto && (
                    <p className={`mt-2 text-xs ${mutedText}`}>
                      Uploading profile picture...
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </StaffLayout>
  )
}
