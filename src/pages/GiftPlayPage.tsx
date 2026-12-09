import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import GameWithHelp from '@/components/GameWithHelp'
import type { GameConfig } from '@/game/config'

export default function GiftPlayPage() {
  const { t } = useTranslation()
  const { publicSlug } = useParams<{ publicSlug: string }>()
  const [config, setConfig] = useState<GameConfig | null>(null)
  const [gameType, setGameType] = useState('catch-hearts')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!publicSlug) return
    fetch(`/api/gifts/${publicSlug}`)
      .then(async res => {
        if (!res.ok) throw new Error(t('gift.notFoundDesc'))
        return res.json() as Promise<{ config: GameConfig; gameType?: string }>
      })
      .then(data => {
        setConfig(data.config)
        if (data.gameType) setGameType(data.gameType)
      })
      .catch(err => setError(err instanceof Error ? err.message : 'Error'))
      .finally(() => setLoading(false))
  }, [publicSlug, t])

  if (loading) {
    return (
      <div className="min-h-svh bg-slate-900 text-white max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center gap-3 text-purple-300">
          <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <span>{t('gift.loading')}</span>
        </div>
      </div>
    )
  }

  if (error || !config) {
    return (
      <div className="min-h-svh bg-slate-900 text-white max-w-4xl mx-auto px-4 py-20 text-center animate-fade-in">
        <div className="text-5xl mb-4">🎁</div>
        <h1 className="text-2xl font-bold text-white mb-4">{error || t('gift.notFoundTitle')}</h1>
        <p className="text-purple-300 mb-6">{t('gift.notFoundDesc')}</p>
        <Link to="/" className="text-purple-400 hover:text-purple-300 hover:underline transition-colors">
          {t('gift.visitSite')}
        </Link>
      </div>
    )
  }

  const instructions = t(`instructions.${gameType}`, { returnObjects: true }) as string[]

  return (
    <div className="min-h-svh bg-slate-900 text-white">
      <div className="max-w-6xl mx-auto px-4 py-6 md:py-10">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-10 items-start">
        <div className="w-full lg:w-auto lg:shrink-0 lg:h-[calc(100vh-10rem)] lg:aspect-[2/3] animate-scale-in">
          <GameWithHelp config={config} gameType={gameType} instructions={instructions} className="w-full h-full max-w-[400px] mx-auto lg:mx-0" />
        </div>

        <div className="flex-1 min-w-0 lg:py-4 animate-slide-up delay-200">
          <div className="mb-6">
            <p className="text-cyan-300 text-sm font-semibold uppercase tracking-[.18em] mb-2">{config.eventTitle ? 'Invitación jugable' : t('gift.specialGift')}</p>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              {config.eventTitle ?? t('gift.forYou', { name: config.recipientName })}
            </h1>
            <p className="text-purple-300/80 mt-2 text-sm">
              {config.eventTitle ? `Hola, ${config.recipientName}. Juega para descubrir todos los detalles.` : t('gift.someoneSpecial')}
            </p>
          </div>

          <div className="glass-card rounded-xl p-5 mb-6">
            <h2 className="text-white font-semibold mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-purple-600/20 flex items-center justify-center text-xs">?</span>
              {t('demo.howToPlay')}
            </h2>
            <div className="space-y-3">
              {instructions.map((text, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="w-5 h-5 rounded-full bg-purple-600/20 border border-purple-500/20 flex items-center justify-center text-[9px] text-purple-300 font-bold shrink-0 mt-0.5">
                    {i + 1}
                  </div>
                  <p className="text-purple-200/80 text-sm leading-relaxed">{text}</p>
                </div>
              ))}
            </div>
          </div>

          {config.eventTitle && (
            <div className="mb-6 rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-cyan-400/10 via-purple-500/10 to-fuchsia-500/10 p-5 shadow-xl shadow-purple-950/20">
              <div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-cyan-200/70">Tu invitación</p><h2 className="mt-1 text-xl font-bold text-white">{config.eventTitle}</h2></div><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-purple-100">Juega · descubre · comparte</span></div>
              <div className="grid gap-3 text-sm text-purple-100/80 sm:grid-cols-2">
                {config.eventDate && <InfoLine label="Fecha" value={config.eventDate} />}
                {config.eventTime && <InfoLine label="Hora" value={config.eventTime} />}
                {config.eventLocation && <InfoLine label="Lugar" value={config.eventLocation} />}
              </div>
              {config.eventMapUrl && <a href={config.eventMapUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-lg border border-cyan-300/30 px-3 py-2 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/10">Ver ubicación</a>}
            </div>
          )}

          <p className="text-purple-500/60 text-xs">
            {t('gift.madeWith')}
          </p>
        </div>
        </div>
      </div>
    </div>
  )
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border border-white/10 bg-slate-950/25 px-3 py-2"><span className="block text-[10px] uppercase tracking-wider text-purple-300/60">{label}</span><span className="mt-1 block font-semibold text-white">{value}</span></div>
}
