import { motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import logo from '../../assets/logos/logo.png'
import Button from './Button'

const navItems = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'OCR Workflow', href: '#workflow' },
  { label: 'Technology', href: '#technology' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Contact', href: '#contact' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45 }}
      className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/90 shadow-sm backdrop-blur-xl' : 'bg-transparent'}`}
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <a href="#home" className="flex items-center gap-3 text-slate-900">
          <img src={logo} alt="T.I.Pro-File logo" className="h-10 w-10 rounded-2xl object-contain shadow-sm" />
          <div>
            <p className="text-base font-semibold">T.I.Pro-File</p>
            <p className="text-xs text-slate-500">Institutional Document Intelligence</p>
          </div>
        </a>

        <div className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="relative text-sm font-medium text-slate-700 transition-colors duration-300 hover:text-slate-950"
            >
              <span className="after:absolute after:bottom-[-4px] after:left-0 after:h-[2px] after:w-full after:origin-left after:scale-x-0 after:bg-yellow-400 after:transition-transform after:duration-300 hover:after:scale-x-100">
                {item.label}
              </span>
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <Button variant="ghost" className="px-4 py-2" onClick={() => navigate('/login')}>Login</Button>
          <Button variant="primary" onClick={() => navigate('/login')}>Get Started</Button>
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          className="rounded-full border border-slate-200 bg-white/80 p-2 text-slate-700 lg:hidden"
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white/95 px-4 py-4 shadow-sm backdrop-blur lg:hidden">
          <div className="flex flex-col gap-3">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-2xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <div className="flex items-center gap-2 pt-2">
              <Button variant="ghost" className="flex-1 justify-center" onClick={() => navigate('/login')}>Login</Button>
              <Button variant="primary" className="flex-1 justify-center" onClick={() => navigate('/login')}>Get Started</Button>
            </div>
          </div>
        </div>
      )}
    </motion.header>
  )
}
