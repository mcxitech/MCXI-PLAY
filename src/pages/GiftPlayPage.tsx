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
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center gap-3 text-purple-300">
          <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <span>{t('gift.loading')}</span>
        </div>
      </div>
    )
  }

  if (error || !config) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center animate-fade-in">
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
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-10">
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-10 items-start">
        <div className="w-full lg:w-auto lg:shrink-0 lg:h-[calc(100vh-10rem)] lg:aspect-[2/3] animate-scale-in">
          <GameWithHelp config={config} gameType={gameType} instructions={instructions} className="w-full h-full max-w-[400px] mx-auto lg:mx-0" />
        </div>

        <div className="flex-1 min-w-0 lg:py-4 animate-slide-up delay-200">
          <div className="mb-6">
            <p className="text-purple-400 text-sm font-medium tracking-wide mb-1">{t('gift.specialGift')}</p>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              {t('gift.forYou', { name: config.recipientName })}
            </h1>
            <p className="text-purple-300/80 mt-2 text-sm">
              {t('gift.someoneSpecial')}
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

          <p className="text-purple-500/60 text-xs">
            {t('gift.madeWith')}
          </p>
        </div>
      </div>
    </div>
  )
}
