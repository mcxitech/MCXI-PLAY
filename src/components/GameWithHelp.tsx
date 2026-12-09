import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type Phaser from 'phaser'
import PhaserGame from './PhaserGame'
import type { GameConfig } from '@/game/config'

interface Props {
  config: Partial<GameConfig>
  gameType: string
  className?: string
  instructions: string[]
  gameKey?: number
}

export default function GameWithHelp({ config, gameType, className, instructions, gameKey }: Props) {
  const { t } = useTranslation()
  const gameRef = useRef<Phaser.Game | null>(null)
  const [showHelp, setShowHelp] = useState(false)

  const handleGame = useCallback((game: Phaser.Game | null) => {
    gameRef.current = game
  }, [])

  function openHelp() {
    if (gameRef.current) {
      gameRef.current.scene.scenes.forEach((s) => {
        if (s.scene.isActive()) s.scene.pause()
      })
    }
    setShowHelp(true)
  }

  function closeHelp() {
    setShowHelp(false)
    if (gameRef.current) {
      gameRef.current.scene.scenes.forEach((s) => {
        if (s.scene.isPaused()) s.scene.resume()
      })
    }
  }

  useEffect(() => {
    if (!showHelp) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeHelp()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [showHelp])

  return (
    <div className="relative">
      <PhaserGame
        key={gameKey}
        config={config}
        gameType={gameType}
        className={className}
        onGame={handleGame}
      />

      <button
        type="button"
        onClick={openHelp}
        aria-haspopup="dialog"
        aria-expanded={showHelp}
        className="absolute top-2 right-2 z-10 bg-slate-900/80 backdrop-blur-sm text-purple-300 hover:text-white text-xs font-medium px-3 py-1.5 rounded-lg border border-purple-500/30 hover:border-purple-400/50 transition-all duration-200 active:scale-95"
      >
        {t('demo.howToPlayBtn')}
      </button>

      {showHelp && (
        <div
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-xl"
          onClick={closeHelp}
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-help-title"
        >
          <div
            className="mx-4 max-w-xs w-full bg-slate-900/95 border border-purple-500/30 rounded-xl p-5 shadow-2xl shadow-purple-900/30 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="game-help-title" className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-purple-600/20 flex items-center justify-center text-[10px]">?</span>
              {t('demo.howToPlayBtn')}
            </h3>
            <div className="space-y-2.5">
              {instructions.map((text, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="w-5 h-5 rounded-full bg-purple-600/20 border border-purple-500/20 flex items-center justify-center text-[9px] text-purple-300 font-bold shrink-0 mt-0.5">
                    {i + 1}
                  </div>
                  <p className="text-purple-200/80 text-xs leading-relaxed">{text}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={closeHelp}
              className="mt-4 w-full bg-purple-600/80 hover:bg-purple-600 text-white text-xs font-medium py-2 rounded-lg transition-colors"
            >
              {t('demo.gotIt')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
