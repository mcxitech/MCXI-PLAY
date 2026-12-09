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
    const resetPointer = () => gameRef.current?.input.activePointer.reset()

    async function init() {
      const { createGame } = await import('@/game/createGame')
      if (destroyed || !containerRef.current) return
      gameRef.current = createGame(containerRef.current, config, gameType)
      const canvas = containerRef.current.querySelector('canvas')
      if (canvas) {
        canvas.style.imageRendering = 'pixelated'
        canvas.style.touchAction = 'none'
      }
      containerRef.current.style.touchAction = 'none'
      containerRef.current.addEventListener('pointercancel', resetPointer)
      window.addEventListener('blur', resetPointer)
      onGame?.(gameRef.current)
    }

    init()

    return () => {
      destroyed = true
      containerRef.current?.removeEventListener('pointercancel', resetPointer)
      window.removeEventListener('blur', resetPointer)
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
      style={{ touchAction: 'none' }}
    />
  )
}
