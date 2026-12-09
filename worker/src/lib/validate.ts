export interface ValidationError {
  field: string
  message: string
}

export function validateOrderInput(body: unknown): { data: OrderInput; errors: null } | { data: null; errors: ValidationError[] } {
  if (!body || typeof body !== 'object') {
    return { data: null, errors: [{ field: 'body', message: 'Request body is required' }] }
  }

  const b = body as Record<string, unknown>
  const errors: ValidationError[] = []

  const buyerName = sanitize(b['buyerName'], 60)
  if (!buyerName) errors.push({ field: 'buyerName', message: 'Nombre del comprador requerido (máx 60 caracteres)' })

  const buyerEmail = sanitize(b['buyerEmail'], 120)
  if (!buyerEmail || !isEmail(buyerEmail)) errors.push({ field: 'buyerEmail', message: 'Email válido requerido' })

  const templateSlug = sanitize(b['templateSlug'], 60)
  if (!templateSlug) errors.push({ field: 'templateSlug', message: 'Slug de plantilla requerido' })

  const personalization = validatePersonalization(b['personalization'])
  if (!personalization) errors.push({ field: 'personalization', message: 'Personalización inválida' })

  if (errors.length > 0) return { data: null, errors }

  return {
    data: {
      buyerName: buyerName!,
      buyerEmail: buyerEmail!,
      templateSlug: templateSlug!,
      personalization: personalization!,
    },
    errors: null,
  }
}

export function validateEventOrderInput(body: unknown): { data: EventOrderInput; errors: null } | { data: null; errors: ValidationError[] } {
  if (!body || typeof body !== 'object') return { data: null, errors: [{ field: 'body', message: 'Request body is required' }] }
  const b = body as Record<string, unknown>
  const errors: ValidationError[] = []
  const buyerName = sanitize(b['buyerName'], 60)
  const buyerEmail = sanitize(b['buyerEmail'], 120)
  const occasion = sanitize(b['occasion'], 30)
  const duration = sanitize(b['duration'], 20)
  const sharedMessage = sanitize(b['sharedMessage'], 240)
  const eventTitle = sanitize(b['eventTitle'], 100)
  const eventDate = sanitize(b['eventDate'], 30) ?? ''
  const eventTime = sanitize(b['eventTime'], 20) ?? ''
  const eventLocation = sanitize(b['eventLocation'], 160) ?? ''
  const eventMapUrl = sanitize(b['eventMapUrl'], 500) ?? ''
  if (eventMapUrl && !isSafeExternalUrl(eventMapUrl)) errors.push({ field: 'eventMapUrl', message: 'El mapa debe usar HTTPS' })
  if (!buyerName) errors.push({ field: 'buyerName', message: 'Nombre del comprador requerido' })
  if (!buyerEmail || !isEmail(buyerEmail)) errors.push({ field: 'buyerEmail', message: 'Email válido requerido' })
  if (!occasion || !['baby-shower', 'birthday', 'wedding', 'outing', 'corporate', 'romantic', 'friendship'].includes(occasion)) errors.push({ field: 'occasion', message: 'Ocasión inválida' })
  if (!duration || !['quick', 'standard', 'extended'].includes(duration)) errors.push({ field: 'duration', message: 'Duración inválida' })
  if (!sharedMessage) errors.push({ field: 'sharedMessage', message: 'Mensaje requerido' })
  if (!eventTitle) errors.push({ field: 'eventTitle', message: 'Título del evento requerido' })
  const guests = validateGuests(b['guests'])
  if (!guests) errors.push({ field: 'guests', message: 'Agrega entre 1 y 100 invitados válidos' })
  if (errors.length > 0) return { data: null, errors }
  // Reserved for a future private-media flow; user uploads are intentionally disabled.
  return { data: { buyerName: buyerName!, buyerEmail: buyerEmail!, occasion: occasion!, duration: duration as EventOrderInput['duration'], sharedMessage: sharedMessage!, eventTitle: eventTitle!, eventDate, eventTime, eventLocation, eventMapUrl, coverImage: '', guests: guests! }, errors: null }
}

export interface OrderInput {
  buyerName: string
  buyerEmail: string
  templateSlug: string
  personalization: PersonalizationInput
}

export interface EventOrderInput {
  buyerName: string
  buyerEmail: string
  occasion: string
  duration: 'quick' | 'standard' | 'extended'
  sharedMessage: string
  eventTitle: string
  eventDate: string
  eventTime: string
  eventLocation: string
  eventMapUrl: string
  eventOccasion?: string
  durationKey?: 'quick' | 'standard' | 'extended'
  coverImage: string
  guests: Array<{ name: string; gameSlug: string; icon: string }>
}

export interface PersonalizationInput {
  recipientName: string
  senderName: string
  dedication: string
  theme: string
  primaryColor: string
  secondaryColor: string
  difficulty: 'easy' | 'normal' | 'hard'
  gameType?: string
  eventTitle?: string
  eventDate?: string
  eventTime?: string
  eventLocation?: string
  eventMapUrl?: string
  eventOccasion?: string
  durationKey?: 'quick' | 'standard' | 'extended'
}

export function validatePersonalization(p: unknown): PersonalizationInput | null {
  if (!p || typeof p !== 'object') return null
  const o = p as Record<string, unknown>

  const recipientName = sanitize(o['recipientName'], 30)
  const senderName = sanitize(o['senderName'], 30)
  const dedication = sanitize(o['dedication'], 200)
  const theme = sanitize(o['theme'], 20)
  const primaryColor = sanitize(o['primaryColor'], 7)
  const secondaryColor = sanitize(o['secondaryColor'], 7)
  const difficulty = sanitize(o['difficulty'], 10) ?? 'easy'
  const gameType = sanitize(o['gameType'], 60)

  if (!recipientName || !senderName || !dedication || !theme) return null
  if (!['romantic', 'birthday', 'friendship'].includes(theme)) return null
  if (!['easy', 'normal', 'hard'].includes(difficulty)) return null
  if (gameType !== null && !isSafeGameType(gameType)) return null
  if (!isHexColor(primaryColor) || !isHexColor(secondaryColor)) return null

  return { recipientName, senderName, dedication, theme, primaryColor, secondaryColor, difficulty: difficulty as 'easy' | 'normal' | 'hard', ...(gameType ? { gameType } : {}) }
}

function validateGuests(value: unknown): EventOrderInput['guests'] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 100) return null
  const guests = value.map((item) => {
    if (!item || typeof item !== 'object') return null
    const o = item as Record<string, unknown>
    const name = sanitize(o['name'], 60)
    const gameSlug = sanitize(o['gameSlug'], 80)
    const icon = sanitize(o['icon'], 4) ?? '✦'
    return name && gameSlug ? { name, gameSlug, icon } : null
  })
  return guests.every(Boolean) ? guests as EventOrderInput['guests'] : null
}

function sanitize(val: unknown, maxLen: number): string | null {
  if (typeof val !== 'string') return null
  const cleaned = val.replace(/<[^>]*>/g, '').replace(/[<>]/g, '').trim()
  if (cleaned.length === 0) return null
  return cleaned.slice(0, maxLen)
}

function isEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
}

function isHexColor(s: string | null): s is string {
  return s !== null && /^#[0-9a-fA-F]{6}$/.test(s)
}

function isSafeExternalUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function isSafeGameType(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
}
