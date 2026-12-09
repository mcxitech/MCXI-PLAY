import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useTranslation, Trans } from 'react-i18next'
import { formatPriceMXN } from '@/lib/constants'
import { PAYMENT_INFO, paymentConfigured, stripeEnabled } from '@/lib/payment'
import CopyButton from '@/components/CopyButton'
import { SUPPORT_EMAIL, supportMailto } from '@/lib/support'

interface OrderInfo {
  orderNumber: string
  status: string
  priceMxn: number
  gameName: string
  createdAt: string
  giftSlug?: string
}

export default function OrderConfirmationPage() {
  const { t } = useTranslation()
  const { orderNumber } = useParams<{ orderNumber: string }>()
  const [order, setOrder] = useState<OrderInfo | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')

  const STATUS_MAP: Record<string, { label: string; color: string }> = {
    pending: { label: t('order.statusPending'), color: 'text-yellow-400' },
    paid: { label: t('order.statusPaid'), color: 'text-blue-400' },
    activated: { label: t('order.statusActivated'), color: 'text-green-400' },
    cancelled: { label: t('order.statusCancelled'), color: 'text-red-400' },
  }

  useEffect(() => {
    if (!orderNumber) return
    fetch(`/api/orders/${orderNumber}`)
      .then(async res => {
        if (!res.ok) throw new Error(t('order.notFound'))
        return res.json() as Promise<OrderInfo>
      })
      .then(setOrder)
      .catch(err => setError(err instanceof Error ? err.message : 'Error'))
      .finally(() => setLoading(false))
  }, [orderNumber, t])

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center gap-3 text-purple-300">
          <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <span>{t('order.loading')}</span>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center animate-fade-in">
        <h1 className="text-2xl font-bold text-white mb-4">{error || t('order.notFound')}</h1>
        <Link to="/" className="text-purple-400 hover:text-purple-300 hover:underline transition-colors">
          {t('common.backToHome')}
        </Link>
      </div>
    )
  }

  const status = STATUS_MAP[order.status] ?? { label: order.status, color: 'text-white' }
  const startCheckout = async () => {
    if (!orderNumber) return
    setCheckoutLoading(true)
    setCheckoutError('')
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/checkout-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      const data = await response.json() as { checkoutUrl?: string; error?: string }
      if (!response.ok || !data.checkoutUrl) throw new Error(data.error || 'No se pudo iniciar el pago')
      window.location.assign(data.checkoutUrl)
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'No se pudo iniciar el pago')
      setCheckoutLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 md:py-16 animate-slide-up">
      <div className="glass-card rounded-xl p-6 md:p-8 space-y-6">
        {order.status === 'pending' && (
          <>
            <div className="text-center">
              <div className="text-4xl mb-3">📋</div>
              <h1 className="text-2xl font-bold text-white tracking-tight">{t('order.registered')}</h1>
              <p className="text-purple-300/80 mt-1">{t('order.registeredDesc')}</p>
            </div>

            <div className="bg-slate-900/50 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-purple-400/80">{t('order.orderNumber')}</span>
                <span className="flex items-center gap-2 text-white font-mono font-bold">
                  {order.orderNumber}
                  <CopyButton text={order.orderNumber} label={t('order.copy')} className="bg-purple-600/80 hover:bg-purple-600 text-white text-xs px-2 py-1 rounded transition-colors" />
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-purple-400/80">{t('order.game')}</span>
                <span className="text-white">{order.gameName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-purple-400/80">{t('order.total')}</span>
                <span className="text-white font-bold">{formatPriceMXN(order.priceMxn)}</span>
              </div>
            </div>

            <div className="bg-purple-900/15 border border-purple-800/30 rounded-xl p-5 space-y-3">
              <h2 className="text-white font-semibold">{t('order.paymentTitle')}</h2>
              {stripeEnabled && (
                <button type="button" onClick={startCheckout} disabled={checkoutLoading} className="w-full rounded-lg bg-fuchsia-500 px-4 py-3 font-bold text-white transition hover:bg-fuchsia-400 disabled:cursor-wait disabled:opacity-60">
                  {checkoutLoading ? 'Conectando con Stripe...' : 'Pagar de forma segura con Stripe'}
                </button>
              )}
              {checkoutError && <p role="alert" className="rounded-lg bg-red-950/40 p-3 text-sm text-red-200">{checkoutError}</p>}
              <p className="text-purple-200/80 text-sm">
                <Trans i18nKey={paymentConfigured ? 'order.paymentDescReady' : 'order.paymentDesc'} values={{ amount: formatPriceMXN(order.priceMxn) }}>
                  Make a transfer for <strong className="text-white">placeholder</strong> to:
                </Trans>
              </p>
              {paymentConfigured ? (
                <div className="bg-slate-900/60 rounded-lg p-3 text-sm space-y-1.5">
                  <p className="text-purple-300/80">{t('order.bank')}: <span className="text-white">{PAYMENT_INFO.bank}</span></p>
                  <p className="text-purple-300/80">{t('order.clabe')}: <span className="text-white">{PAYMENT_INFO.clabe}</span></p>
                  <p className="text-purple-300/80">{t('order.beneficiary')}: <span className="text-white">{PAYMENT_INFO.beneficiary}</span></p>
                  <p className="text-purple-300/80">{t('order.reference')}: <span className="text-white font-mono">{order.orderNumber}</span></p>
                  <p className="text-purple-300/80">{t('order.receiptContact')}: <a className="text-white underline underline-offset-2" href={PAYMENT_INFO.contact}>{PAYMENT_INFO.contact}</a></p>
                </div>
              ) : (
                <div className="rounded-lg border border-yellow-700/30 bg-yellow-900/20 p-3 text-sm text-yellow-100/85">
                  {t('order.paymentUnavailable')}
                </div>
              )}
              <p className="text-purple-400/60 text-xs leading-relaxed">
                {t('order.paymentNote')}
              </p>
              <div className="border-t border-purple-900/30 pt-3 text-sm text-purple-200/80">
                <p className="font-semibold text-white">{t('order.supportLaunch')}</p>
                <p className="mt-1">{t('order.supportDescLaunch')}</p>
                <a className="mt-2 inline-block text-fuchsia-300 underline underline-offset-2" href={supportMailto}>{SUPPORT_EMAIL}</a>
              </div>
            </div>
          </>
        )}

        {order.status === 'paid' && (
          <div className="text-center space-y-3">
            <div className="text-4xl">✅</div>
            <h1 className="text-2xl font-bold text-white tracking-tight">{t('order.paidTitle')}</h1>
            <p className="text-purple-300/80">{t('order.paidDesc')}</p>
          </div>
        )}

        {order.status === 'activated' && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-4xl">🎉</div>
              <h1 className="text-2xl font-bold text-white tracking-tight">{t('order.activatedTitle')}</h1>
              <p className="text-purple-300/80 mt-1">{t('order.activatedDesc')}</p>
            </div>

            {order.giftSlug && (
              <div className="bg-slate-900/60 rounded-xl p-4 text-center">
                <p className="text-xs text-purple-400/60 mb-1">{t('order.recipientLink')}</p>
                <p className="text-purple-300 font-mono text-sm break-all">
                  {window.location.origin}/gift/{order.giftSlug}
                </p>
              </div>
            )}

            <p className="text-purple-500/60 text-xs text-center leading-relaxed">
              {t('order.activatedNotePrivate')}
            </p>
            <p className="text-purple-300/70 text-xs text-center">{t('order.linkDurationLaunch')}</p>
          </div>
        )}

        {order.status === 'cancelled' && (
          <div className="text-center space-y-3">
            <div className="text-4xl">❌</div>
            <h1 className="text-2xl font-bold text-white tracking-tight">{t('order.cancelledTitle')}</h1>
            <p className="text-purple-300/80">{t('order.cancelledDesc')}</p>
          </div>
        )}

        <div className="flex justify-between items-center pt-2 border-t border-purple-900/20">
          <span className="text-sm text-purple-400/80">{t('order.status')}</span>
          <span className={`text-sm font-medium ${status.color}`}>{status.label}</span>
        </div>

        <div className="text-center pt-2">
          <Link to="/" className="text-purple-400 hover:text-purple-300 hover:underline text-sm transition-colors">
            {t('common.backToHome')}
          </Link>
        </div>
      </div>
    </div>
  )
}
