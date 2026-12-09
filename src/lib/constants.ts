export const SITE_NAME = 'MCXI Play'
export const SITE_TAGLINE = 'Dedicatorias que se viven'
export const CURRENCY = 'MXN'

export type OccasionKey = 'baby-shower' | 'birthday' | 'wedding' | 'outing' | 'corporate' | 'romantic' | 'friendship'
export type DurationKey = 'quick' | 'standard' | 'extended'

export interface OccasionOption {
  key: OccasionKey
  label: string
  description: string
  color: string
}

export const OCCASIONS: OccasionOption[] = [
  { key: 'baby-shower', label: 'Baby shower', description: 'Revela el nombre, fecha o sorpresa', color: '#f9a8d4' },
  { key: 'birthday', label: 'Cumpleaños', description: 'Haz que la felicitación empiece jugando', color: '#fbbf24' },
  { key: 'wedding', label: 'Boda y celebración', description: 'Una invitación que nadie olvida', color: '#c4b5fd' },
  { key: 'outing', label: 'Salida y reunión', description: 'Convoca al plan con un reto', color: '#67e8f9' },
  { key: 'corporate', label: 'Equipo y eventos', description: 'Rompe el hielo antes del evento', color: '#86efac' },
  { key: 'romantic', label: 'Amor', description: 'Un detalle íntimo y jugable', color: '#fda4af' },
  { key: 'friendship', label: 'Amistad', description: 'Una sorpresa para tu gente', color: '#93c5fd' },
]

export const DURATION_PLANS = [
  { key: 'quick' as DurationKey, label: 'Flash', seconds: 60, multiplier: 1, description: 'Una chispa rápida antes del mensaje' },
  { key: 'standard' as DurationKey, label: 'Momento', seconds: 180, multiplier: 1.35, description: 'El equilibrio perfecto entre juego y sorpresa' },
  { key: 'extended' as DurationKey, label: 'Experiencia', seconds: 300, multiplier: 1.8, description: 'Más rondas, más distracción, más emoción' },
]

export const BUNDLE_DISCOUNTS = [
  { min: 1, discount: 0 },
  { min: 5, discount: 0.1 },
  { min: 10, discount: 0.18 },
  { min: 25, discount: 0.25 },
]

export interface GameTemplate {
  slug: string
  name: string
  description: string
  shortDescription: string
  priceMxn: number
  image: string
  tags: string[]
  available: boolean
  gameType: string
  mobileOnly?: boolean
  occasions?: OccasionKey[]
  durationSeconds?: number
  feature?: string
}

export const GAME_TEMPLATES: GameTemplate[] = [
  {
    slug: 'atrapa-mi-corazon',
    name: 'Atrapa mi corazón',
    description:
      'Un juego arcade donde recoges diez corazones, esquivas obstáculos y desbloqueas una dedicatoria personalizada. Perfecto para San Valentín, cumpleaños o cualquier ocasión romántica.',
    shortDescription: 'Recoge corazones y desbloquea una dedicatoria especial.',
    priceMxn: 3000,
    image: '/images/atrapa-mi-corazon.svg',
    tags: ['Romántico', 'Arcade', 'Dedicatoria'],
    available: true,
    gameType: 'catch-hearts',
  },
  {
    slug: 'encuentra-tu-sorpresa',
    name: 'Encuentra tu sorpresa',
    description:
      'Un memorama donde volteas cartas para encontrar parejas de símbolos ocultos. Al descubrir todas las parejas, se revela una dedicatoria personalizada. Ideal para cualquier ocasión.',
    shortDescription: 'Encuentra las parejas y descubre tu sorpresa.',
    priceMxn: 3000,
    image: '/images/encuentra-tu-sorpresa.svg',
    tags: ['Puzzle', 'Memorama', 'Sorpresa'],
    available: true,
    gameType: 'memory-match',
  },
  {
    slug: 'lluvia-de-deseos',
    name: 'Lluvia de deseos',
    description:
      'Atrapa estrellas y corazones que caen del cielo mientras esquivas las nubes. Recoge 15 deseos para desbloquear un mensaje especial. Perfecto para cumpleaños y celebraciones.',
    shortDescription: 'Atrapa estrellas fugaces y desbloquea un deseo especial.',
    priceMxn: 3000,
    image: '/images/lluvia-de-deseos.svg',
    tags: ['Arcade', 'Cumpleaños', 'Deseos'],
    available: true,
    gameType: 'star-catcher',
  },
  {
    slug: 'rompe-la-pinata',
    name: 'Rompe la piñata',
    description:
      'Toca o haz clic rápidamente para romper una piñata colorida. Con cada golpe se agrieta más hasta que explota en confeti y revela tu dedicatoria. ¡El más divertido para fiestas!',
    shortDescription: '¡Rompe la piñata y descubre tu mensaje!',
    priceMxn: 3000,
    image: '/images/rompe-la-pinata.svg',
    tags: ['Casual', 'Fiesta', 'Para todos'],
    available: true,
    gameType: 'pinata-smash',
  },
  {
    slug: 'serpiente-de-regalos',
    name: 'Serpiente de regalos',
    description:
      'Controla una serpiente que crece al recoger regalos. Recoge 15 sin chocar contra las paredes ni tu propia cola para revelar tu dedicatoria. ¡Un clásico reinventado!',
    shortDescription: 'Recoge regalos con la serpiente sin chocar.',
    priceMxn: 3000,
    image: '/images/serpiente-de-regalos.svg',
    tags: ['Clásico', 'Arcade', 'Retro'],
    available: true,
    gameType: 'gift-snake',
  },
  {
    slug: 'simon-dice',
    name: 'Simón dice',
    description:
      'Repite la secuencia de colores y sonidos que se ilumina. Cada ronda añade un paso más. Completa 8 rondas para desbloquear tu mensaje especial. ¡Pon a prueba tu memoria!',
    shortDescription: 'Repite la secuencia de colores y gana.',
    priceMxn: 3000,
    image: '/images/simon-dice.svg',
    tags: ['Puzzle', 'Memoria', 'Clásico'],
    available: true,
    gameType: 'simon-says',
  },
  {
    slug: 'rompe-los-bloques',
    name: 'Rompe los bloques',
    description:
      'Mueve la paleta para mantener la pelota en juego y destruir todos los bloques de colores. Un Breakout personalizado que revela tu dedicatoria al ganar. ¡Clásico adictivo!',
    shortDescription: 'Destruye todos los bloques con la pelota.',
    priceMxn: 3000,
    image: '/images/rompe-los-bloques.svg',
    tags: ['Arcade', 'Clásico', 'Adictivo'],
    available: true,
    gameType: 'brick-breaker',
  },
  {
    slug: 'globos-de-fiesta',
    name: 'Globos de fiesta',
    description:
      'Toca los globos de colores antes de que se escapen. Revienta 20 globos para ver tu mensaje personalizado. ¡No dejes que se te escapen demasiados! Perfecto para celebraciones.',
    shortDescription: '¡Revienta los globos antes de que se escapen!',
    priceMxn: 3000,
    image: '/images/globos-de-fiesta.svg',
    tags: ['Casual', 'Fiesta', 'Para todos'],
    available: true,
    gameType: 'balloon-pop',
  },
  {
    slug: 'laberinto-magico',
    name: 'Laberinto mágico',
    description:
      'Inclina tu teléfono para guiar una bola a través de un laberinto y recoger estrellas. Usa el giroscopio de tu celular para moverte. ¡Un juego exclusivo para móvil!',
    shortDescription: 'Inclina el teléfono para guiar la bola.',
    priceMxn: 3000,
    image: '/images/laberinto-magico.svg',
    tags: ['Móvil', 'Giroscopio', 'Exclusivo'],
    available: false,
    gameType: 'tilt-labyrinth',
    mobileOnly: true,
  },
  {
    slug: 'agita-tu-regalo',
    name: 'Agita tu regalo',
    description:
      'Agita tu teléfono para abrir una caja de regalo misteriosa. Mientras más agitas, más se rompe la caja hasta que explota en confeti y revela tu dedicatoria. ¡Usa el acelerómetro de tu celular!',
    shortDescription: '¡Agita el teléfono para abrir tu regalo!',
    priceMxn: 3000,
    image: '/images/agita-tu-regalo.svg',
    tags: ['Móvil', 'Acelerómetro', 'Exclusivo'],
    available: false,
    gameType: 'shake-gift',
    mobileOnly: true,
  },
  {
    slug: 'salto-de-estrellas', name: 'Salto de estrellas',
    description: 'Salta entre plataformas pixel-art, reúne fragmentos y desbloquea una sorpresa personalizada.',
    shortDescription: 'Salta, reúne fragmentos y llega a la sorpresa.', priceMxn: 3000,
    image: '/images/salto-de-estrellas.svg', tags: ['Pixel art', 'Plataformas', 'Arcade'], available: true, gameType: 'pixel-hop',
  },
  {
    slug: 'carrera-pixel', name: 'Carrera pixel',
    description: 'Cambia de carril, esquiva obstáculos y cruza la meta antes de descubrir el mensaje.',
    shortDescription: 'Esquiva obstáculos y llega hasta la sorpresa.', priceMxn: 3000,
    image: '/images/carrera-pixel.svg', tags: ['Pixel art', 'Runner', 'Reto'], available: true, gameType: 'pixel-dash',
  },
]

const GAME_PROFILES: Record<string, Pick<GameTemplate, 'occasions' | 'durationSeconds' | 'feature'>> = {
  'atrapa-mi-corazon': { occasions: ['romantic', 'birthday', 'friendship'], durationSeconds: 90, feature: 'Colecciona y revela' },
  'encuentra-tu-sorpresa': { occasions: ['baby-shower', 'birthday', 'wedding', 'corporate', 'friendship'], durationSeconds: 180, feature: 'Memoria y sorpresa' },
  'lluvia-de-deseos': { occasions: ['birthday', 'wedding', 'baby-shower', 'romantic'], durationSeconds: 120, feature: 'Atrapa los buenos deseos' },
  'rompe-la-pinata': { occasions: ['birthday', 'baby-shower', 'wedding', 'outing'], durationSeconds: 60, feature: 'Confeti instantáneo' },
  'serpiente-de-regalos': { occasions: ['birthday', 'corporate', 'outing'], durationSeconds: 180, feature: 'Clásico que engancha' },
  'simon-dice': { occasions: ['corporate', 'outing', 'birthday', 'friendship'], durationSeconds: 150, feature: 'Reto para todos' },
  'rompe-los-bloques': { occasions: ['corporate', 'outing', 'birthday'], durationSeconds: 240, feature: 'Un reto con ritmo' },
  'globos-de-fiesta': { occasions: ['birthday', 'baby-shower', 'wedding', 'outing'], durationSeconds: 120, feature: 'Fiesta en cada toque' },
  'laberinto-magico': { occasions: ['outing', 'birthday', 'friendship'], durationSeconds: 180, feature: 'Juega moviendo el mundo' },
  'agita-tu-regalo': { occasions: ['birthday', 'baby-shower', 'outing'], durationSeconds: 60, feature: 'Agita la sorpresa' },
  'salto-de-estrellas': { occasions: ['birthday', 'friendship', 'romantic'], durationSeconds: 90, feature: 'Plataformas y sorpresa' },
  'carrera-pixel': { occasions: ['outing', 'birthday', 'friendship'], durationSeconds: 75, feature: 'Reto de reflejos' },
}

export function enrichGameTemplate(game: GameTemplate): GameTemplate {
  return { ...game, ...GAME_PROFILES[game.slug] }
}

export function bundlePriceMxn(basePriceMxn: number, duration: DurationKey, quantity: number): number {
  const plan = DURATION_PLANS.find((item) => item.key === duration) ?? DURATION_PLANS[0]!
  const discount = [...BUNDLE_DISCOUNTS].reverse().find((item) => quantity >= item.min)?.discount ?? 0
  // basePriceMxn already contains one selected game price per guest.
  return Math.round(basePriceMxn * plan.multiplier * (1 - discount))
}

export function isMobileDevice(): boolean {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
    ('ontouchstart' in window && window.innerWidth < 768)
}

export function formatPriceMXN(centavos: number): string {
  const pesos = centavos / 100
  return `$${pesos.toLocaleString('es-MX')} MXN`
}
