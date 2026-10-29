import { Link, useParams } from 'react-router-dom'
import PhaserGame from '@/components/PhaserGame'
import { GAME_TEMPLATES } from '@/lib/constants'
import { DEFAULT_CONFIG } from '@/game/config'

export default function DemoPage() {
  const { slug } = useParams<{ slug: string }>()
  const game = GAME_TEMPLATES.find((g) => g.slug === slug)

  if (!game) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-bold text-white mb-4">Juego no encontrado</h1>
        <Link to="/" className="text-purple-400 hover:text-purple-300 underline">
          Volver al inicio
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 md:py-12">
      <Link to={`/juego/${game.slug}`} className="text-purple-400 hover:text-purple-300 text-sm mb-6 inline-block">
        ← Volver a {game.name}
      </Link>

      <h1 className="text-2xl md:text-3xl font-bold text-white mb-2 text-center">
        Demo: {game.name}
      </h1>
      <p className="text-purple-300 text-center mb-6 text-sm">
        Esta es una demostración con datos genéricos. ¡Personalízalo para hacerlo único!
      </p>

      <PhaserGame config={DEFAULT_CONFIG} />

      <div className="mt-6 text-center space-y-3">
        <p className="text-purple-400 text-sm">
          Teclado: flechas para moverse, P para pausar, M para silenciar.
          <br />
          Móvil: toca y arrastra para mover al personaje.
        </p>
        <Link
          to={`/personalizar/${game.slug}`}
          className="inline-block bg-purple-600 hover:bg-purple-500 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
        >
          Personalizar y comprar
        </Link>
      </div>
    </div>
  )
}
