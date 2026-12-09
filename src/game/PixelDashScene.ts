import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'
import { addPreviewWatermark } from './edition'
import { addCommonPause, isReducedMotion } from './ui'

const SETTINGS = {
  easy: { goal: 12, speed: 150, spawn: 900 },
  normal: { goal: 18, speed: 190, spawn: 720 },
  hard: { goal: 25, speed: 235, spawn: 560 },
} as const

type Obstacle = { body: Phaser.GameObjects.Rectangle; speed: number; lane: number }

export default class PixelDashScene extends Phaser.Scene {
  private config: GameConfig = DEFAULT_CONFIG
  private runner!: Phaser.GameObjects.Rectangle
  private obstacles: Obstacle[] = []
  private lane = 1
  private dodged = 0
  private goal = 12
  private spawnTimer = 0
  private finished = false
  private hits = 0
  private readonly maxHits = 3
  private scoreText!: Phaser.GameObjects.Text
  private gfx!: Phaser.GameObjects.Graphics

  constructor() { super('Main') }

  init(data: { config?: GameConfig }) {
    this.config = { ...DEFAULT_CONFIG, ...data.config }
    this.goal = (SETTINGS[this.config.difficulty] ?? SETTINGS.easy).goal
    this.obstacles = []
    this.lane = 1
    this.dodged = 0
    this.spawnTimer = 0
    this.finished = false
    this.hits = 0
  }

  create() {
    addCommonPause(this)
    const { width, height } = this.scale
    const primary = hexToNumber(this.config.primaryColor)
    this.add.rectangle(width / 2, height / 2, width, height, 0x0d1431)
    this.gfx = this.add.graphics().setDepth(1)
    this.runner = this.add.rectangle(this.laneX(), height - 70, 28, 28, primary).setDepth(5)
    this.scoreText = this.add.text(16, 16, `Saltos ${this.dodged}/${this.goal}`, { color: '#f5d0fe', fontSize: '17px', fontStyle: 'bold' }).setDepth(10)
    this.add.text(width / 2, 48, `${this.config.recipientName}: cruza sin detenerte`, { color: '#f9a8d4', fontSize: '14px', fontStyle: 'bold' }).setOrigin(0.5).setDepth(10)
    this.add.text(width / 2, height - 18, `Toca izquierda/derecha · ${this.maxHits} golpes = fin`, { color: '#c4b5fd', fontSize: '11px' }).setOrigin(0.5).setDepth(10)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.changeLane(pointer.x < width / 2 ? -1 : 1))
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-LEFT', () => this.changeLane(-1))
      this.input.keyboard.on('keydown-A', () => this.changeLane(-1))
      this.input.keyboard.on('keydown-RIGHT', () => this.changeLane(1))
      this.input.keyboard.on('keydown-D', () => this.changeLane(1))
    }
    addPreviewWatermark(this)
    this.draw(primary)
  }

  update(_time: number, delta: number) {
    if (this.finished) return
    const dt = Math.min(delta / 1000, 0.033)
    const settings = SETTINGS[this.config.difficulty] ?? SETTINGS.easy
    this.spawnTimer -= delta
    if (this.spawnTimer <= 0) {
      this.spawnTimer = settings.spawn
      const lane = Phaser.Math.Between(0, 2)
      const color = hexToNumber(this.config.secondaryColor)
      const body = this.add.rectangle(this.laneX(lane), -24, 30, 30, color).setDepth(4)
      this.obstacles.push({ body, speed: settings.speed + Phaser.Math.Between(0, 35), lane })
    }
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obstacle = this.obstacles[i]!
      obstacle.body.y += obstacle.speed * dt
      if (obstacle.body.y > this.scale.height + 40) {
        obstacle.body.destroy()
        this.obstacles.splice(i, 1)
        this.dodged++
        this.scoreText.setText(`Saltos ${this.dodged}/${this.goal}`)
        if (this.dodged >= this.goal) {
          this.finished = true
          this.time.delayedCall(isReducedMotion(this) ? 0 : 350, () => this.scene.start('Victory', { config: this.config, victoryMessage: '¡Llegaste hasta la sorpresa!' }))
        }
      } else if (Phaser.Geom.Intersects.RectangleToRectangle(this.runner.getBounds(), obstacle.body.getBounds())) {
        if (!isReducedMotion(this)) this.cameras.main.shake(120, 0.006)
        obstacle.body.destroy()
        this.obstacles.splice(i, 1)
        this.hits++
        this.dodged = Math.max(0, this.dodged - 1)
        this.scoreText.setText(`Saltos ${this.dodged}/${this.goal}`)
        if (this.hits >= this.maxHits) {
          this.finished = true
          this.showGameOver()
          return
        }
      }
    }
    this.runner.x += (this.laneX() - this.runner.x) * Math.min(1, dt * 14)
    this.draw(hexToNumber(this.config.primaryColor))
  }

  private changeLane(amount: number) { this.lane = Phaser.Math.Clamp(this.lane + amount, 0, 2) }
  private laneX(lane = this.lane) { return this.scale.width * (0.25 + lane * 0.25) }

  private draw(primary: number) {
    this.gfx.clear()
    this.gfx.fillStyle(0x1d2854, 1)
    this.gfx.fillRect(this.scale.width * 0.12, 0, this.scale.width * 0.76, this.scale.height)
    this.gfx.lineStyle(2, 0x4c568f, 0.55)
    for (const lane of [0.375, 0.625]) this.gfx.lineBetween(this.scale.width * lane, 0, this.scale.width * lane, this.scale.height)
    this.gfx.fillStyle(primary, 0.18)
    this.gfx.fillRect(this.runner.x - 20, this.runner.y - 20, 40, 40)
  }

  private showGameOver() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.config.primaryColor)
    const overlay = this.add.container(0, 0).setDepth(20)
    overlay.add(this.add.rectangle(width / 2, height / 2, width, height, 0x08051b, 0.86))
    overlay.add(this.add.text(width / 2, height / 2 - 48, 'Fin de la partida', { color: '#f0abfc', fontSize: '23px', fontStyle: 'bold' }).setOrigin(0.5))
    overlay.add(this.add.text(width / 2, height / 2 - 12, `Recibiste ${this.maxHits} golpes · Saltos ${this.dodged}/${this.goal}`, { color: '#c4b5fd', fontSize: '14px' }).setOrigin(0.5))
    const y = height / 2 + 40
    overlay.add(this.add.graphics().fillStyle(primary, 1).fillRoundedRect(width / 2 - 88, y - 21, 176, 42, 10))
    overlay.add(this.add.text(width / 2, y, '▶  Reintentar (R)', { color: '#ffffff', fontSize: '15px', fontStyle: 'bold' }).setOrigin(0.5))
    this.add.zone(width / 2, y, 176, 42).setDepth(21).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.start('Main', { config: this.config }))
    this.input.keyboard?.once('keydown-R', () => this.scene.start('Main', { config: this.config }))
  }
}
