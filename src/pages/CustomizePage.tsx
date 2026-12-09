import { useState, useMemo } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { Trans, useTranslation } from 'react-i18next'
import PhaserGame from '@/components/PhaserGame'
import { formatPriceMXN } from '@/lib/constants'
import { useTemplates } from '@/lib/useTemplates'
import { GAME_KEY_MAP } from '@/lib/game-keys'
import { sanitizeText, LIMITS } from '@/lib/sanitize'
import type { GameConfig, Difficulty } from '@/game/config'
import { DEFAULT_CONFIG } from '@/game/config'

type Step = 'form' | 'preview' | 'summary'

const COLOR_PRESETS = [
  { key: 'colorPinkPurple', primary: '#e91e63', secondary: '#9c27b0' },
  { key: 'colorRedGold', primary: '#d32f2f', secondary: '#ff8f00' },
  { key: 'colorBlueCyan', primary: '#1976d2', secondary: '#00bcd4' },
  { key: 'colorGreenLime', primary: '#388e3c', secondary: '#cddc39' },
]

export default function CustomizePage() {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const { templates, loading, error } = useTemplates()
  const game = templates.find((g) => g.slug === slug)

  const [recipientName, setRecipientName] = useState('')
  const [senderName, setSenderName] = useState('')
  const [dedication, setDedication] = useState('')
  const [theme, setTheme] = useState<GameConfig['theme']>('romantic')
  const [primaryColor, setPrimaryColor] = useState('#e91e63')
  const [secondaryColor, setSecondaryColor] = useState('#9c27b0')
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [step, setStep] = useState<Step>('form')
  const [previewKey, setPreviewKey] = useState(0)
  const [buyerName, setBuyerName] = useState('')
  const [buyerEmail, setBuyerEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const navigate = useNavigate()

  const DIFFICULTIES: { value: Difficulty; label: string; desc: string }[] = [
    { value: 'easy', label: t('difficulty.easy'), desc: t('difficulty.easyDesc') },
    { value: 'normal', label: t('difficulty.normal'), desc: t('difficulty.normalDesc') },
    { value: 'hard', label: t('difficulty.hard'), desc: t('difficulty.hardDesc') },
  ]

  const THEMES: { value: GameConfig['theme']; label: string; icon: string }[] = [
    { value: 'romantic', label: t('customize.themeRomantic'), icon: '💕' },
    { value: 'birthday', label: t('customize.themeBirthday'), icon: '🎂' },
    { value: 'friendship', label: t('customize.themeFriendship'), icon: '🤝' },
  ]

  const STEP_LABELS = [t('customize.step1'), t('customize.step2'), t('customize.step3')]

  const gameConfig = useMemo<GameConfig>(
    () => ({
      recipientName: sanitizeText(recipientName, LIMITS.recipientName) || DEFAULT_CONFIG.recipientName,
      senderName: sanitizeText(senderName, LIMITS.senderName) || DEFAULT_CONFIG.senderName,
      dedication: sanitizeText(dedication, LIMITS.dedication) || DEFAULT_CONFIG.dedication,
      theme,
      primaryColor,
      secondaryColor,
      difficulty,
      isDemo: true,
    }),
    [recipientName, senderName, dedication, theme, primaryColor, secondaryColor, difficulty],
  )

  const isValid =
    recipientName.trim().length > 0 &&
    senderName.trim().length > 0 &&
    dedication.trim().length > 0

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-purple-300">Cargando juego...</div>
  if (error) return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-red-300">No pudimos cargar este juego. Intenta recargar la página.</div>

  if (!game) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center animate-fade-in">
        <h1 className="text-3xl font-bold text-white mb-4">{t('game.notFound')}</h1>
        <Link to="/" className="text-purple-400 hover:text-purple-300 underline">
          {t('common.backToHome')}
        </Link>
      </div>
    )
  }

  const gk = GAME_KEY_MAP[game.gameType] ?? 'catchHearts'
  const gameName = t(`games.${gk}.name`)
  const stepIndex = step === 'form' ? 0 : step === 'preview' ? 1 : 2

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 md:py-12 animate-fade-in">
      <Link
        to={`/game/${game.slug}`}
        className="text-purple-400 hover:text-purple-300 text-sm mb-6 inline-flex items-center gap-1 group"
      >
        <span className="transition-transform group-hover:-translate-x-1">←</span>
        {t('customize.backTo', { name: gameName })}
      </Link>

      <div className="mb-2">
        <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
          {t('customize.title')}
        </h1>
        <p className="text-purple-300/80 mt-1 text-sm">
          {gameName} — {formatPriceMXN(game.priceMxn)}
        </p>
      </div>

      {/* Steps indicator */}
      <div className="flex items-center gap-1 my-8">
        {STEP_LABELS.map((label, i) => (
          <div key={label} className="flex items-center gap-1 flex-1">
            {i > 0 && (
              <div className={`flex-1 h-px transition-colors duration-300 ${i <= stepIndex ? 'bg-purple-500' : 'bg-purple-900/40'}`} />
            )}
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                  i <= stepIndex
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                    : 'bg-slate-800 text-purple-500 border border-purple-800/50'
                }`}
              >
                {i < stepIndex ? '✓' : i + 1}
              </span>
              <span className={`text-sm transition-colors duration-300 ${i === stepIndex ? 'text-white font-medium' : 'text-purple-500'}`}>
                {label}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Step 1: Form */}
      {step === 'form' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-slide-up">
          <div className="space-y-5">
            <Field
              label={t('customize.recipientName')}
              value={recipientName}
              onChange={(v) => setRecipientName(sanitizeText(v, LIMITS.recipientName))}
              maxLength={LIMITS.recipientName}
              placeholder={t('customize.recipientPlaceholder')}
              required
            />
            <Field
              label={t('customize.senderName')}
              value={senderName}
              onChange={(v) => setSenderName(sanitizeText(v, LIMITS.senderName))}
              maxLength={LIMITS.senderName}
              placeholder={t('customize.senderPlaceholder')}
              required
            />
            <div>
              <label htmlFor="dedication" className="block text-sm font-medium text-purple-200 mb-1.5">
                {t('customize.dedication')} <span className="text-purple-500/60">({dedication.length}/{LIMITS.dedication})</span>
              </label>
              <textarea
                id="dedication"
                value={dedication}
                onChange={(e) => setDedication(sanitizeText(e.target.value, LIMITS.dedication))}
                maxLength={LIMITS.dedication}
                rows={3}
                placeholder={t('customize.dedicationPlaceholder')}
                className="w-full bg-slate-800/80 border border-purple-900/40 rounded-xl px-3.5 py-2.5 text-white placeholder-purple-700 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 resize-none transition-colors"
                required
              />
            </div>

            <div>
              <label id="theme-label" className="block text-sm font-medium text-purple-200 mb-2">{t('customize.theme')}</label>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="theme-label">
                {THEMES.map((th) => (
                  <button
                    key={th.value}
                    type="button"
                    aria-pressed={theme === th.value}
                    onClick={() => setTheme(th.value)}
                    className={`px-4 py-1.5 rounded-full text-sm transition-all duration-200 ${
                      theme === th.value
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                        : 'bg-slate-800/80 text-purple-300 border border-purple-900/40 hover:border-purple-600/50'
                    }`}
                  >
                    {th.icon} {th.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label id="difficulty-label" className="block text-sm font-medium text-purple-200 mb-2">{t('customize.labelDifficulty')}</label>
              <div className="space-y-2" role="radiogroup" aria-labelledby="difficulty-label">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    aria-pressed={difficulty === d.value}
                    onClick={() => setDifficulty(d.value)}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                      difficulty === d.value
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                        : 'bg-slate-800/80 text-purple-300 border border-purple-900/40 hover:border-purple-600/50'
                    }`}
                  >
                    <span className="font-medium">{d.label}</span>
                    <span className="block text-xs mt-0.5 opacity-70">{d.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label id="colors-label" className="block text-sm font-medium text-purple-200 mb-2">{t('customize.colors')}</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {COLOR_PRESETS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    aria-pressed={primaryColor === p.primary && secondaryColor === p.secondary}
                    onClick={() => {
                      setPrimaryColor(p.primary)
                      setSecondaryColor(p.secondary)
                    }}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs transition-all duration-200 ${
                      primaryColor === p.primary && secondaryColor === p.secondary
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                        : 'bg-slate-800/80 text-purple-300 border border-purple-900/40 hover:border-purple-600/50'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full ring-1 ring-white/10" style={{ background: p.primary }} />
                    <span className="w-3 h-3 rounded-full ring-1 ring-white/10" style={{ background: p.secondary }} />
                    {t(`customize.${p.key}`)}
                  </button>
                ))}
              </div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-xs text-purple-400">
                  {t('customize.colorPrimary')}
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-8 h-8 rounded border-0 cursor-pointer bg-transparent"
                  />
                </label>
                <label className="flex items-center gap-2 text-xs text-purple-400">
                  {t('customize.colorSecondary')}
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="w-8 h-8 rounded border-0 cursor-pointer bg-transparent"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Live config preview card */}
          <div className="glass-card rounded-xl p-5 h-fit">
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-purple-600/20 flex items-center justify-center text-[10px]">🎁</span>
              {t('customize.giftIncludes')}
            </h3>
            <dl className="space-y-2 text-sm">
              <ConfigRow label={t('customize.labelFor')} value={gameConfig.recipientName} />
              <ConfigRow label={t('customize.labelFrom')} value={gameConfig.senderName} />
              <ConfigRow label={t('customize.labelDedication')} value={gameConfig.dedication} />
              <ConfigRow label={t('customize.labelTheme')} value={THEMES.find((th) => th.value === theme)?.label ?? theme} />
              <ConfigRow label={t('customize.labelDifficulty')} value={DIFFICULTIES.find((d) => d.value === difficulty)?.label ?? difficulty} />
              <ConfigRow
                label={t('customize.labelColors')}
                value={
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full inline-block ring-1 ring-white/10" style={{ background: primaryColor }} />
                    <span className="w-4 h-4 rounded-full inline-block ring-1 ring-white/10" style={{ background: secondaryColor }} />
                  </span>
                }
              />
            </dl>
            <button
              type="button"
              disabled={!isValid}
              onClick={() => {
                setPreviewKey((k) => k + 1)
                setStep('preview')
              }}
              className="mt-5 w-full bg-purple-600 hover:bg-purple-500 disabled:bg-slate-700 disabled:text-purple-600 text-white font-semibold py-2.5 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-purple-600/20 active:scale-[0.98]"
            >
              {isValid ? t('customize.viewPreview') : t('customize.completeFields')}
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Preview */}
      {step === 'preview' && (
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-10 items-start animate-slide-up">
          <div className="w-full lg:w-auto lg:shrink-0 lg:h-[calc(100vh-12rem)] lg:aspect-[2/3]">
            <PhaserGame key={previewKey} config={gameConfig} gameType={game.gameType} className="w-full h-full max-w-[400px] mx-auto lg:mx-0" />
          </div>
          <div className="flex-1 min-w-0 lg:py-4 space-y-4">
            <p className="text-purple-300/80 text-sm">
              <Trans i18nKey="customize.previewDesc" values={{ name: gameConfig.recipientName }} components={{ strong: <strong className="text-white" /> }} />
            </p>
            <div className="glass-card rounded-xl p-4">
              <h3 className="text-white font-semibold mb-2 text-sm">{t('customize.yourCustomization')}</h3>
              <dl className="space-y-1.5 text-sm">
                <ConfigRow label={t('customize.labelFor')} value={gameConfig.recipientName} />
                <ConfigRow label={t('customize.labelFrom')} value={gameConfig.senderName} />
                <ConfigRow label={t('customize.labelDedication')} value={`"${gameConfig.dedication}"`} />
                <ConfigRow label={t('customize.labelTheme')} value={THEMES.find((th) => th.value === theme)?.label ?? theme} />
                <ConfigRow label={t('customize.labelDifficulty')} value={DIFFICULTIES.find((d) => d.value === difficulty)?.label ?? difficulty} />
                <ConfigRow
                  label={t('customize.labelColors')}
                  value={
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full inline-block ring-1 ring-white/10" style={{ background: primaryColor }} />
                      <span className="w-4 h-4 rounded-full inline-block ring-1 ring-white/10" style={{ background: secondaryColor }} />
                    </span>
                  }
                />
              </dl>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="border border-purple-600/40 text-purple-300 hover:text-white hover:border-purple-500/60 hover:bg-purple-900/20 font-semibold px-6 py-2.5 rounded-xl transition-all duration-200"
              >
                {t('customize.edit')}
              </button>
              <button
                type="button"
                onClick={() => setStep('summary')}
                className="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-6 py-2.5 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-purple-600/20 active:scale-[0.98]"
              >
                {t('customize.continueToSummary')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Summary + Buyer Info */}
      {step === 'summary' && (
        <div className="max-w-lg mx-auto animate-slide-up">
          <div className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-white tracking-tight">{t('customize.orderSummary')}</h2>
            <div className="border-t border-purple-900/20 pt-4 space-y-2 text-sm">
              <ConfigRow label={t('customize.labelGame')} value={gameName} />
              <ConfigRow label={t('customize.labelFor')} value={gameConfig.recipientName} />
              <ConfigRow label={t('customize.labelFrom')} value={gameConfig.senderName} />
              <ConfigRow label={t('customize.labelDedication')} value={`"${gameConfig.dedication}"`} />
              <ConfigRow label={t('customize.labelTheme')} value={THEMES.find((th) => th.value === theme)?.label ?? theme} />
              <ConfigRow label={t('customize.labelDifficulty')} value={DIFFICULTIES.find((d) => d.value === difficulty)?.label ?? difficulty} />
              <ConfigRow
                label={t('customize.labelColors')}
                value={
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full inline-block ring-1 ring-white/10" style={{ background: primaryColor }} />
                    <span className="w-4 h-4 rounded-full inline-block ring-1 ring-white/10" style={{ background: secondaryColor }} />
                  </span>
                }
              />
            </div>
            <div className="border-t border-purple-900/20 pt-4 flex justify-between items-center">
              <span className="text-purple-300">{t('customize.total')}</span>
              <span className="text-2xl font-bold text-purple-400">{formatPriceMXN(game.priceMxn)}</span>
            </div>

            <div className="border-t border-purple-900/20 pt-4 space-y-3">
              <h3 className="text-white font-semibold text-sm">{t('customize.buyerInfo')}</h3>
              <Field
                label={t('customize.buyerName')}
                value={buyerName}
                onChange={v => setBuyerName(sanitizeText(v, 60))}
                maxLength={60}
                placeholder={t('customize.buyerNamePlaceholder')}
                required
              />
              <div>
                <label htmlFor="buyer-email" className="block text-sm font-medium text-purple-200 mb-1.5">
                  {t('customize.buyerEmail')}
                </label>
                <input
                  id="buyer-email"
                  type="email"
                  value={buyerEmail}
                  onChange={e => setBuyerEmail(e.target.value)}
                  placeholder={t('customize.buyerEmailPlaceholder')}
                  required
                  className="w-full bg-slate-800/80 border border-purple-900/40 rounded-xl px-3.5 py-2.5 text-white placeholder-purple-700 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 transition-colors"
                />
              </div>
            </div>

            {submitError && (
              <div role="alert" className="bg-red-900/20 border border-red-700/30 rounded-lg px-3 py-2 text-sm text-red-300">
                {submitError}
              </div>
            )}

            <div className="rounded-xl border border-fuchsia-400/20 bg-fuchsia-400/5 p-4 text-sm text-purple-100">
              <h3 className="font-semibold text-white">{t('customize.deliverySummary')}</h3>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-purple-200/80">
                <li>{t('customize.deliveryStep1')}</li>
                <li>{t('customize.deliveryStep2')}</li>
                <li>{t('customize.deliveryStep3')}</li>
              </ol>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep('preview')}
                className="border border-purple-600/40 text-purple-300 hover:text-white hover:border-purple-500/60 hover:bg-purple-900/20 font-semibold py-2.5 rounded-xl text-center transition-all duration-200"
              >
                {t('customize.backToPreview')}
              </button>
              <button
                type="button"
                disabled={submitting || !buyerName.trim() || !buyerEmail.includes('@')}
                className="bg-purple-600 hover:bg-purple-500 disabled:bg-slate-700 disabled:text-purple-600 text-white font-semibold py-2.5 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-purple-600/20 active:scale-[0.98]"
                onClick={async () => {
                  setSubmitError('')
                  setSubmitting(true)
                  try {
                    const res = await fetch('/api/orders', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        buyerName: buyerName.trim(),
                        buyerEmail: buyerEmail.trim(),
                        templateSlug: game.slug,
                        personalization: {
                          recipientName: gameConfig.recipientName,
                          senderName: gameConfig.senderName,
                          dedication: gameConfig.dedication,
                          theme: gameConfig.theme,
                          primaryColor: gameConfig.primaryColor,
                          secondaryColor: gameConfig.secondaryColor,
                          difficulty: gameConfig.difficulty,
                        },
                      }),
                    })
                    const data = await res.json() as { orderNumber?: string; errors?: Array<{ field: string; message: string }>; error?: string }
                    if (!res.ok) {
                      if (data.errors) {
                        setSubmitError(data.errors.map((entry) => entry.message).join('. '))
                      } else {
                        setSubmitError(data.error ?? t('customize.submitError'))
                      }
                      return
                    }
                    navigate(`/order/${data.orderNumber}`)
                  } catch {
                    setSubmitError(t('customize.connectionError'))
                  } finally {
                    setSubmitting(false)
                  }
                }}
              >
                {submitting ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {t('customize.submitting')}
                  </span>
                ) : (
                  t('customize.submitOrderLaunch', { price: formatPriceMXN(game.priceMxn) })
                )}
              </button>
              <p className="text-xs text-center text-purple-500/70">{t('customize.submitNote')}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  maxLength,
  placeholder,
  required,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  maxLength: number
  placeholder: string
  required?: boolean
}) {
  return (
    <div>
      <label htmlFor={`${label}-field`} className="block text-sm font-medium text-purple-200 mb-1.5">
        {label} <span className="text-purple-500/60">({value.length}/{maxLength})</span>
      </label>
      <input
        id={`${label}-field`}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        required={required}
        className="w-full bg-slate-800/80 border border-purple-900/40 rounded-xl px-3.5 py-2.5 text-white placeholder-purple-700 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 transition-colors"
      />
    </div>
  )
}

function ConfigRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-purple-400/80 shrink-0">{label}</dt>
      <dd className="text-white text-right">{value}</dd>
    </div>
  )
}
