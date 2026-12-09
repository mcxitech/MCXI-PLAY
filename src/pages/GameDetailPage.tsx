import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PhaserGame from '@/components/PhaserGame'
import { DEFAULT_CONFIG } from '@/game/config'
import { DURATION_PLANS, formatPriceMXN } from '@/lib/constants'
import { useTemplates } from '@/lib/useTemplates'
import { GAME_KEY_MAP } from '@/lib/game-keys'

export default function GameDetailPage() {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const { templates, loading, error } = useTemplates()
  const game = templates.find((g) => g.slug === slug)

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-purple-300">Cargando juego...</div>
  if (error) return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-red-300">No pudimos cargar este juego. Intenta recargar la página.</div>

  if (!game) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center animate-fade-in">
        <h1 className="text-3xl font-bold text-white mb-4">{t('game.notFound')}</h1>
        <p className="text-purple-300 mb-6">{t('game.notFoundDesc')}</p>
        <Link to="/" className="text-purple-400 hover:text-purple-300 underline">
          {t('common.backToHome')}
        </Link>
      </div>
    )
  }

  const gk = GAME_KEY_MAP[game.gameType] ?? 'catchHearts'

  const features = [
    game.mobileOnly
      ? { icon: '📱', title: t('game.mobileExclusiveTitle'), description: t('game.mobileExclusiveDesc') }
      : { icon: '🎮', title: t('game.anyDevice'), description: t('game.anyDeviceDesc') },
    { icon: '✏️', title: t('game.customizable'), description: t('game.customizableDesc') },
    { icon: '🔗', title: t('game.shareable'), description: t('game.shareableDesc') },
  ]

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 md:py-20">
      <Link
        to="/"
        className="text-purple-400 hover:text-purple-300 text-sm mb-8 inline-flex items-center gap-1 group"
      >
        <span className="transition-transform group-hover:-translate-x-1">←</span>
        {t('game.backToCatalog')}
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start animate-slide-up">
        {/* Live gameplay preview */}
        <div className="flex flex-col items-center gap-3">
          <div className="relative mx-auto w-full max-w-[280px]">
            <div className="rounded-[2rem] border-[3px] border-purple-500/30 bg-slate-950 p-2 shadow-xl shadow-purple-900/20">
              <div className="w-8 h-1 rounded-full bg-purple-500/20 mx-auto mb-1.5" />
              <PhaserGame config={{ ...DEFAULT_CONFIG, isDemo: true }} gameType={game.gameType} className="w-full rounded-2xl" />
              <div className="w-10 h-1 rounded-full bg-purple-500/15 mx-auto mt-1.5" />
            </div>
          </div>
          <p className="text-purple-400/60 text-xs text-center">{t('game.livePreview')}</p>
        </div>

        {/* Info */}
        <div className="animate-slide-up delay-200">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {game.tags.map((tag) => (
              <span
                key={tag}
                className="text-[10px] font-medium bg-purple-500/10 text-purple-300 px-2.5 py-0.5 rounded-full border border-purple-500/10"
              >
                {t(`tags.${tag}`, tag)}
              </span>
            ))}
          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-white mb-4 tracking-tight">{t(`games.${gk}.name`)}</h1>

          {game.mobileOnly && (
            <div className="bg-pink-900/20 border border-pink-700/30 rounded-xl px-4 py-2.5 mb-4 text-sm text-pink-200 flex items-center gap-2">
              <span>📱</span>
              <span>
                {t('game.mobileExclusive', {
                  sensor: t(game.gameType === 'tilt-labyrinth' ? 'game.gyroscope' : 'game.accelerometer'),
                })}
              </span>
            </div>
          )}

          <p className="text-purple-200/80 mb-6 leading-relaxed">{t(`games.${gk}.description`)}</p>
          <div className="mb-6 flex flex-wrap items-end gap-x-5 gap-y-2"><p className="text-3xl font-bold text-purple-400">Desde {formatPriceMXN(game.priceMxn)}</p><p className="text-sm text-purple-200/65">Partidas de {Math.round((game.durationSeconds ?? 90) / 60)} min · ajusta la duración al crear</p></div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              to={`/customize/${game.slug}`}
              className="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-6 py-3 rounded-xl text-center transition-all duration-200 hover:shadow-lg hover:shadow-purple-600/25 active:scale-95"
            >
              {t('game.customize')}
            </Link>
            <Link to="/crear-evento" className="border border-cyan-300/30 text-cyan-200 hover:border-cyan-200/60 hover:bg-cyan-300/10 font-semibold px-6 py-3 rounded-xl text-center transition-all duration-200">
              Usarlo para un grupo
            </Link>
            <Link
              to={`/demo/${game.slug}`}
              className="border border-purple-600/40 text-purple-300 hover:text-white hover:border-purple-500/60 hover:bg-purple-900/20 font-semibold px-6 py-3 rounded-xl text-center transition-all duration-200"
            >
              {t('game.tryDemo')}
            </Link>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6">
        {features.map((feat, i) => (
          <div
            key={i}
            className="glass-card rounded-xl p-6 text-center animate-slide-up"
            style={{ animationDelay: `${400 + i * 100}ms` }}
          >
            <div className="text-3xl mb-3">{feat.icon}</div>
            <h3 className="text-white font-semibold mb-1.5">{feat.title}</h3>
            <p className="text-purple-300/80 text-sm leading-relaxed">{feat.description}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 rounded-2xl border border-fuchsia-300/15 bg-fuchsia-400/5 p-5 text-sm text-purple-100/75"><strong className="text-white">También puedes elegir duración.</strong> {DURATION_PLANS.map((plan) => `${plan.label} (${plan.seconds < 120 ? `${plan.seconds}s` : `${plan.seconds / 60} min`})`).join(' · ')}. Para grupos, el precio por persona baja automáticamente.</div>
    </div>
  )
}
