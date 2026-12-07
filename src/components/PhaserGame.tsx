import { useEffect, useRef } from 'react'
import type Phaser from 'phaser'
import type { GameConfig } from '@/game/config'

interface Props {
  config?: Partial<GameConfig>
  gameType?: string
  className?: string
  aspect?: string
  onGame?: (game: Phaser.Game | null) => void
}

export default function PhaserGame({ config, gameType, className, aspect, onGame }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)

  useEffect(() => {
    let destroyed = false

    async function init() {
      const { createGame } = await import('@/game/createGame')
      if (destroyed || !containerRef.current) return
      gameRef.current = createGame(containerRef.current, config, gameType)
      onGame?.(gameRef.current)
    }

    init()

    return () => {
      destroyed = true
      if (gameRef.current) {
        gameRef.current.destroy(true)
        gameRef.current = null
        onGame?.(null)
      }
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className={`${aspect ?? 'aspect-[2/3]'} rounded-xl overflow-hidden ${className ?? ''}`}
    />
  )
}
