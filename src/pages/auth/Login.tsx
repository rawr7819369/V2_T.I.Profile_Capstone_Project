import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import LoginForm from '../../components/auth/LoginForm'
import LoginIllustration from '../../components/auth/LoginIllustration'
import logo from '../../assets/logos/logo.png'
import { useAuth } from '../../hooks/useAuth'

export default function Login() {
  const navigate = useNavigate()
  const {
    userProfile,
    loading,
    signOut,
  } = useAuth()

  const [status, setStatus] = useState<
    'idle' | 'success'
  >('idle')

  const [showSwitchAccount, setShowSwitchAccount] =
    useState(false)

  useEffect(() => {
    if (!loading && userProfile) {
      setShowSwitchAccount(true)
    } else if (!loading && !userProfile) {
      setShowSwitchAccount(false)
    }
  }, [loading, userProfile])

  const redirectByRole = (role: string) => {
    if (role === 'super-admin') {
      navigate('/super-admin', {
        replace: true,
      })
      return
    }

    if (role === 'admin') {
      navigate('/admin', {
        replace: true,
      })
      return
    }

    if (role === 'staff') {
      navigate('/staff', {
        replace: true,
      })
      return
    }

    navigate('/login', {
      replace: true,
    })
  }

  const handleSuccess = (result: {
    profile: any
  }) => {
    setStatus('success')

    window.setTimeout(() => {
      redirectByRole(result.profile.role)
    }, 800)
  }

  const handleSignOut = async () => {
    await signOut()
    setShowSwitchAccount(false)
    setStatus('idle')
  }

  const handleContinueAs = () => {
    if (userProfile) {
      redirectByRole(userProfile.role)
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.24),_transparent_30%),linear-gradient(135deg,_#ffffff_0%,_#fffef7_100%)] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl flex-col overflow-hidden rounded-[36px] border border-slate-200 bg-white/70 shadow-[0_30px_80px_rgba(15,23,42,0.08)] backdrop-blur-xl lg:flex-row">

        {/* LEFT SIDE */}
        <motion.section
          initial={{
            opacity: 0,
            x: -20,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          transition={{
            duration: 0.55,
          }}
          className="relative flex flex-1 flex-col justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-10 text-white sm:px-8 lg:px-10 lg:py-12"
        >
          <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:24px_24px]" />

          <div className="absolute -left-10 top-10 h-32 w-32 rounded-full bg-yellow-400/20 blur-3xl" />

          <div className="absolute bottom-12 right-0 h-40 w-40 rounded-full bg-white/10 blur-3xl" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <img
                src={logo}
                alt="T.I.Pro-File logo"
                className="h-12 w-12 rounded-2xl bg-white/90 object-contain p-1"
              />

              <div>
                <p className="text-xl font-semibold">
                  T.I.Pro-File
                </p>

                <p className="text-sm text-slate-300">
                  Institutional document intelligence
                </p>
              </div>
            </div>

            <h2 className="mt-8 max-w-xl text-3xl font-semibold leading-tight sm:text-4xl">
              Securely manage institutional documents with OCR-powered processing and AI-assisted approvals.
            </h2>

            <p className="mt-4 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              Designed for TIP Quezon City, the platform streamlines document handling, approval routing, memorandum drafting, and audit-friendly records management.
            </p>

            <div className="mt-8">
              <LoginIllustration />
            </div>
          </div>
        </motion.section>

        {/* RIGHT SIDE */}
        <motion.section
          initial={{
            opacity: 0,
            x: 20,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          transition={{
            duration: 0.55,
          }}
          className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-8"
        >
          <div className="w-full max-w-[520px]">

            {showSwitchAccount && userProfile ? (
              <motion.div
                initial={{
                  opacity: 0,
                  y: 10,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                className="space-y-4"
              >
                <div className="rounded-[32px] border border-slate-200 bg-white/90 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl">

                  <div className="text-center">
                    <h3 className="text-2xl font-semibold text-slate-900">
                      Already logged in
                    </h3>

                    <p className="mt-2 text-slate-600">
                      You are currently signed in as{' '}
                      <span className="font-semibold text-slate-900">
                        {userProfile.fullName}
                      </span>
                    </p>

                    <p className="text-sm text-slate-500">
                      Role: {userProfile.role}
                    </p>
                  </div>

                  <div className="mt-6 space-y-3">

                    <button
                      type="button"
                      onClick={handleContinueAs}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-yellow-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-yellow-300"
                    >
                      Continue as{' '}
                      {userProfile.fullName}
                    </button>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <LogOut className="h-4 w-4" />

                      Sign out and switch account
                    </button>

                  </div>
                </div>
              </motion.div>
            ) : (
              <>
                <LoginForm
                  onSuccess={handleSuccess}
                />

                {status === 'success' && (
                  <motion.div
                    initial={{
                      opacity: 0,
                      y: 8,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    className="mt-4 flex items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
                  >
                    Authentication successful. Preparing your workspace...
                  </motion.div>
                )}
              </>
            )}

          </div>
        </motion.section>

      </div>
    </div>
  )
}