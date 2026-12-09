import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CopyButton from '@/components/CopyButton'
import { adminApi, type PromotionalGiftCreated, type TemplateAdmin } from '@/lib/admin-api'

const fieldClass = 'w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-500/40'

export default function AdminPromotionalGift() {
  const navigate = useNavigate()
  const [templates, setTemplates] = useState<TemplateAdmin[]>([])
  const [templateSlug, setTemplateSlug] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [senderName, setSenderName] = useState('')
  const [dedication, setDedication] = useState('')
  const [theme, setTheme] = useState<'romantic' | 'birthday' | 'friendship'>('romantic')
  const [difficulty, setDifficulty] = useState<'easy' | 'normal' | 'hard'>('easy')
  const [result, setResult] = useState<PromotionalGiftCreated | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    adminApi.templates()
      .then(items => {
        setTemplates(items)
        setTemplateSlug(items.find(item => item.active)?.slug ?? items[0]?.slug ?? '')
      })
      .catch(err => {
        if (err instanceof Error && err.message.includes('No autorizado')) navigate('/admin/login')
        else setError(err instanceof Error ? err.message : 'No se pudieron cargar las plantillas')
      })
  }, [navigate])

  const publicLink = result ? `${window.location.origin}/regalo/${result.publicSlug}` : ''
  const manageLink = result ? `${window.location.origin}/mi-regalo/${result.buyerToken}` : ''

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setResult(null)
    try {
      const created = await adminApi.createPromotionalGift({
        templateSlug, recipientName, senderName, dedication, theme,
        primaryColor: '#e879f9', secondaryColor: '#8b5cf6', difficulty,
      })
      setResult(created)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el regalo')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <p className="text-sm font-medium text-purple-300">Cortesías y marketing</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Crear regalo promocional</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
          Genera un enlace activado sin pedido comercial ni cobro. Úsalo para demos, influencers, anuncios o regalos personales.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl shadow-black/10">
        <div>
          <label htmlFor="promo-template" className="mb-2 block text-sm font-medium text-slate-200">Juego</label>
          <select id="promo-template" value={templateSlug} onChange={event => setTemplateSlug(event.target.value)} className={fieldClass} required>
            {templates.map(template => <option key={template.slug} value={template.slug}>{template.name}{template.active ? '' : ' · inactiva'}</option>)}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="promo-recipient" className="mb-2 block text-sm font-medium text-slate-200">Nombre de quien recibe</label>
            <input id="promo-recipient" value={recipientName} onChange={event => setRecipientName(event.target.value)} className={fieldClass} maxLength={30} required />
          </div>
          <div>
            <label htmlFor="promo-sender" className="mb-2 block text-sm font-medium text-slate-200">Nombre de quien envía</label>
            <input id="promo-sender" value={senderName} onChange={event => setSenderName(event.target.value)} className={fieldClass} maxLength={30} required />
          </div>
        </div>
        <div>
          <label htmlFor="promo-dedication" className="mb-2 block text-sm font-medium text-slate-200">Dedicatoria</label>
          <textarea id="promo-dedication" value={dedication} onChange={event => setDedication(event.target.value)} className={fieldClass} rows={4} maxLength={200} required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="promo-theme" className="mb-2 block text-sm font-medium text-slate-200">Tema</label>
            <select id="promo-theme" value={theme} onChange={event => setTheme(event.target.value as typeof theme)} className={fieldClass}>
              <option value="romantic">Romántico</option>
              <option value="birthday">Cumpleaños</option>
              <option value="friendship">Amistad</option>
            </select>
          </div>
          <div>
            <label htmlFor="promo-difficulty" className="mb-2 block text-sm font-medium text-slate-200">Dificultad</label>
            <select id="promo-difficulty" value={difficulty} onChange={event => setDifficulty(event.target.value as typeof difficulty)} className={fieldClass}>
              <option value="easy">Fácil</option>
              <option value="normal">Normal</option>
              <option value="hard">Difícil</option>
            </select>
          </div>
        </div>
        {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200" role="alert">{error}</p>}
        <button type="submit" disabled={saving || !templateSlug} className="w-full rounded-lg bg-purple-600 px-4 py-3 font-semibold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? 'Creando regalo…' : 'Crear regalo sin cobro'}
        </button>
      </form>

      {result && (
        <section className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5" aria-live="polite">
          <h2 className="text-lg font-semibold text-emerald-100">Regalo listo: {result.templateName}</h2>
          <p className="mt-1 text-sm text-emerald-200/80">Pedido interno {result.orderNumber}. No se generó ningún cargo.</p>
          <div className="mt-4 space-y-3">
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-emerald-200/70">Enlace para compartir</p>
              <div className="flex gap-2"><code className="min-w-0 flex-1 break-all rounded bg-slate-950/50 px-3 py-2 text-sm text-white">{publicLink}</code><CopyButton text={publicLink} label="Copiar" /></div>
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-emerald-200/70">Enlace de gestión</p>
              <div className="flex gap-2"><code className="min-w-0 flex-1 break-all rounded bg-slate-950/50 px-3 py-2 text-sm text-white">{manageLink}</code><CopyButton text={manageLink} label="Copiar" /></div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
