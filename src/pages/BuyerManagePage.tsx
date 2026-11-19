import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { downloadGiftZip } from '@/lib/download-zip'
import type { GameConfig } from '@/game/config'

interface GiftInfo {
  publicSlug: string
  config: Record<string, unknown>
  playCount: number
  active: boolean
  gameName: string
  orderNumber: string
  createdAt: string
}

export default function BuyerManagePage() {
  const { buyerToken } = useParams<{ buyerToken: string }>()
  const [gift, setGift] = useState<GiftInfo | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [deactivating, setDeactivating] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const load = () => {
    if (!buyerToken) return
    setLoading(true)
    fetch(`/api/gifts/manage/${buyerToken}`)
      .then(async res => {
        if (!res.ok) throw new Error('Regalo no encontrado')
        return res.json() as Promise<GiftInfo>
      })
      .then(setGift)
      .catch(err => setError(err instanceof Error ? err.message : 'Error'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [buyerToken])

  const handleDeactivate = async () => {
    if (!buyerToken || !confirm('¿Estás seguro? El destinatario ya no podrá acceder al juego.')) return
    setDeactivating(true)
    try {
      const res = await fetch(`/api/gifts/manage/${buyerToken}/deactivate`, { method: 'PATCH' })
      if (!res.ok) {
        const data = await res.json() as { error?: string }
        throw new Error(data.error ?? 'Error')
      }
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error')
    } finally {
      setDeactivating(false)
    }
  }

  if (loading) return <div className="max-w-2xl mx-auto px-4 py-20 text-center text-slate-400">Cargando...</div>
  if (error && !gift) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">{error}</h1>
        <Link to="/" className="text-purple-400 hover:underline">Volver al inicio</Link>
      </div>
    )
  }
  if (!gift) return null

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 md:py-16">
      <div className="bg-slate-800/60 border border-purple-900/30 rounded-xl p-6 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Tu regalo: {gift.gameName}</h1>
          <p className="text-purple-300 text-sm mt-1">Pedido {gift.orderNumber}</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-900/60 rounded-lg p-3 text-center">
            <p className="text-xs text-purple-400">Veces jugado</p>
            <p className="text-2xl font-bold text-white">{gift.playCount}</p>
          </div>
          <div className="bg-slate-900/60 rounded-lg p-3 text-center">
            <p className="text-xs text-purple-400">Estado</p>
            <p className={`text-lg font-bold ${gift.active ? 'text-green-400' : 'text-red-400'}`}>
              {gift.active ? 'Activo' : 'Desactivado'}
            </p>
          </div>
        </div>

        {gift.active && (
          <div className="bg-slate-900/60 rounded-lg p-4 space-y-2">
            <p className="text-xs text-purple-400">Enlace para compartir con el destinatario:</p>
            <p className="text-purple-300 font-mono text-sm break-all">
              {window.location.origin}/regalo/{gift.publicSlug}
            </p>
          </div>
        )}

        <div className="bg-slate-900/60 rounded-lg p-4 text-sm space-y-1">
          <p className="text-purple-400">Destinatario: <span className="text-white">{gift.config['recipientName'] as string}</span></p>
          <p className="text-purple-400">De: <span className="text-white">{gift.config['senderName'] as string}</span></p>
          <p className="text-purple-400">Dedicatoria: <span className="text-white">"{gift.config['dedication'] as string}"</span></p>
          <p className="text-purple-400">Creado: <span className="text-white">{new Date(gift.createdAt).toLocaleDateString('es-MX')}</span></p>
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        {gift.active && (
          <div className="border-t border-purple-900/30 pt-4 space-y-3">
            <button
              onClick={async () => {
                setDownloading(true)
                try {
                  await downloadGiftZip(gift.config as unknown as GameConfig, gift.gameName, gift.orderNumber)
                } catch { /* ignore */ }
                finally { setDownloading(false) }
              }}
              disabled={downloading}
              className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg"
            >
              {downloading ? 'Preparando...' : 'Descargar juego (ZIP)'}
            </button>
            <p className="text-purple-500 text-xs">
              Descarga una versión independiente del juego que funciona sin conexión.
            </p>
            <button
              onClick={handleDeactivate}
              disabled={deactivating}
              className="bg-red-600/80 hover:bg-red-600 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg"
            >
              {deactivating ? 'Desactivando...' : 'Revocar acceso al destinatario'}
            </button>
            <p className="text-purple-500 text-xs">
              Esto desactivará el enlace del destinatario. Esta acción no se puede deshacer.
            </p>
          </div>
        )}

        <div className="text-center pt-2">
          <Link to="/" className="text-purple-400 hover:underline text-sm">Volver al inicio</Link>
        </div>
      </div>
    </div>
  )
}
