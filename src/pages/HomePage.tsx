import { useTranslation } from 'react-i18next'
import GameCard from '@/components/GameCard'
import { GAME_TEMPLATES, SITE_NAME } from '@/lib/constants'

export default function HomePage() {
  const { t } = useTranslation()
  const available = GAME_TEMPLATES.filter((g) => g.available)
  const steps = [
    { icon: '🎮', title: t('howItWorks.step1Title'), description: t('howItWorks.step1Desc') },
    { icon: '✏️', title: t('howItWorks.step2Title'), description: t('howItWorks.step2Desc') },
    { icon: '🎁', title: t('howItWorks.step3Title'), description: t('howItWorks.step3Desc') },
  ]

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden py-24 md:py-36 px-4">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-b from-purple-900/30 via-transparent to-transparent" />
          <div className="absolute top-20 left-1/4 w-72 h-72 bg-purple-600/8 rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-pink-600/6 rounded-full blur-3xl" />
        </div>

        <div className="max-w-4xl mx-auto text-center relative">
          <div className="animate-slide-up">
            <p className="text-purple-400 text-sm font-medium tracking-widest uppercase mb-4">
              {SITE_NAME}
            </p>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight tracking-tight">
              {t('hero.tagline')}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 animate-gradient-shift">
                {t('hero.highlight')}
              </span>
            </h1>
          </div>

          <p className="text-lg md:text-xl text-purple-200/80 mb-10 max-w-2xl mx-auto leading-relaxed animate-slide-up delay-200">
            {t('hero.subtitle')}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up delay-300">
            <a
              href="#catalog"
              className="inline-flex items-center justify-center bg-purple-600 hover:bg-purple-500 text-white font-semibold px-8 py-3.5 rounded-xl text-lg transition-all duration-200 hover:shadow-lg hover:shadow-purple-600/25 active:scale-95"
            >
              {t('hero.viewCatalog')}
            </a>
            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center border border-purple-600/40 text-purple-300 hover:text-white hover:border-purple-500/60 hover:bg-purple-900/20 font-semibold px-8 py-3.5 rounded-xl text-lg transition-all duration-200"
            >
              {t('hero.howItWorks')}
            </a>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 md:py-28 px-4 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-slate-800/30 via-slate-800/50 to-slate-800/30" />
        <div className="max-w-5xl mx-auto relative">
          <div className="text-center mb-14">
            <p className="text-purple-400 text-sm font-medium tracking-widest uppercase mb-3">
              {t('howItWorks.subtitle')}
            </p>
            <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
              {t('howItWorks.title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step, i) => (
              <div
                key={i}
                className="text-center glass-card rounded-2xl p-8 animate-slide-up"
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <div className="text-4xl mb-4">{step.icon}</div>
                <div className="w-8 h-8 rounded-full bg-purple-600/20 border border-purple-500/20 text-purple-300 text-sm font-bold flex items-center justify-center mx-auto mb-4">
                  {i + 1}
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{step.title}</h3>
                <p className="text-purple-300/80 text-sm leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Catalog */}
      <section id="catalog" className="py-20 md:py-28 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-purple-400 text-sm font-medium tracking-widest uppercase mb-3">
              {t('catalog.subtitle')}
            </p>
            <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight mb-4">
              {t('catalog.title')}
            </h2>
            <p className="text-purple-300/80 max-w-xl mx-auto leading-relaxed">
              {t('catalog.description')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {available.map((game, i) => (
              <GameCard key={game.slug} game={game} index={i} />
            ))}
          </div>

          {available.length === 0 && (
            <p className="text-center text-purple-400">{t('catalog.empty')}</p>
          )}
        </div>
      </section>
    </>
  )
}
