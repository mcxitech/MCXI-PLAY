export type Difficulty = 'easy' | 'normal' | 'hard'

export interface GameConfig {
  recipientName: string
  senderName: string
  dedication: string
  theme: 'romantic' | 'birthday' | 'friendship'
  primaryColor: string
  secondaryColor: string
  difficulty: Difficulty
  isDemo?: boolean
  isPreview?: boolean
  eventTitle?: string
  eventDate?: string
  eventTime?: string
  eventLocation?: string
  eventMapUrl?: string
  eventOccasion?: string
  durationKey?: 'quick' | 'standard' | 'extended'
  gameType?: string
  reducedMotion?: boolean
}

export const DEFAULT_CONFIG: GameConfig = {
  recipientName: 'Jugador',
  senderName: 'Tu admirador secreto',
  dedication: '¡Este juego fue hecho especialmente para ti!',
  theme: 'romantic',
  primaryColor: '#e91e63',
  secondaryColor: '#9c27b0',
  difficulty: 'easy',
}

export function hexToNumber(hex: string): number {
  return parseInt(hex.replace('#', ''), 16)
}
