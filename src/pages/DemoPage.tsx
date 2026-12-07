import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import GameWithHelp from '@/components/GameWithHelp'
import { GAME_TEMPLATES } from '@/lib/constants'
import { GAME_KEY_MAP } from '@/lib/game-keys'
import type { Difficulty } from '@/game/config'
import { DEFAULT_CONFIG } from '@/game/config'

const DIFF_OPTIONS: { value: Difficulty; key: string }[] = [
  { value: 'easy', key: 'difficulty.easy' },
  { value: 'normal', key: 'difficulty.normal' },
  { value: 'hard', key: 'difficulty.hard' },
]

export default function DemoPage() {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const game = GAME_TEMPLATES.find((g) => g.slug === slug)
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [gameKey, setGameKey] = useState(0)

  if (!game) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center animate-fade-in">
        <h1 className="text-3xl font-bold text-white mb-4">{t('game.notFound')}</h1>
        <Link to="/" className="text-purple-400 hover:text-purple-300 underline">
          {t('common.backToHome')}
        </Link>
      </div>
    )
  }

  const gk = GAME_KEY_MAP[game.gameType] ?? 'catchHearts'
  const gameName = t(`games.${gk}.name`)
  const instructions = t(`instructions.${game.gameType}`, { returnObjects: true }) as string[]

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-10">
      <Link
        to={`/game/${game.slug}`}
        className="text-purple-400 hover:text-purple-300 text-sm mb-5 inline-flex items-center gap-1 group"
      >
        <span className="transition-transform group-hover:-translate-x-1">←</span>
        {t('demo.backTo', { name: gameName })}
      </Link>

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-10 items-start">
        <div className="w-full lg:w-auto lg:shrink-0 lg:h-[calc(100vh-10rem)] lg:aspect-[2/3] animate-scale-in">
          <GameWithHelp gameKey={gameKey} config={{ ...DEFAULT_CONFIG, difficulty, isDemo: true }} gameType={game.gameType} instructions={instructions} className="w-full h-full max-w-[400px] mx-auto lg:mx-0" />
        </div>

        <div className="flex-1 min-w-0 lg:py-4 animate-slide-up delay-200">
          <div className="mb-6">
            <p className="text-purple-400 text-sm font-medium tracking-wide mb-1">{t('demo.title')}</p>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              {gameName}
            </h1>
            <p className="text-purple-300/80 text-sm mt-2">
              {t('demo.subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-2 mb-4">
            <span className="text-purple-300 text-sm">{t('demo.difficulty')}</span>
            {DIFF_OPTIONS.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => { setDifficulty(d.value); setGameKey((k) => k + 1) }}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
                  difficulty === d.value
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                    : 'bg-slate-800/80 text-purple-300 border border-purple-900/40 hover:border-purple-600/50'
                }`}
              >
                {t(d.key)}
              </button>
            ))}
          </div>

          <div className="glass-card rounded-xl p-5 mb-6">
            <h2 className="text-white font-semibold mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-purple-600/20 flex items-center justify-center text-xs">?</span>
              {t('demo.howToPlay')}
            </h2>
            <div className="space-y-3">
              {instructions.map((text, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-purple-600/20 border border-purple-500/20 flex items-center justify-center text-[10px] text-purple-300 font-bold shrink-0 mt-0.5">
                    {i + 1}
                  </div>
                  <p className="text-purple-200/80 text-sm leading-relaxed">{text}</p>
                </div>
              ))}
            </div>
          </div>

          <Link
            to={`/customize/${game.slug}`}
            className="inline-flex items-center bg-purple-600 hover:bg-purple-500 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-purple-600/25 active:scale-95"
          >
            {t('game.customize')}
          </Link>
        </div>
      </div>
    </div>
  )
}
