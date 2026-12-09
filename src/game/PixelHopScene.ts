import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'
import { addPreviewWatermark } from './edition'
import { addCommonPause, isReducedMotion } from './ui'

type Platform = { x: number; y: number; w: number; h: number }

const SETTINGS = {
  easy: { goal: 5, jump: 430, gravity: 1100, speed: 190 },
  normal: { goal: 7, jump: 455, gravity: 1200, speed: 220 },
  hard: { goal: 9, jump: 480, gravity: 1320, speed: 250 },
} as const

export default class PixelHopScene extends Phaser.Scene {
  private config: GameConfig = DEFAULT_CONFIG
  private player!: Phaser.GameObjects.Rectangle
  private platforms: Platform[] = []
  private gems: Phaser.GameObjects.Rectangle[] = []
  private velocityY = 0
  private direction = 0
  private collected = 0
  private goal = 5
  private finished = false
  private falls = 0
  private readonly maxFalls = 3
  private scoreText!: Phaser.GameObjects.Text
  private gfx!: Phaser.GameObjects.Graphics

  constructor() { super('Main') }

  init(data: { config?: GameConfig }) {
    this.config = { ...DEFAULT_CONFIG, ...data.config }
    const settings = SETTINGS[this.config.difficulty] ?? SETTINGS.easy
    this.goal = settings.goal
    this.platforms = []
    this.gems = []
    this.velocityY = 0
    this.direction = 0
    this.collected = 0
    this.finished = false
    this.falls = 0
  }

  create() {
    addCommonPause(this)
    const { width, height } = this.scale
    const primary = hexToNumber(this.config.primaryColor)
    const secondary = hexToNumber(this.config.secondaryColor)
    this.add.rectangle(width / 2, height / 2, width, height, 0x100b2d)
    this.gfx = this.add.graphics().setDepth(1)
    this.platforms = [
      { x: 18, y: height - 48, w: width - 36, h: 14 },
      { x: 34, y: height - 145, w: 120, h: 12 },
      { x: width - 154, y: height - 238, w: 120, h: 12 },
      { x: 56, y: height - 332, w: 130, h: 12 },
      { x: width - 168, y: height - 426, w: 130, h: 12 },
      { x: width / 2 - 55, y: 92, w: 110, h: 12 },
    ]
    this.player = this.add.rectangle(52, height - 76, 22, 24, primary).setDepth(5)
    for (let i = 1; i <= this.goal; i++) {
      const platform = this.platforms[i % this.platforms.length]!
      const gem = this.add.rectangle(platform.x + platform.w / 2, platform.y - 22, 12, 12, secondary)
        .setAngle(45).setDepth(4)
      this.gems.push(gem)
    }
    this.scoreText = this.add.text(16, 16, `Fragmentos ${this.collected}/${this.goal}`, { color: '#f5d0fe', fontSize: '17px', fontStyle: 'bold' }).setDepth(10)
    this.add.text(width / 2, height - 18, `Toca un lado para moverte; ${this.maxFalls} caídas = fin`, { color: '#c4b5fd', fontSize: '11px' }).setOrigin(0.5).setDepth(10)
    this.add.text(width / 2, 48, `${this.config.recipientName}: salta hacia la sorpresa`, { color: '#f9a8d4', fontSize: '14px', fontStyle: 'bold' }).setOrigin(0.5).setDepth(10)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => { this.direction = pointer.x < width / 2 ? -1 : 1 })
    this.input.on('pointerup', () => { this.direction = 0 })
    if (this.input.keyboard) {
      const keys = this.input.keyboard.addKeys('LEFT,RIGHT,A,D') as Record<string, Phaser.Input.Keyboard.Key>
      this.input.keyboard.on('keydown-LEFT', () => { this.direction = -1 })
      this.input.keyboard.on('keydown-RIGHT', () => { this.direction = 1 })
      this.input.keyboard.on('keyup-LEFT', () => { if (!keys.RIGHT?.isDown) this.direction = 0 })
      this.input.keyboard.on('keyup-RIGHT', () => { if (!keys.LEFT?.isDown) this.direction = 0 })
    }
    addPreviewWatermark(this)
    this.draw(primary, secondary)
  }

  update(_time: number, delta: number) {
    if (this.finished) return
    const dt = Math.min(delta / 1000, 0.033)
    const settings = SETTINGS[this.config.difficulty] ?? SETTINGS.easy
    this.player.x = Phaser.Math.Clamp(this.player.x + this.direction * settings.speed * dt, 14, this.scale.width - 14)
    const previousBottom = this.player.y + 12
    this.velocityY += settings.gravity * dt
    this.player.y += this.velocityY * dt
    for (const platform of this.platforms) {
      const withinX = this.player.x + 10 > platform.x && this.player.x - 10 < platform.x + platform.w
      const crossed = previousBottom <= platform.y && this.player.y + 12 >= platform.y
      if (withinX && crossed && this.velocityY >= 0) {
        this.player.y = platform.y - 12
        this.velocityY = -settings.jump
      }
    }
    if (this.player.y > this.scale.height + 40) {
      this.falls++
      if (this.falls >= this.maxFalls) {
        this.finished = true
        this.showGameOver()
        return
      }
      this.player.setPosition(52, this.scale.height - 76)
      this.velocityY = 0
    }
    for (const gem of this.gems) {
      if (!gem.visible) continue
        if (!isReducedMotion(this)) gem.angle += 120 * dt
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, gem.x, gem.y) < 24) {
        gem.setVisible(false)
        this.collected++
        this.scoreText.setText(`Fragmentos ${this.collected}/${this.goal}`)
        if (!isReducedMotion(this)) this.cameras.main.flash(80, 255, 255, 255)
        if (this.collected >= this.goal) {
          this.finished = true
          this.time.delayedCall(isReducedMotion(this) ? 0 : 450, () => this.scene.start('Victory', { config: this.config, victoryMessage: '¡Reuniste todos los fragmentos!' }))
        }
      }
    }
    this.draw(hexToNumber(this.config.primaryColor), hexToNumber(this.config.secondaryColor))
  }

  private draw(primary: number, secondary: number) {
    this.gfx.clear()
    this.gfx.fillStyle(0x271450, 1)
    for (const platform of this.platforms) {
      this.gfx.fillRect(platform.x, platform.y, platform.w, platform.h)
      this.gfx.fillStyle(secondary, 1)
      this.gfx.fillRect(platform.x, platform.y, platform.w, 3)
      this.gfx.fillStyle(0x271450, 1)
    }
    this.gfx.fillStyle(primary, 0.18)
    this.gfx.fillRect(this.player.x - 16, this.player.y - 17, 32, 34)
  }

  private showGameOver() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.config.primaryColor)
    const overlay = this.add.container(0, 0).setDepth(20)
    overlay.add(this.add.rectangle(width / 2, height / 2, width, height, 0x08051b, 0.86))
    overlay.add(this.add.text(width / 2, height / 2 - 48, 'Fin de la partida', { color: '#f0abfc', fontSize: '23px', fontStyle: 'bold' }).setOrigin(0.5))
    overlay.add(this.add.text(width / 2, height / 2 - 12, `Caíste ${this.maxFalls} veces · Fragmentos ${this.collected}/${this.goal}`, { color: '#c4b5fd', fontSize: '14px' }).setOrigin(0.5))
    const y = height / 2 + 40
    overlay.add(this.add.graphics().fillStyle(primary, 1).fillRoundedRect(width / 2 - 88, y - 21, 176, 42, 10))
    overlay.add(this.add.text(width / 2, y, '▶  Reintentar (R)', { color: '#ffffff', fontSize: '15px', fontStyle: 'bold' }).setOrigin(0.5))
    this.add.zone(width / 2, y, 176, 42).setDepth(21).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.start('Main', { config: this.config }))
    this.input.keyboard?.once('keydown-R', () => this.scene.start('Main', { config: this.config }))
  }
}
