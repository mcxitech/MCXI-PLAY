import Phaser from 'phaser'
import BootScene from './BootScene'
import MainScene from './MainScene'
import VictoryScene from './VictoryScene'
import MemoryScene from './MemoryScene'
import CatcherScene from './CatcherScene'
import PinataScene from './PinataScene'
import SnakeScene from './SnakeScene'
import SimonScene from './SimonScene'
import BreakerScene from './BreakerScene'
import BalloonScene from './BalloonScene'
import TiltScene from './TiltScene'
import ShakeScene from './ShakeScene'
import PixelHopScene from './PixelHopScene'
import PixelDashScene from './PixelDashScene'
import type { GameConfig } from './config'

function getScenesForGameType(gameType: string): (typeof Phaser.Scene)[] {
  switch (gameType) {
    case 'memory-match':
      return [BootScene, MemoryScene, VictoryScene]
    case 'star-catcher':
      return [BootScene, CatcherScene, VictoryScene]
    case 'pinata-smash':
      return [BootScene, PinataScene, VictoryScene]
    case 'gift-snake':
      return [BootScene, SnakeScene, VictoryScene]
    case 'simon-says':
      return [BootScene, SimonScene, VictoryScene]
    case 'brick-breaker':
      return [BootScene, BreakerScene, VictoryScene]
    case 'balloon-pop':
      return [BootScene, BalloonScene, VictoryScene]
    case 'tilt-labyrinth':
      return [BootScene, TiltScene, VictoryScene]
    case 'shake-gift':
      return [BootScene, ShakeScene, VictoryScene]
    case 'pixel-hop':
      return [BootScene, PixelHopScene, VictoryScene]
    case 'pixel-dash':
      return [BootScene, PixelDashScene, VictoryScene]
    default:
      return [BootScene, MainScene, VictoryScene]
  }
}

export function createGame(
  parent: HTMLElement,
  config?: Partial<GameConfig>,
  gameType?: string,
): Phaser.Game {
  const resolvedGameType = gameType ?? config?.gameType ?? 'catch-hearts'
  const scenes = getScenesForGameType(resolvedGameType)
  const isPreview = !!config?.isPreview
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

  const game = new Phaser.Game({
    type: isPreview ? Phaser.CANVAS : Phaser.AUTO,
    parent,
    width: 400,
    height: 600,
    render: {
      pixelArt: true,
      antialias: false,
      roundPixels: true,
    },
    backgroundColor: '#1e1b4b',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: scenes,
    audio: {
      disableWebAudio: isPreview,
    },
    input: {
      touch: !isPreview,
      mouse: !isPreview,
    },
    banner: false,
  })

  game.registry.set('gameConfig', config)
  game.registry.set('gameType', resolvedGameType)
  game.registry.set('reducedMotion', reducedMotion)

  game.events.on('ready', () => {
    if (isPreview) {
      game.scene.start('Main', { config })
    } else {
      game.scene.start('Boot')
    }
  })

  return game
}

export function destroyGame(game: Phaser.Game) {
  game.destroy(true)
}
