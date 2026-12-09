import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { SITE_NAME } from '@/lib/constants'
import { SUPPORT_EMAIL, SUPPORT_HOURS, supportMailto } from '@/lib/support'

export default function Footer() {
  const { t } = useTranslation()
  const year = new Date().getFullYear()

  return (
    <footer className="relative bg-slate-950 text-purple-300 text-sm">
      <div className="h-px bg-gradient-to-r from-transparent via-purple-500/40 to-transparent" />

      <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <img src="/images/mcxi-mark.png" alt="MCXI Play" className="h-8 w-8 object-contain" />
            <span className="font-bold text-white text-lg tracking-tight">{SITE_NAME}</span>
          </div>
          <p className="text-purple-400 text-sm leading-relaxed">
            Invitaciones que se juegan. Convierte tus eventos en experiencias interactivas únicas.
          </p>
        </div>

        <div>
          <p className="font-semibold text-white mb-3 text-xs uppercase tracking-wider">{t('footer.navigation')}</p>
          <ul className="space-y-2">
            <li><Link to="/" className="hover:text-white transition-colors">{t('nav.home')}</Link></li>
            <li><a href="/#catalog" className="hover:text-white transition-colors">{t('nav.catalog')}</a></li>
            <li><a href="/#how-it-works" className="hover:text-white transition-colors">{t('nav.howItWorks')}</a></li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-white mb-3 text-xs uppercase tracking-wider">{t('footer.legal')}</p>
          <ul className="space-y-2">
            <li><Link to="/privacy" className="hover:text-white transition-colors">{t('footer.privacy')}</Link></li>
            <li><Link to="/terms" className="hover:text-white transition-colors">{t('footer.terms')}</Link></li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-white mb-3 text-xs uppercase tracking-wider">Soporte</p>
          <a href={supportMailto} className="text-purple-200 hover:text-white underline underline-offset-2 break-all">{SUPPORT_EMAIL}</a>
          <p className="mt-2 text-xs leading-relaxed text-purple-400">{SUPPORT_HOURS}</p>
        </div>
      </div>

      <div className="border-t border-purple-900/20 text-center py-5 text-xs text-purple-500/80">
        {t('footer.copyright', { year })}
      </div>
    </footer>
  )
}
