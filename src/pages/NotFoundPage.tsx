import { useTranslation } from 'react-i18next'

export default function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="max-w-4xl mx-auto px-4 py-20 text-center">
      <h1 className="text-3xl font-bold text-white mb-4">{t('common.pageNotFound')}</h1>
      <a href="/" className="text-purple-400 hover:text-purple-300 underline">
        {t('common.backToHome')}
      </a>
    </div>
  )
}
