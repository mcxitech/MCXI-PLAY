import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatPriceMXN, type GameTemplate } from '@/lib/constants'
import { GAME_KEY_MAP } from '@/lib/game-keys'
import GamePreview from '@/components/GamePreview'

export default function GameCard({ game, index = 0 }: { game: GameTemplate; index?: number }) {
  const { t } = useTranslation()
  const [previewActive, setPreviewActive] = useState(false)
  const gk = GAME_KEY_MAP[game.gameType] ?? 'catchHearts'

  return (
    <Link
      to={`/game/${game.slug}`}
      className="group relative block animate-slide-up"
      style={{ animationDelay: `${index * 80}ms` }}
      onMouseEnter={() => setPreviewActive(true)}
      onFocus={() => setPreviewActive(true)}
      onBlur={() => setPreviewActive(false)}
      onMouseLeave={() => setPreviewActive(false)}
    >
      {/* Default card — icon + name */}
      <div className="glass-card rounded-2xl overflow-hidden transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-2xl group-hover:shadow-purple-600/20 group-hover:z-10">
        {/* Visual area */}
        <div className="relative overflow-hidden">
          {/* Default: icon centered */}
          <div className="aspect-square bg-gradient-to-br from-purple-900/40 via-indigo-900/30 to-pink-900/30 flex items-center justify-center p-6 transition-opacity duration-300 group-hover:opacity-0">
            <img
              src={game.image}
              alt=""
              className="w-3/4 h-3/4 object-contain drop-shadow-lg"
            />
          </div>

          {/* Hover: phone-frame video preview */}
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950/80 to-purple-950/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="w-[70%] relative">
              <div className="rounded-[1rem] border-2 border-purple-500/30 bg-slate-950 p-1.5 shadow-lg shadow-purple-900/30">
                <div className="w-6 h-0.5 rounded-full bg-purple-500/20 mx-auto mb-1" />
                <div className="aspect-[2/3] rounded-lg overflow-hidden">
                  {previewActive ? (
                    <GamePreview
                      gameType={game.gameType}
                      image={game.image}
                      alt={t(`games.${gk}.name`)}
                    />
                  ) : (
                    <img src={game.image} alt="" className="w-full h-full object-contain p-4" />
                  )}
                </div>
                <div className="w-4 h-0.5 rounded-full bg-purple-500/15 mx-auto mt-1" />
              </div>
            </div>
          </div>

          {game.mobileOnly && (
            <span className="absolute top-2 right-2 bg-gradient-to-r from-pink-600 to-rose-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-lg shadow-pink-900/30 z-20">
              {t('catalog.mobileOnly')}
            </span>
          )}
        </div>

        {/* Info */}
        <div className="px-4 py-4">
          <h3 className="text-sm font-semibold text-white mb-1.5 truncate">
            {t(`games.${gk}.name`)}
          </h3>
          <div className="mb-3 flex items-center justify-between gap-2 text-xs"><span className="font-semibold text-pink-300">Desde {formatPriceMXN(game.priceMxn)}</span><span className="text-purple-300/70">{Math.round((game.durationSeconds ?? 90) / 60)} min</span></div>
          <div className="flex flex-wrap gap-1 mb-1.5">
            {game.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="text-[9px] font-medium bg-purple-500/10 text-purple-300 px-1.5 py-0.5 rounded-full border border-purple-500/10"
              >
                {t(`tags.${tag}`, tag)}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-purple-300/70 leading-relaxed line-clamp-2">
            {t(`games.${gk}.short`)}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-purple-500/10 pt-3 text-[11px] font-semibold"><span className="text-cyan-200/80">{game.feature ?? 'Personalizable'}</span><span className="text-purple-300 group-hover:text-white">Ver experiencia →</span></div>
        </div>
      </div>
    </Link>
  )
}
