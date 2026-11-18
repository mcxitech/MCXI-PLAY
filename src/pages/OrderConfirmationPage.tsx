import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { formatPriceMXN } from '@/lib/constants'

interface OrderInfo {
  orderNumber: string
  status: string
  priceMxn: number
  gameName: string
  createdAt: string
  giftSlug?: string
  buyerToken?: string
}

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending: { label: 'Pendiente de pago', color: 'text-yellow-400' },
  paid: { label: 'Pago confirmado — en proceso', color: 'text-blue-400' },
  activated: { label: 'Activado — ¡listo para regalar!', color: 'text-green-400' },
  cancelled: { label: 'Cancelado', color: 'text-red-400' },
}

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>()
  const [order, setOrder] = useState<OrderInfo | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!orderNumber) return
    fetch(`/api/orders/${orderNumber}`)
      .then(async res => {
        if (!res.ok) throw new Error('Pedido no encontrado')
        return res.json() as Promise<OrderInfo>
      })
      .then(setOrder)
      .catch(err => setError(err instanceof Error ? err.message : 'Error'))
      .finally(() => setLoading(false))
  }, [orderNumber])

  if (loading) return <div className="max-w-2xl mx-auto px-4 py-20 text-center text-slate-400">Cargando...</div>
  if (error || !order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">{error || 'Pedido no encontrado'}</h1>
        <Link to="/" className="text-purple-400 hover:underline">Volver al inicio</Link>
      </div>
    )
  }

  const status = STATUS_MAP[order.status] ?? { label: order.status, color: 'text-white' }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 md:py-16">
      <div className="bg-slate-800/60 border border-purple-900/30 rounded-xl p-6 md:p-8 space-y-6">
        {order.status === 'pending' && (
          <>
            <div className="text-center">
              <div className="text-4xl mb-3">📋</div>
              <h1 className="text-2xl font-bold text-white">¡Pedido registrado!</h1>
              <p className="text-purple-300 mt-1">Tu solicitud de compra fue recibida.</p>
            </div>

            <div className="bg-slate-900/60 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-purple-400">Número de pedido</span>
                <span className="text-white font-mono font-bold">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-purple-400">Juego</span>
                <span className="text-white">{order.gameName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-purple-400">Total</span>
                <span className="text-white font-bold">{formatPriceMXN(order.priceMxn)}</span>
              </div>
            </div>

            <div className="bg-purple-900/20 border border-purple-800/50 rounded-lg p-4 space-y-3">
              <h2 className="text-white font-semibold">Instrucciones de pago</h2>
              <p className="text-purple-200 text-sm">
                Realiza una transferencia SPEI por <strong className="text-white">{formatPriceMXN(order.priceMxn)}</strong> a:
              </p>
              <div className="bg-slate-900/80 rounded p-3 text-sm space-y-1">
                <p className="text-purple-300">Banco: <span className="text-white">Por confirmar</span></p>
                <p className="text-purple-300">CLABE: <span className="text-white">Por confirmar</span></p>
                <p className="text-purple-300">Beneficiario: <span className="text-white">MCXI Technologies</span></p>
                <p className="text-purple-300">Referencia: <span className="text-white font-mono">{order.orderNumber}</span></p>
              </div>
              <p className="text-purple-400 text-xs">
                Una vez confirmado tu pago, activaremos tu regalo y recibirás el enlace para compartirlo.
                Guarda tu número de pedido para consultar el estado.
              </p>
            </div>
          </>
        )}

        {order.status === 'paid' && (
          <div className="text-center space-y-3">
            <div className="text-4xl">✅</div>
            <h1 className="text-2xl font-bold text-white">Pago confirmado</h1>
            <p className="text-purple-300">Tu pago fue recibido. Estamos preparando tu regalo personalizado.</p>
          </div>
        )}

        {order.status === 'activated' && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-4xl">🎉</div>
              <h1 className="text-2xl font-bold text-white">¡Tu regalo está listo!</h1>
              <p className="text-purple-300 mt-1">Comparte este enlace con la persona especial:</p>
            </div>

            {order.giftSlug && (
              <div className="bg-slate-900/80 rounded-lg p-4 text-center">
                <p className="text-xs text-purple-400 mb-1">Enlace del destinatario</p>
                <p className="text-purple-300 font-mono text-sm break-all">
                  {window.location.origin}/regalo/{order.giftSlug}
                </p>
              </div>
            )}

            {order.buyerToken && (
              <div className="bg-slate-900/80 rounded-lg p-4 text-center">
                <p className="text-xs text-purple-400 mb-1">Tu panel de gestión (privado)</p>
                <Link
                  to={`/mi-regalo/${order.buyerToken}`}
                  className="text-purple-400 hover:underline font-mono text-sm break-all"
                >
                  {window.location.origin}/mi-regalo/{order.buyerToken}
                </Link>
              </div>
            )}

            <p className="text-purple-500 text-xs text-center">
              Guarda ambos enlaces. El enlace del destinatario es el que compartes. El panel de gestión es solo para ti.
            </p>
          </div>
        )}

        {order.status === 'cancelled' && (
          <div className="text-center space-y-3">
            <div className="text-4xl">❌</div>
            <h1 className="text-2xl font-bold text-white">Pedido cancelado</h1>
            <p className="text-purple-300">Este pedido fue cancelado.</p>
          </div>
        )}

        <div className="flex justify-between items-center pt-2 border-t border-purple-900/30">
          <span className="text-sm text-purple-400">Estado:</span>
          <span className={`text-sm font-medium ${status.color}`}>{status.label}</span>
        </div>

        <div className="text-center pt-2">
          <Link to="/" className="text-purple-400 hover:underline text-sm">Volver al inicio</Link>
        </div>
      </div>
    </div>
  )
}
