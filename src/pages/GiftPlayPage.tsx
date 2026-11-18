import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import PhaserGame from '@/components/PhaserGame'
import type { GameConfig } from '@/game/config'

export default function GiftPlayPage() {
  const { publicSlug } = useParams<{ publicSlug: string }>()
  const [config, setConfig] = useState<GameConfig | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!publicSlug) return
    fetch(`/api/gifts/${publicSlug}`)
      .then(async res => {
        if (!res.ok) throw new Error('Este regalo no está disponible.')
        return res.json() as Promise<{ config: GameConfig }>
      })
      .then(data => setConfig(data.config))
      .catch(err => setError(err instanceof Error ? err.message : 'Error'))
      .finally(() => setLoading(false))
  }, [publicSlug])

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-slate-400">Cargando tu regalo...</div>
  if (error || !config) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">{error || 'Regalo no encontrado'}</h1>
        <p className="text-purple-300 mb-6">Este enlace no es válido o el regalo ya no está activo.</p>
        <Link to="/" className="text-purple-400 hover:underline">Visitar MCXI Play</Link>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-10">
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-10 items-start">
        <div className="w-full lg:w-auto lg:shrink-0 lg:h-[calc(100vh-10rem)] lg:aspect-[2/3]">
          <PhaserGame config={config} className="w-full h-full max-w-[400px] mx-auto lg:mx-0" />
        </div>

        <div className="flex-1 min-w-0 lg:py-4">
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
            🎁 ¡Un regalo para ti, {config.recipientName}!
          </h1>
          <p className="text-purple-300 mb-6 text-sm">
            Alguien especial creó este juego personalizado solo para ti. ¡Diviértete!
          </p>

          <div className="bg-slate-800/60 border border-purple-900/30 rounded-xl p-5 mb-6">
            <h2 className="text-white font-semibold mb-4">¿Cómo jugar?</h2>
            <div className="space-y-3 text-sm">
              <p className="text-purple-200">🎮 Usa las flechas del teclado o toca y arrastra en móvil.</p>
              <p className="text-purple-200">💜 Recoge los 10 corazones para ver tu mensaje especial.</p>
              <p className="text-purple-200">⭐ Esquiva las estrellas y cuadrados en movimiento.</p>
              <p className="text-purple-200">⏸ Presiona P o toca ⏸ para pausar.</p>
            </div>
          </div>

          <p className="text-purple-500 text-xs">
            Creado con MCXI Play — videojuegos personalizados como regalo.
          </p>
        </div>
      </div>
    </div>
  )
}
