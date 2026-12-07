import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'

const GRID = 20
const COLS = 20
const ROWS = 30
const DIFFICULTY_SETTINGS = {
  easy:   { goal: 8,  tickMs: 170 },
  normal: { goal: 15, tickMs: 140 },
  hard:   { goal: 20, tickMs: 110 },
}

interface CollectParticle { x: number; y: number; vx: number; vy: number; life: number; color: number; size: number }

export default class SnakeScene extends Phaser.Scene {
  private gameConfig: GameConfig = DEFAULT_CONFIG
  private snake: { x: number; y: number }[] = []
  private dir = { x: 0, y: -1 }
  private nextDir = { x: 0, y: -1 }
  private food = { x: 0, y: 0 }
  private collected = 0
  private gameOver = false
  private paused = false
  private pauseOverlay!: Phaser.GameObjects.Container
  private scoreText!: Phaser.GameObjects.Text
  private tickTimer = 0
  private gfx!: Phaser.GameObjects.Graphics
  private bgGfx!: Phaser.GameObjects.Graphics
  private collectParticles: CollectParticle[] = []
  private time2 = 0
  private foodPulse = 0
  private ds = DIFFICULTY_SETTINGS.easy

  constructor() {
    super('Main')
  }

  init(data: { config?: GameConfig }) {
    if (data.config) this.gameConfig = { ...DEFAULT_CONFIG, ...data.config }
    this.ds = DIFFICULTY_SETTINGS[this.gameConfig.difficulty] ?? DIFFICULTY_SETTINGS.easy
    this.snake = []
    this.dir = { x: 0, y: -1 }
    this.nextDir = { x: 0, y: -1 }
    this.collected = 0
    this.gameOver = false
    this.paused = false
    this.tickTimer = 0
    this.collectParticles = []
    this.time2 = 0
    this.foodPulse = 0
  }

  create() {
    const { width, height } = this.scale

    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0820).setOrigin(0.5)

    this.bgGfx = this.add.graphics().setDepth(0)
    this.drawGrid(width, height)

    const cx = Math.floor(COLS / 2)
    const cy = Math.floor(ROWS / 2)
    for (let i = 0; i < 4; i++) this.snake.push({ x: cx, y: cy + i })

    this.gfx = this.add.graphics().setDepth(5)
    this.scoreText = this.add.text(16, 16, this.scoreLabel(), {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '18px', fontStyle: 'bold',
      color: '#f0abfc', stroke: '#1e1b4b', strokeThickness: 3,
    }).setDepth(10)

    this.add.text(width - 16, 16, '⏸', { fontSize: '24px' })
      .setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.togglePause())

    this.pauseOverlay = this.createPauseOverlay(width, height)
    this.pauseOverlay.setVisible(false)

    this.placeFood()
    this.draw()

    if (this.input.keyboard) {
      const kb = this.input.keyboard
      kb.on('keydown-UP', () => { if (this.dir.y !== 1) this.nextDir = { x: 0, y: -1 } })
      kb.on('keydown-DOWN', () => { if (this.dir.y !== -1) this.nextDir = { x: 0, y: 1 } })
      kb.on('keydown-LEFT', () => { if (this.dir.x !== 1) this.nextDir = { x: -1, y: 0 } })
      kb.on('keydown-RIGHT', () => { if (this.dir.x !== -1) this.nextDir = { x: 1, y: 0 } })
      kb.on('keydown-P', () => this.togglePause())
    }

    let swipeStart: { x: number; y: number } | null = null
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { swipeStart = { x: p.x, y: p.y } })
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!swipeStart) return
      const dx = p.x - swipeStart.x
      const dy = p.y - swipeStart.y
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0 && this.dir.x !== -1) this.nextDir = { x: 1, y: 0 }
        else if (dx < 0 && this.dir.x !== 1) this.nextDir = { x: -1, y: 0 }
      } else {
        if (dy > 0 && this.dir.y !== -1) this.nextDir = { x: 0, y: 1 }
        else if (dy < 0 && this.dir.y !== 1) this.nextDir = { x: 0, y: -1 }
      }
      swipeStart = null
    })

    this.generateCollectSound()
  }

  update(_time: number, delta: number) {
    if (this.paused || this.gameOver) return
    const dt = delta / 1000
    this.time2 += dt
    this.foodPulse += dt

    if (this.gameConfig.isPreview) this.autoplay()

    this.tickTimer += delta
    if (this.tickTimer >= this.ds.tickMs) {
      this.tickTimer -= this.ds.tickMs
      this.step()
    }

    this.gfx.clear()

    for (let i = this.collectParticles.length - 1; i >= 0; i--) {
      const p = this.collectParticles[i]!
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; p.life -= dt
      if (p.life <= 0) { this.collectParticles.splice(i, 1); continue }
      this.gfx.fillStyle(p.color, p.life * 1.5)
      this.gfx.fillCircle(p.x, p.y, p.size * p.life)
    }

    this.draw()
  }

  private drawGrid(w: number, h: number) {
    this.bgGfx.clear()
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        const shade = (x + y) % 2 === 0 ? 0x0d0b26 : 0x0f0d2e
        this.bgGfx.fillStyle(shade, 1)
        this.bgGfx.fillRect(x * GRID, y * GRID, GRID, GRID)
      }
    }
    this.bgGfx.lineStyle(1, 0x1e1945, 0.3)
    for (let x = 0; x <= COLS; x++) this.bgGfx.lineBetween(x * GRID, 0, x * GRID, h)
    for (let y = 0; y <= ROWS; y++) this.bgGfx.lineBetween(0, y * GRID, w, y * GRID)
  }

  private step() {
    this.dir = { ...this.nextDir }
    const head = this.snake[0]!
    const nx = head.x + this.dir.x
    const ny = head.y + this.dir.y

    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS || this.snake.some(s => s.x === nx && s.y === ny)) {
      if (this.gameConfig.isPreview) {
        this.scene.start('Main', { config: this.gameConfig })
        return
      }
      this.gameOver = true
      this.cameras.main.shake(300, 0.008)
      this.cameras.main.flash(200, 255, 50, 50)
      this.showGameOver()
      return
    }

    this.snake.unshift({ x: nx, y: ny })

    if (nx === this.food.x && ny === this.food.y) {
      this.collected++
      this.scoreText.setText(this.scoreLabel())
      this.playCollectSound()

      const primary = hexToNumber(this.gameConfig.primaryColor)
      const fx = this.food.x * GRID + GRID / 2
      const fy = this.food.y * GRID + GRID / 2
      for (let i = 0; i < 8; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = 50 + Math.random() * 80
        this.collectParticles.push({
          x: fx, y: fy,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
          life: 0.5 + Math.random() * 0.3,
          color: Math.random() > 0.5 ? primary : 0xfbbf24,
          size: 2 + Math.random() * 3,
        })
      }

      if (this.collected >= this.ds.goal) {
        this.gameOver = true
        this.cameras.main.flash(400)
        this.time.delayedCall(400, () => {
          this.scene.start('Victory', { config: this.gameConfig, victoryMessage: '¡Recogiste todos los regalos!' })
        })
        return
      }
      this.placeFood()
    } else {
      this.snake.pop()
    }
  }

  private placeFood() {
    let x: number, y: number
    do {
      x = Phaser.Math.Between(0, COLS - 1)
      y = Phaser.Math.Between(0, ROWS - 1)
    } while (this.snake.some(s => s.x === x && s.y === y))
    this.food = { x, y }
    this.foodPulse = 0
  }

  private draw() {
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)

    for (let i = this.snake.length - 1; i >= 0; i--) {
      const s = this.snake[i]!
      const t = i / this.snake.length
      const r = Phaser.Display.Color.IntegerToColor(primary)
      const g2 = Phaser.Display.Color.IntegerToColor(secondary)
      const blended = Phaser.Display.Color.Interpolate.ColorWithColor(r, g2, 1, t)
      const color = Phaser.Display.Color.GetColor(blended.r, blended.g, blended.b)

      if (i > 0) {
        this.gfx.fillStyle(color, 0.15)
        this.gfx.fillRoundedRect(s.x * GRID - 2, s.y * GRID - 2, GRID + 3, GRID + 3, 5)
      }

      const alpha = 1 - t * 0.5
      this.gfx.fillStyle(color, alpha)
      this.gfx.fillRoundedRect(s.x * GRID + 1, s.y * GRID + 1, GRID - 2, GRID - 2, 4)

      if (i < 3) {
        this.gfx.fillStyle(0xffffff, 0.15 * (1 - t))
        this.gfx.fillRoundedRect(s.x * GRID + 2, s.y * GRID + 2, GRID - 6, (GRID - 4) / 2, 3)
      }
    }

    const hd = this.snake[0]!
    this.gfx.fillStyle(0xffffff, 0.9)
    this.gfx.fillCircle(hd.x * GRID + 6, hd.y * GRID + 8, 3.5)
    this.gfx.fillCircle(hd.x * GRID + 14, hd.y * GRID + 8, 3.5)
    this.gfx.fillStyle(0x000000, 1)
    this.gfx.fillCircle(hd.x * GRID + 6 + this.dir.x * 1.5, hd.y * GRID + 8 + this.dir.y * 1.5, 1.5)
    this.gfx.fillCircle(hd.x * GRID + 14 + this.dir.x * 1.5, hd.y * GRID + 8 + this.dir.y * 1.5, 1.5)

    const fx = this.food.x * GRID + GRID / 2
    const fy = this.food.y * GRID + GRID / 2
    const pulse = 1 + Math.sin(this.foodPulse * 5) * 0.15

    this.gfx.fillStyle(secondary, 0.2)
    this.gfx.fillCircle(fx, fy, 14 * pulse)
    this.gfx.fillStyle(secondary, 1)
    this.gfx.fillRect(fx - 7, fy - 3, 14, 12)
    this.gfx.fillRect(fx - 8, fy - 6, 16, 6)
    this.gfx.fillStyle(0xfbbf24, 1)
    this.gfx.fillRect(fx - 1.5, fy - 6, 3, 18)
    this.gfx.fillEllipse(fx - 5, fy - 10, 8, 6)
    this.gfx.fillEllipse(fx + 5, fy - 10, 8, 6)
    this.gfx.fillStyle(0xffffff, 0.2)
    this.gfx.fillRect(fx - 6, fy - 5, 12, 3)
  }

  private autoplay() {
    const head = this.snake[0]!
    const dirs = [
      { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 },
    ].filter(d => !(d.x === -this.dir.x && d.y === -this.dir.y))

    let best = this.nextDir
    let bestDist = Infinity
    for (const d of dirs) {
      const nx = head.x + d.x
      const ny = head.y + d.y
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue
      if (this.snake.some(s => s.x === nx && s.y === ny)) continue
      const dist = Math.abs(nx - this.food.x) + Math.abs(ny - this.food.y)
      if (dist < bestDist) { bestDist = dist; best = d }
    }
    this.nextDir = best
  }

  private showGameOver() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const c = this.add.container(0, 0).setDepth(20)
    c.add(this.add.rectangle(width / 2, height / 2, width, height, 0, 0.8))
    c.add(this.add.text(width / 2, height / 2 - 40, '¡Chocaste!', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#f0abfc',
      stroke: '#1e1b4b', strokeThickness: 3,
    }).setOrigin(0.5))
    c.add(this.add.text(width / 2, height / 2 - 5, `Regalos recogidos: ${this.collected} de ${this.ds.goal}`, {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '14px', color: '#c084fc',
    }).setOrigin(0.5))
    const btnY = height / 2 + 45
    const btn = this.add.graphics()
    btn.fillStyle(primary, 1)
    btn.fillRoundedRect(width / 2 - 85, btnY - 20, 170, 40, 10)
    c.add(btn)
    c.add(this.add.text(width / 2, btnY, '▶  Intentar de nuevo', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '15px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5))
    this.add.zone(width / 2, btnY, 170, 40).setDepth(21)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.scene.start('Main', { config: this.gameConfig }))
  }

  private scoreLabel(): string { return `🎁 ${this.collected} / ${this.ds.goal}` }
  private togglePause() { this.paused = !this.paused; this.pauseOverlay.setVisible(this.paused) }

  private createPauseOverlay(w: number, h: number): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(20)
    c.add([
      this.add.rectangle(w / 2, h / 2, w, h, 0, 0.7),
      this.add.text(w / 2, h / 2 - 15, '⏸  PAUSA', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '28px', fontStyle: 'bold', color: '#c4b5fd',
      }).setOrigin(0.5),
      this.add.text(w / 2, h / 2 + 25, 'Desliza o usa flechas para continuar', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px', color: '#a78bfa',
      }).setOrigin(0.5),
    ])
    return c
  }

  private generateCollectSound() {
    const mgr = this.sound as Phaser.Sound.WebAudioSoundManager
    if (!this.sound.locked && mgr.context) {
      try {
        const ctx = mgr.context
        const sr = ctx.sampleRate
        const len = sr * 0.12
        const buf = ctx.createBuffer(1, len, sr)
        const d = buf.getChannelData(0)
        for (let i = 0; i < len; i++) {
          const t = i / sr
          d[i] = (Math.sin(880 * 2 * Math.PI * t) + Math.sin(1320 * 2 * Math.PI * t) * 0.5) * Math.exp(-t * 25) * 0.2
        }
        this.cache.audio.add('snack', buf)
      } catch { /* no audio */ }
    }
  }

  private playCollectSound() {
    if (this.cache.audio.exists('snack')) {
      try { this.sound.play('snack', { volume: 0.3 }) } catch { /* ignore */ }
    }
  }
}
