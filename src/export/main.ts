// Standalone entry for exported gifts (ZIP). No React, no API, no network:
// the gift config is injected by the authorized export response into window.MCXI_GIFT_CONFIG.
import { createGame } from '@/game/createGame'
import type { GameConfig } from '@/game/config'

declare global {
  interface Window {
    MCXI_GIFT_CONFIG?: Partial<GameConfig>
  }
}

const parent = document.getElementById('game')
const config = window.MCXI_GIFT_CONFIG
if (parent) createGame(parent, config, config?.gameType)
