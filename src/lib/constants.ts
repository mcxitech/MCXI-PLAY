export const SITE_NAME = 'MCXI Play'
export const SITE_TAGLINE = 'Regalos que se juegan'
export const CURRENCY = 'MXN'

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
    available: true,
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
    available: true,
    gameType: 'shake-gift',
    mobileOnly: true,
  },
]

export function isMobileDevice(): boolean {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
    ('ontouchstart' in window && window.innerWidth < 768)
}

export function formatPriceMXN(centavos: number): string {
  const pesos = centavos / 100
  return `$${pesos.toLocaleString('es-MX')} MXN`
}
