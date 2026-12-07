import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { SITE_NAME } from '@/lib/constants'

const LANGS = [
  { code: 'es', label: 'ES' },
  { code: 'en', label: 'EN' },
]

export default function Header() {
  const { t, i18n } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setMenuOpen(false)
  }, [location])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-slate-900/98 backdrop-blur-lg shadow-lg shadow-purple-900/10 border-b border-purple-800/30'
          : 'bg-slate-900/80 backdrop-blur border-b border-purple-900/20'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-3">
            <span className="text-white text-sm font-black">▶</span>
          </div>
          <span className="text-white font-bold text-lg tracking-tight">{SITE_NAME}</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm">
          <NavLink href="/" label={t('nav.home')} current={location.pathname === '/'} />
          <NavLink href="/#catalog" label={t('nav.catalog')} />
          <NavLink href="/#how-it-works" label={t('nav.howItWorks')} />
          <div className="flex items-center gap-0.5 ml-3 bg-slate-800/60 rounded-lg p-0.5">
            {LANGS.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => i18n.changeLanguage(lang.code)}
                className={`px-2 py-1 rounded text-xs font-medium transition-all duration-200 ${
                  i18n.language.startsWith(lang.code)
                    ? 'bg-purple-600 text-white'
                    : 'text-purple-400 hover:text-white'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <div className="flex items-center gap-0.5 bg-slate-800/60 rounded-lg p-0.5">
            {LANGS.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => i18n.changeLanguage(lang.code)}
                className={`px-2 py-1 rounded text-xs font-medium transition-all duration-200 ${
                  i18n.language.startsWith(lang.code)
                    ? 'bg-purple-600 text-white'
                    : 'text-purple-400 hover:text-white'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="text-purple-300 hover:text-white p-2 rounded-lg hover:bg-purple-900/30 transition-colors"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ${
          menuOpen ? 'max-h-48 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <nav className="border-t border-purple-900/20 bg-slate-900/98 backdrop-blur-lg px-4 py-3 flex flex-col gap-1">
          <MobileNavLink href="/" label={t('nav.home')} onClick={() => setMenuOpen(false)} />
          <MobileNavLink href="/#catalog" label={t('nav.catalog')} onClick={() => setMenuOpen(false)} />
          <MobileNavLink href="/#how-it-works" label={t('nav.howItWorks')} onClick={() => setMenuOpen(false)} />
        </nav>
      </div>
    </header>
  )
}

function NavLink({ href, label, current }: { href: string; label: string; current?: boolean }) {
  const cls = `px-3 py-2 rounded-lg transition-colors ${
    current
      ? 'text-white bg-purple-900/30'
      : 'text-purple-300 hover:text-white hover:bg-purple-900/20'
  }`

  if (href.startsWith('/#')) {
    return <a href={href} className={cls}>{label}</a>
  }
  return <Link to={href} className={cls}>{label}</Link>
}

function MobileNavLink({ href, label, onClick }: { href: string; label: string; onClick: () => void }) {
  const cls = 'px-3 py-2.5 rounded-lg text-purple-200 hover:text-white hover:bg-purple-900/20 transition-colors text-sm'
  if (href.startsWith('/#')) {
    return <a href={href} className={cls} onClick={onClick}>{label}</a>
  }
  return <Link to={href} className={cls} onClick={onClick}>{label}</Link>
}
