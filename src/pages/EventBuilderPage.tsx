import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { BUNDLE_DISCOUNTS, DURATION_PLANS, OCCASIONS, bundlePriceMxn, type DurationKey, type OccasionKey } from '@/lib/constants'
import { useTemplates } from '@/lib/useTemplates'

type Guest = { name: string; gameSlug: string; icon: string }
const MARKS = ['A', 'B', 'C', 'D', 'E', 'F']

export default function EventBuilderPage() {
  const { templates, loading } = useTemplates()
  const navigate = useNavigate()
  const [occasion, setOccasion] = useState<OccasionKey>('birthday')
  const [duration, setDuration] = useState<DurationKey>('standard')
  const [eventTitle, setEventTitle] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [eventTime, setEventTime] = useState('')
  const [eventLocation, setEventLocation] = useState('')
  const [eventMapUrl, setEventMapUrl] = useState('')
  const [message, setMessage] = useState('')
  const [buyerName, setBuyerName] = useState('')
  const [buyerEmail, setBuyerEmail] = useState('')
  const [guests, setGuests] = useState<Guest[]>([
    { name: '', gameSlug: '', icon: MARKS[0]! },
    { name: '', gameSlug: '', icon: MARKS[1]! },
  ])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const firstGame = templates[0]?.slug ?? ''
  const currentGuests = useMemo(() => guests.map((guest) => ({ ...guest, gameSlug: guest.gameSlug || firstGame })), [guests, firstGame])
  const basePrice = currentGuests.reduce((sum, guest) => sum + (templates.find((game) => game.slug === guest.gameSlug)?.priceMxn ?? 3000), 0)
  const total = bundlePriceMxn(basePrice, duration, guests.length)
  const occasionInfo = OCCASIONS.find((item) => item.key === occasion)!
  const bundleDiscount = [...BUNDLE_DISCOUNTS].reverse().find((item) => guests.length >= item.min)?.discount ?? 0

  function updateGuest(index: number, patch: Partial<Guest>) {
    setGuests((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item))
  }

  async function submit() {
    if (!buyerName.trim() || !buyerEmail.includes('@') || !eventTitle.trim() || !message.trim() || guests.some((guest) => !guest.name.trim())) {
      setError('Completa tu nombre, email, título, mensaje y el nombre de cada invitado.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const order = await api.createEventOrder({
        buyerName, buyerEmail, occasion, duration, eventTitle, eventDate, eventTime,
        eventLocation, eventMapUrl, sharedMessage: message, guests: currentGuests,
      })
      navigate(`/order/${order.orderNumber}`)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'No pudimos guardar tu experiencia.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:py-20">
      <div className="mb-10 max-w-3xl">
        <Link to="/" className="text-sm text-purple-300 hover:text-white">← Volver al catálogo</Link>
        <p className="mt-8 text-sm font-semibold uppercase tracking-[.2em] text-fuchsia-300">Constructor de experiencias</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-white md:text-6xl">Una idea, muchas invitaciones.</h1>
        <p className="mt-5 text-lg leading-relaxed text-purple-100/70">Crea un mismo momento para todo tu grupo. El mensaje se comparte; los nombres, juegos y marcas visuales pueden cambiar.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.15fr_.85fr]">
        <div className="space-y-6">
          <Section title="1. ¿Qué estás organizando?">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {OCCASIONS.map((item) => <button key={item.key} type="button" onClick={() => setOccasion(item.key)} aria-pressed={occasion === item.key} className={`rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-fuchsia-300 ${occasion === item.key ? 'border-fuchsia-300/70 bg-fuchsia-400/15 text-white' : 'border-purple-800/50 bg-slate-950/30 text-purple-200 hover:border-purple-400/50'}`}><span className="block h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} /><span className="mt-4 block text-sm font-bold">{item.label}</span><span className="mt-1 block text-xs leading-snug text-purple-200/60">{item.description}</span></button>)}
            </div>
          </Section>

          <Section title="2. ¿Cuánto quieres que dure?">
            <div className="grid gap-3 sm:grid-cols-3">
              {DURATION_PLANS.map((plan) => <button key={plan.key} type="button" onClick={() => setDuration(plan.key)} aria-pressed={duration === plan.key} className={`rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-fuchsia-300 ${duration === plan.key ? 'border-cyan-300/70 bg-cyan-300/10' : 'border-purple-800/50 bg-slate-950/30 hover:border-purple-400/50'}`}><span className="text-lg font-black text-white">{plan.label}</span><span className="mt-1 block text-sm font-semibold text-cyan-200">{plan.seconds < 120 ? `${plan.seconds} segundos` : `${plan.seconds / 60} minutos`}</span><span className="mt-2 block text-xs leading-snug text-purple-200/60">{plan.description}</span></button>)}
            </div>
          </Section>

          <Section title="3. Diseña la invitación final">
            <Field label="Título del evento" value={eventTitle} onChange={setEventTitle} placeholder="Ej. Baby shower de Sofía" maxLength={100} />
            <label className="mt-4 block text-sm font-semibold text-purple-100" htmlFor="event-message">Mensaje que descubrirán al final</label>
            <textarea id="event-message" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={240} rows={4} placeholder="Ej. Nos vemos el sábado para celebrar juntos..." className="mt-2 w-full resize-none rounded-xl border border-purple-800/50 bg-slate-950/50 px-4 py-3 text-white placeholder-purple-500/60 focus:border-fuchsia-300/60 focus:outline-none focus:ring-2 focus:ring-fuchsia-300/20" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2"><input type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} aria-label="Fecha del evento" className="rounded-xl border border-purple-800/50 bg-slate-950/50 px-4 py-3 text-sm text-white focus:border-fuchsia-300/60 focus:outline-none" /><input type="time" value={eventTime} onChange={(event) => setEventTime(event.target.value)} aria-label="Hora del evento" className="rounded-xl border border-purple-800/50 bg-slate-950/50 px-4 py-3 text-sm text-white focus:border-fuchsia-300/60 focus:outline-none" /></div>
            <input value={eventLocation} onChange={(event) => setEventLocation(event.target.value)} placeholder="Lugar o dirección (opcional)" className="mt-3 w-full rounded-xl border border-purple-800/50 bg-slate-950/50 px-4 py-3 text-white placeholder-purple-500/60 focus:border-fuchsia-300/60 focus:outline-none" />
            <input value={eventMapUrl} onChange={(event) => setEventMapUrl(event.target.value)} type="url" placeholder="Enlace de Google Maps (opcional)" className="mt-3 w-full rounded-xl border border-purple-800/50 bg-slate-950/50 px-4 py-3 text-sm text-white placeholder-purple-500/60 focus:border-fuchsia-300/60 focus:outline-none" />
            <div className="mt-5 rounded-xl border border-cyan-300/15 bg-cyan-300/5 p-4"><p className="text-sm font-semibold text-cyan-100">Personalización visual segura</p><p className="mt-1 text-xs leading-relaxed text-purple-100/65">Por ahora usamos marcas e ilustraciones propias de MCXI. No almacenamos fotos de personas ni música subida por usuarios; así protegemos tu evento de problemas de derechos y privacidad.</p></div>
          </Section>

          <Section title="4. Agrega a tus invitados">
            <p className="mb-4 text-sm text-purple-200/65">Puedes repetir el mismo juego o mezclar experiencias. Cada invitado tendrá su nombre y marca visual.</p>
            <div className="space-y-3">{guests.map((guest, index) => <div key={index} className="grid gap-3 rounded-xl border border-purple-800/40 bg-slate-950/35 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-center"><input value={guest.name} onChange={(event) => updateGuest(index, { name: event.target.value })} placeholder={`Nombre del invitado ${index + 1}`} className="rounded-lg border border-purple-800/50 bg-slate-900 px-3 py-2.5 text-sm text-white placeholder-purple-500/60 focus:border-fuchsia-300/60 focus:outline-none" /><select value={guest.gameSlug || firstGame} onChange={(event) => updateGuest(index, { gameSlug: event.target.value })} disabled={loading} className="rounded-lg border border-purple-800/50 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-fuchsia-300/60 focus:outline-none"><option value="">Selecciona minijuego</option>{templates.map((game) => <option key={game.slug} value={game.slug}>{game.name}</option>)}</select><div className="flex gap-1">{MARKS.map((mark) => <button key={mark} type="button" onClick={() => updateGuest(index, { icon: mark })} aria-label={`Elegir marca ${mark}`} aria-pressed={guest.icon === mark} className={`h-10 w-10 rounded-lg border text-sm font-bold ${guest.icon === mark ? 'border-fuchsia-300 bg-fuchsia-400/20 text-white' : 'border-purple-800/50 text-purple-300'}`}>{mark}</button>)}</div></div>)}</div>
            <button type="button" onClick={() => setGuests((items) => [...items, { name: '', gameSlug: firstGame, icon: MARKS[items.length % MARKS.length]! }])} className="mt-4 rounded-lg border border-dashed border-purple-500/40 px-4 py-2.5 text-sm font-semibold text-purple-200 hover:border-fuchsia-300/60 hover:text-white">+ Agregar otra persona</button>
          </Section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:h-fit"><div className="rounded-2xl border border-purple-400/20 bg-slate-950/70 p-6 shadow-2xl shadow-purple-950/30"><p className="text-sm font-semibold uppercase tracking-widest text-fuchsia-300">Tu experiencia</p><h2 className="mt-2 text-2xl font-black text-white">{occasionInfo.label}</h2><p className="mt-1 text-sm text-purple-200/65">{guests.length} {guests.length === 1 ? 'invitado' : 'invitados'} · {DURATION_PLANS.find((item) => item.key === duration)?.label}</p><div className="my-6 space-y-3 border-y border-purple-800/40 py-5 text-sm"><Summary label="Mensaje compartido" value={message || 'Pendiente de escribir'} /><Summary label="Minijuegos" value={`${new Set(currentGuests.map((guest) => guest.gameSlug)).size} tipo(s)`} /><Summary label="Personalización" value="Nombre + marca visual" /></div><div className="flex items-end justify-between"><span className="text-purple-200/70">Total calculado</span><span className="text-3xl font-black text-white">${(total / 100).toLocaleString('es-MX')} <small className="text-sm font-semibold text-purple-300">MXN</small></span></div>{bundleDiscount > 0 && <p className="mt-2 text-xs text-emerald-300">Descuento por grupo aplicado: {bundleDiscount * 100}%</p>}<div className="mt-6 space-y-3"><input value={buyerName} onChange={(event) => setBuyerName(event.target.value)} placeholder="Tu nombre" className="w-full rounded-xl border border-purple-800/50 bg-slate-900 px-4 py-3 text-sm text-white placeholder-purple-500/60 focus:border-fuchsia-300/60 focus:outline-none" /><input value={buyerEmail} onChange={(event) => setBuyerEmail(event.target.value)} type="email" placeholder="Tu email" className="w-full rounded-xl border border-purple-800/50 bg-slate-900 px-4 py-3 text-sm text-white placeholder-purple-500/60 focus:border-fuchsia-300/60 focus:outline-none" />{error && <p role="alert" className="rounded-lg bg-red-950/40 p-3 text-sm text-red-200">{error}</p>}<button type="button" onClick={submit} disabled={submitting} className="w-full rounded-xl bg-fuchsia-500 px-4 py-3.5 font-bold text-white transition hover:bg-fuchsia-400 disabled:cursor-wait disabled:opacity-60">{submitting ? 'Guardando experiencia...' : 'Continuar con mi experiencia'}</button></div><p className="mt-4 text-center text-xs leading-relaxed text-purple-400/70">El precio se calcula con la duración, los juegos y el número de invitados.</p></div></aside>
      </div>
    </div>
  )
}

function Field({ label, value, onChange, placeholder, maxLength }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; maxLength: number }) { return <label className="block text-sm font-semibold text-purple-100">{label}<span className="ml-2 text-xs font-normal text-purple-400/70">{value.length}/{maxLength}</span><input value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} placeholder={placeholder} className="mt-2 w-full rounded-xl border border-purple-800/50 bg-slate-950/50 px-4 py-3 font-normal text-white placeholder-purple-500/60 focus:border-fuchsia-300/60 focus:outline-none" /></label> }
function Section({ title, children }: { title: string; children: React.ReactNode }) { return <section className="rounded-2xl border border-purple-900/40 bg-purple-950/15 p-5 md:p-6"><h2 className="mb-5 text-lg font-bold text-white">{title}</h2>{children}</section> }
function Summary({ label, value }: { label: string; value: string }) { return <div className="flex items-start justify-between gap-4"><span className="text-purple-300/70">{label}</span><span className="max-w-[13rem] text-right font-semibold text-white">{value}</span></div> }
