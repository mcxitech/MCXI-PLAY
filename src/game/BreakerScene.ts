import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'

const COLS = 8
const DIFFICULTY_SETTINGS = {
  easy:   { rows: 3, lives: 5, ballSpeed: 0.8 },
  normal: { rows: 5, lives: 3, ballSpeed: 1.0 },
  hard:   { rows: 7, lives: 2, ballSpeed: 1.2 },
}
const BRICK_W = 44
const BRICK_H = 16
const BRICK_GAP = 4
const PADDLE_W = 70
const BALL_R = 6

interface Brick { x: number; y: number; w: number; h: number; alive: boolean; color: number }
interface BrickParticle { x: number; y: number; vx: number; vy: number; life: number; color: number; size: number }
interface BallTrail { x: number; y: number; alpha: number }

export default class BreakerScene extends Phaser.Scene {
  private gameConfig: GameConfig = DEFAULT_CONFIG
  private paddle!: Phaser.GameObjects.Container
  private ball!: { x: number; y: number; vx: number; vy: number }
  private bricks: Brick[] = []
  private bricksAlive = 0
  private launched = false
  private gameOver = false
  private paused = false
  private pauseOverlay!: Phaser.GameObjects.Container
  private lives = 3
  private livesText!: Phaser.GameObjects.Text
  private gfx!: Phaser.GameObjects.Graphics
  private touchX: number | null = null
  private soundEnabled = true
  private brickParticles: BrickParticle[] = []
  private ballTrail: BallTrail[] = []
  private bgStars: { x: number; y: number; r: number; phase: number; speed: number }[] = []
  private time2 = 0
  private ds = DIFFICULTY_SETTINGS.easy

  constructor() {
    super('Main')
  }

  init(data: { config?: GameConfig }) {
    if (data.config) this.gameConfig = { ...DEFAULT_CONFIG, ...data.config }
    this.ds = DIFFICULTY_SETTINGS[this.gameConfig.difficulty] ?? DIFFICULTY_SETTINGS.easy
    this.bricks = []
    this.bricksAlive = 0
    this.launched = false
    this.gameOver = false
    this.paused = false
    this.lives = this.ds.lives
    this.touchX = null
    this.brickParticles = []
    this.ballTrail = []
    this.bgStars = []
    this.time2 = 0
  }

  create() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)

    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0820).setOrigin(0.5)

    for (let i = 0; i < 40; i++) {
      this.bgStars.push({
        x: Math.random() * width, y: Math.random() * height,
        r: 0.3 + Math.random() * 1.5, phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 2,
      })
    }

    const pg = this.add.graphics()
    pg.fillStyle(primary, 0.2)
    pg.fillRoundedRect(-PADDLE_W / 2 - 4, -10, PADDLE_W + 8, 18, 6)
    pg.fillStyle(primary, 1)
    pg.fillRoundedRect(-PADDLE_W / 2, -7, PADDLE_W, 14, 5)
    pg.fillStyle(0xffffff, 0.2)
    pg.fillRoundedRect(-PADDLE_W / 2 + 4, -6, PADDLE_W - 8, 5, 3)
    this.paddle = this.add.container(width / 2, height - 40)
    this.paddle.add(pg)
    this.paddle.setDepth(5)

    const gridW = COLS * BRICK_W + (COLS - 1) * BRICK_GAP
    const startX = (width - gridW) / 2
    const startY = 80
    const rowColors = [primary, secondary, 0xf472b6, 0xa78bfa, 0x34d399]

    for (let r = 0; r < this.ds.rows; r++) {
      for (let c = 0; c < COLS; c++) {
        const bx = startX + c * (BRICK_W + BRICK_GAP)
        const by = startY + r * (BRICK_H + BRICK_GAP)
        this.bricks.push({ x: bx, y: by, w: BRICK_W, h: BRICK_H, alive: true, color: rowColors[r]! })
        this.bricksAlive++
      }
    }

    this.ball = { x: width / 2, y: height - 55, vx: 0, vy: 0 }
    this.gfx = this.add.graphics().setDepth(6)

    this.livesText = this.add.text(16, 16, this.livesLabel(), {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '18px', color: '#f0abfc',
      stroke: '#1e1b4b', strokeThickness: 3,
    }).setDepth(10)

    this.add.text(width - 16, 16, '⏸', { fontSize: '24px' })
      .setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.togglePause())

    this.pauseOverlay = this.createPauseOverlay(width, height)
    this.pauseOverlay.setVisible(false)

    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-P', () => this.togglePause())
      this.input.keyboard.on('keydown-SPACE', () => this.launch())
    }

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.launched) this.launch()
      this.touchX = p.x
    })
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown) this.touchX = p.x
    })
    this.input.on('pointerup', () => { this.touchX = null })

    this.add.text(width / 2, height - 15, 'Espacio o toca para lanzar', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '12px', color: '#4338ca',
    }).setOrigin(0.5)

    this.generateSound()
    this.drawAll()
  }

  update(_time: number, delta: number) {
    if (this.paused || this.gameOver) return
    const dt = delta / 1000
    this.time2 += dt

    if (this.gameConfig.isPreview) {
      if (!this.launched) this.launch()
      this.paddle.x += (this.ball.x - this.paddle.x) * 10 * dt
      this.paddle.x = Phaser.Math.Clamp(this.paddle.x, PADDLE_W / 2, this.scale.width - PADDLE_W / 2)
    } else {
      this.movePaddle(dt)
    }

    if (this.launched) {
      this.moveBall(dt)
      this.ballTrail.push({ x: this.ball.x, y: this.ball.y, alpha: 0.5 })
      if (this.ballTrail.length > 10) this.ballTrail.shift()
    } else {
      this.ball.x = this.paddle.x
      this.ball.y = this.paddle.y - 15
      this.ballTrail = []
    }
    this.drawAll()
  }

  private launch() {
    if (this.launched || this.gameOver) return
    this.launched = true
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.6
    const spd = 300 * this.ds.ballSpeed
    this.ball.vx = Math.cos(angle) * spd
    this.ball.vy = Math.sin(angle) * spd
  }

  private movePaddle(dt: number) {
    const { width } = this.scale
    const speed = 400
    let vx = 0
    if (this.input.keyboard) {
      const k = this.input.keyboard.createCursorKeys()
      if (k.left.isDown) vx = -1
      else if (k.right.isDown) vx = 1
    }
    if (this.touchX !== null) {
      this.paddle.x += (this.touchX - this.paddle.x) * 12 * dt
    } else {
      this.paddle.x += vx * speed * dt
    }
    this.paddle.x = Phaser.Math.Clamp(this.paddle.x, PADDLE_W / 2, width - PADDLE_W / 2)
  }

  private moveBall(dt: number) {
    const { width, height } = this.scale
    this.ball.x += this.ball.vx * dt
    this.ball.y += this.ball.vy * dt

    if (this.ball.x - BALL_R < 0) { this.ball.x = BALL_R; this.ball.vx = Math.abs(this.ball.vx) }
    if (this.ball.x + BALL_R > width) { this.ball.x = width - BALL_R; this.ball.vx = -Math.abs(this.ball.vx) }
    if (this.ball.y - BALL_R < 0) { this.ball.y = BALL_R; this.ball.vy = Math.abs(this.ball.vy) }

    if (this.ball.y + BALL_R > height) {
      this.lives--
      this.livesText.setText(this.livesLabel())
      this.cameras.main.shake(100, 0.005)
      if (this.lives <= 0) {
        if (this.gameConfig.isPreview) {
          this.scene.start('Main', { config: this.gameConfig })
          return
        }
        this.gameOver = true
        this.showGameOver()
        return
      }
      this.launched = false
      this.ball.vx = 0
      this.ball.vy = 0
      return
    }

    const px = this.paddle.x
    const py = this.paddle.y
    if (this.ball.vy > 0 && this.ball.y + BALL_R >= py - 7 && this.ball.y + BALL_R <= py + 7
        && this.ball.x >= px - PADDLE_W / 2 && this.ball.x <= px + PADDLE_W / 2) {
      this.ball.vy = -Math.abs(this.ball.vy) * 1.02
      const off = (this.ball.x - px) / (PADDLE_W / 2)
      this.ball.vx += off * 100
      this.playSound()
    }

    for (const b of this.bricks) {
      if (!b.alive) continue
      if (this.ball.x + BALL_R > b.x && this.ball.x - BALL_R < b.x + b.w
          && this.ball.y + BALL_R > b.y && this.ball.y - BALL_R < b.y + b.h) {
        b.alive = false
        this.bricksAlive--
        this.playSound()

        for (let i = 0; i < 6; i++) {
          const angle = Math.random() * Math.PI * 2
          const speed = 50 + Math.random() * 100
          this.brickParticles.push({
            x: b.x + b.w / 2, y: b.y + b.h / 2,
            vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
            life: 0.4 + Math.random() * 0.3,
            color: b.color, size: 2 + Math.random() * 3,
          })
        }

        const overlapLeft = this.ball.x + BALL_R - b.x
        const overlapRight = b.x + b.w - (this.ball.x - BALL_R)
        const overlapTop = this.ball.y + BALL_R - b.y
        const overlapBottom = b.y + b.h - (this.ball.y - BALL_R)
        const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom)
        if (minOverlap === overlapLeft || minOverlap === overlapRight) this.ball.vx = -this.ball.vx
        else this.ball.vy = -this.ball.vy

        if (this.bricksAlive <= 0) {
          this.gameOver = true
          this.cameras.main.flash(400)
          this.time.delayedCall(400, () => {
            this.scene.start('Victory', { config: this.gameConfig, victoryMessage: '¡Rompiste todos los bloques!' })
          })
          return
        }
        break
      }
    }
  }

  private drawAll() {
    this.gfx.clear()

    for (const star of this.bgStars) {
      const twinkle = 0.1 + Math.sin(this.time2 * star.speed + star.phase) * 0.1
      this.gfx.fillStyle(0xc4b5fd, twinkle)
      this.gfx.fillCircle(star.x, star.y, star.r)
    }

    for (const b of this.bricks) {
      if (!b.alive) continue
      this.gfx.fillStyle(b.color, 1)
      this.gfx.fillRoundedRect(b.x, b.y, b.w, b.h, 4)
      this.gfx.fillStyle(0xffffff, 0.2)
      this.gfx.fillRoundedRect(b.x + 2, b.y + 1, b.w - 4, b.h / 2 - 1, 3)
      this.gfx.lineStyle(1, 0xffffff, 0.1)
      this.gfx.strokeRoundedRect(b.x, b.y, b.w, b.h, 4)
    }

    for (let i = 0; i < this.ballTrail.length; i++) {
      const t = this.ballTrail[i]!
      t.alpha -= 0.05
      if (t.alpha > 0) {
        const size = (i / this.ballTrail.length) * BALL_R * 0.8
        this.gfx.fillStyle(0xffffff, t.alpha * 0.4)
        this.gfx.fillCircle(t.x, t.y, size)
      }
    }

    this.gfx.fillStyle(0xffffff, 0.2)
    this.gfx.fillCircle(this.ball.x, this.ball.y, BALL_R + 3)
    this.gfx.fillStyle(0xffffff, 1)
    this.gfx.fillCircle(this.ball.x, this.ball.y, BALL_R)
    this.gfx.fillStyle(0xffffff, 0.4)
    this.gfx.fillCircle(this.ball.x - 2, this.ball.y - 2, 2)

    const dt = 1 / 60
    for (let i = this.brickParticles.length - 1; i >= 0; i--) {
      const p = this.brickParticles[i]!
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt
      if (p.life <= 0) { this.brickParticles.splice(i, 1); continue }
      this.gfx.fillStyle(p.color, p.life * 2)
      this.gfx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size * 0.6)
    }
  }

  private showGameOver() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const c = this.add.container(0, 0).setDepth(20)
    c.add(this.add.rectangle(width / 2, height / 2, width, height, 0, 0.8))
    c.add(this.add.text(width / 2, height / 2 - 40, '¡Se acabaron las vidas!', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '24px', fontStyle: 'bold', color: '#f0abfc',
      stroke: '#1e1b4b', strokeThickness: 3,
    }).setOrigin(0.5))
    c.add(this.add.text(width / 2, height / 2 - 5, `Bloques restantes: ${this.bricksAlive}`, {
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

  private livesLabel(): string { return '❤️'.repeat(this.lives) }
  private togglePause() { this.paused = !this.paused; this.pauseOverlay.setVisible(this.paused) }

  private createPauseOverlay(w: number, h: number): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(20)
    c.add([
      this.add.rectangle(w / 2, h / 2, w, h, 0, 0.7),
      this.add.text(w / 2, h / 2 - 15, '⏸  PAUSA', {
        fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '28px', fontStyle: 'bold', color: '#c4b5fd',
      }).setOrigin(0.5),
      this.add.text(w / 2, h / 2 + 25, 'Presiona P o toca ⏸ para continuar', {
        fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '14px', color: '#a78bfa',
      }).setOrigin(0.5),
    ])
    return c
  }

  private generateSound() {
    const mgr = this.sound as Phaser.Sound.WebAudioSoundManager
    if (!this.sound.locked && mgr.context) {
      try {
        const ctx = mgr.context
        const sr = ctx.sampleRate
        const len = sr * 0.08
        const buf = ctx.createBuffer(1, len, sr)
        const d = buf.getChannelData(0)
        for (let i = 0; i < len; i++) {
          const t = i / sr
          d[i] = (Math.sin(587 * 2 * Math.PI * t) + Math.sin(880 * 2 * Math.PI * t) * 0.3) * Math.exp(-t * 30) * 0.2
        }
        this.cache.audio.add('hit', buf)
      } catch { /* no audio */ }
    }
  }

  private playSound() {
    if (this.soundEnabled && this.cache.audio.exists('hit')) {
      try { this.sound.play('hit', { volume: 0.3 }) } catch { /* ignore */ }
    }
  }
}
