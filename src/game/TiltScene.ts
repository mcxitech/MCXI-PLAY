import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'

const BALL_R = 12
const STAR_R = 10
const DIFFICULTY_SETTINGS = {
  easy:   { stars: 5 },
  normal: { stars: 10 },
  hard:   { stars: 15 },
}
const WALL_T = 8

interface Star { x: number; y: number; alive: boolean }
interface Wall { x: number; y: number; w: number; h: number }
interface CollectParticle { x: number; y: number; vx: number; vy: number; life: number; color: number; size: number }
interface BallTrailDot { x: number; y: number; alpha: number }

export default class TiltScene extends Phaser.Scene {
  private gameConfig: GameConfig = DEFAULT_CONFIG
  private ballX = 0
  private ballY = 0
  private velX = 0
  private velY = 0
  private stars: Star[] = []
  private walls: Wall[] = []
  private collected = 0
  private gameOver = false
  private paused = false
  private pauseOverlay!: Phaser.GameObjects.Container
  private scoreText!: Phaser.GameObjects.Text
  private gfx!: Phaser.GameObjects.Graphics
  private tiltX = 0
  private tiltY = 0
  private hasGyro = false
  private noGyroText: Phaser.GameObjects.Text | null = null
  private orientationHandler: ((e: DeviceOrientationEvent) => void) | null = null
  private fallbackActive = false
  private collectParticles: CollectParticle[] = []
  private ballTrail: BallTrailDot[] = []
  private bgStars: { x: number; y: number; r: number; phase: number; speed: number }[] = []
  private time2 = 0
  private totalStars = 10

  constructor() {
    super('Main')
  }

  init(data: { config?: GameConfig }) {
    if (data.config) this.gameConfig = { ...DEFAULT_CONFIG, ...data.config }
    this.totalStars = (DIFFICULTY_SETTINGS[this.gameConfig.difficulty] ?? DIFFICULTY_SETTINGS.easy).stars
    this.stars = []
    this.walls = []
    this.collected = 0
    this.gameOver = false
    this.paused = false
    this.velX = 0
    this.velY = 0
    this.tiltX = 0
    this.tiltY = 0
    this.hasGyro = false
    this.fallbackActive = false
    this.collectParticles = []
    this.ballTrail = []
    this.bgStars = []
    this.time2 = 0
  }

  create() {
    const { width, height } = this.scale
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0820).setOrigin(0.5)

    for (let i = 0; i < 40; i++) {
      this.bgStars.push({
        x: Math.random() * width, y: Math.random() * height,
        r: 0.3 + Math.random() * 1.2, phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 2,
      })
    }

    this.ballX = width / 2
    this.ballY = height - 60

    this.buildMaze(width, height)
    this.placeStars(width, height)

    this.gfx = this.add.graphics().setDepth(5)
    this.scoreText = this.add.text(16, 16, this.scoreLabel(), {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '18px', fontStyle: 'bold',
      color: '#f0abfc', stroke: '#1e1b4b', strokeThickness: 3,
    }).setDepth(10)

    this.add.text(width / 2, 45, `¡${this.gameConfig.recipientName}, inclina el teléfono!`, {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '14px', fontStyle: 'bold',
      color: '#e9d5ff', align: 'center', wordWrap: { width: width - 40 },
      stroke: '#1e1b4b', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(10)

    this.add.text(width - 16, 16, '⏸', { fontSize: '24px' })
      .setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.togglePause())

    this.pauseOverlay = this.createPauseOverlay(width, height)
    this.pauseOverlay.setVisible(false)

    if (!this.gameConfig.isPreview) this.requestGyro()
    else this.enableFallback('Vista previa: arrastra la esfera para moverla')
    this.events.once('shutdown', this.cleanup, this)
    this.draw()
  }

  private requestGyro() {
    const doe = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
    if (typeof doe.requestPermission === 'function') {
      this.add.text(this.scale.width / 2, this.scale.height / 2, 'Toca para activar\nel giroscopio', {
        fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '18px', fontStyle: 'bold',
        color: '#f0abfc', align: 'center',
      }).setOrigin(0.5).setDepth(30).setInteractive({ useHandCursor: true })
        .on('pointerdown', async (_p: Phaser.Input.Pointer, _x: number, _y: number, event: { stopPropagation: () => void }) => {
          event.stopPropagation()
          try {
            const perm = await doe.requestPermission!()
            if (perm === 'granted') this.bindOrientation()
            else this.enableFallback('Puedes jugar arrastrando la esfera')
          } catch { this.enableFallback('Puedes jugar arrastrando la esfera') }
        })
    } else {
      this.bindOrientation()
    }
  }

  private bindOrientation() {
    this.orientationHandler = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        this.hasGyro = true
        this.tiltX = Phaser.Math.Clamp(e.gamma / 30, -1, 1)
        this.tiltY = Phaser.Math.Clamp((e.beta - 40) / 30, -1, 1)
        if (this.noGyroText) { this.noGyroText.destroy(); this.noGyroText = null }
      }
    }
    window.addEventListener('deviceorientation', this.orientationHandler)

    this.time.delayedCall(2000, () => {
      if (!this.hasGyro && !this.noGyroText) {
        this.noGyroText = this.add.text(this.scale.width / 2, this.scale.height - 25,
          'Giroscopio no detectado.\nAbre este juego en un teléfono.', {
            fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '11px', color: '#ef4444', align: 'center',
          }).setOrigin(0.5).setDepth(10)
      }
    })
    this.time.delayedCall(2100, () => {
      if (!this.hasGyro) this.enableFallback('Giroscopio no disponible: arrastra la esfera para jugar')
    })
  }

  private enableFallback(message: string) {
    if (this.fallbackActive) return
    this.fallbackActive = true
    this.noGyroText?.destroy()
    this.noGyroText = this.add.text(this.scale.width / 2, this.scale.height - 25, message, {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '12px', color: '#e9d5ff', align: 'center',
    }).setOrigin(0.5).setDepth(10)
    this.input.on('pointermove', this.handleFallbackPointer, this)
  }

  private handleFallbackPointer(pointer: Phaser.Input.Pointer) {
    if (!this.fallbackActive || !pointer.isDown || this.paused || this.gameOver) return
    const dx = pointer.x - this.ballX
    const dy = pointer.y - this.ballY
    const distance = Math.sqrt(dx * dx + dy * dy) || 1
    this.tiltX = Phaser.Math.Clamp(dx / distance * 1.2, -1, 1)
    this.tiltY = Phaser.Math.Clamp(dy / distance * 1.2, -1, 1)
  }

  update(_time: number, delta: number) {
    if (this.paused || this.gameOver) return
    const dt = delta / 1000
    this.time2 += dt

    if (this.gameConfig.isPreview) {
      const target = this.stars.find(s => s.alive)
      if (target) {
        const dx = target.x - this.ballX
        const dy = target.y - this.ballY
        const dist = Math.sqrt(dx * dx + dy * dy) || 1
        this.tiltX = Phaser.Math.Clamp(dx / dist * 1.2, -1, 1)
        this.tiltY = Phaser.Math.Clamp(dy / dist * 1.2, -1, 1)
      }
    }

    const accel = 600
    const friction = 0.92
    const maxVel = 300

    this.velX += this.tiltX * accel * dt
    this.velY += this.tiltY * accel * dt
    this.velX *= friction
    this.velY *= friction
    this.velX = Phaser.Math.Clamp(this.velX, -maxVel, maxVel)
    this.velY = Phaser.Math.Clamp(this.velY, -maxVel, maxVel)

    let nx = this.ballX + this.velX * dt
    let ny = this.ballY + this.velY * dt

    const { width, height } = this.scale
    if (nx - BALL_R < 0) { nx = BALL_R; this.velX = 0 }
    if (nx + BALL_R > width) { nx = width - BALL_R; this.velX = 0 }
    if (ny - BALL_R < 0) { ny = BALL_R; this.velY = 0 }
    if (ny + BALL_R > height) { ny = height - BALL_R; this.velY = 0 }

    for (const w of this.walls) {
      if (nx + BALL_R > w.x && nx - BALL_R < w.x + w.w &&
          ny + BALL_R > w.y && ny - BALL_R < w.y + w.h) {
        const overlapL = nx + BALL_R - w.x
        const overlapR = w.x + w.w - (nx - BALL_R)
        const overlapT = ny + BALL_R - w.y
        const overlapB = w.y + w.h - (ny - BALL_R)
        const min = Math.min(overlapL, overlapR, overlapT, overlapB)
        if (min === overlapL) { nx = w.x - BALL_R; this.velX = 0 }
        else if (min === overlapR) { nx = w.x + w.w + BALL_R; this.velX = 0 }
        else if (min === overlapT) { ny = w.y - BALL_R; this.velY = 0 }
        else { ny = w.y + w.h + BALL_R; this.velY = 0 }
      }
    }

    this.ballX = nx
    this.ballY = ny

    this.ballTrail.push({ x: nx, y: ny, alpha: 0.5 })
    if (this.ballTrail.length > 12) this.ballTrail.shift()

    const primary = hexToNumber(this.gameConfig.primaryColor)

    for (const s of this.stars) {
      if (!s.alive) continue
      const dist = Phaser.Math.Distance.Between(this.ballX, this.ballY, s.x, s.y)
      if (dist < BALL_R + STAR_R) {
        s.alive = false
        this.collected++
        this.scoreText.setText(this.scoreLabel())

        for (let i = 0; i < 8; i++) {
          const angle = Math.random() * Math.PI * 2
          const speed = 50 + Math.random() * 80
          this.collectParticles.push({
            x: s.x, y: s.y,
            vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
            life: 0.5 + Math.random() * 0.3,
            color: Math.random() > 0.5 ? primary : 0xfbbf24,
            size: 2 + Math.random() * 3,
          })
        }

        if (this.collected >= this.totalStars) {
          this.gameOver = true
          this.cameras.main.flash(400)
          this.time.delayedCall(400, () => {
            this.scene.start('Victory', {
              config: this.gameConfig,
              victoryMessage: '¡Recogiste todas las estrellas!',
            })
          })
          return
        }
      }
    }

    this.draw()
  }

  private buildMaze(w: number, h: number) {
    const walls: Wall[] = [
      { x: 80, y: 120, w: 240, h: WALL_T },
      { x: 0, y: 200, w: 160, h: WALL_T },
      { x: 240, y: 200, w: 160, h: WALL_T },
      { x: 100, y: 280, w: 200, h: WALL_T },
      { x: 0, y: 360, w: 180, h: WALL_T },
      { x: 220, y: 360, w: 180, h: WALL_T },
      { x: 60, y: 440, w: 280, h: WALL_T },
      { x: 160, y: 160, w: WALL_T, h: 80 },
      { x: 280, y: 240, w: WALL_T, h: 80 },
      { x: 100, y: 320, w: WALL_T, h: 80 },
    ]
    for (const wall of walls) {
      if (wall.x + wall.w <= w && wall.y + wall.h <= h) {
        this.walls.push(wall)
      }
    }
  }

  private placeStars(w: number, h: number) {
    const positions = [
      { x: 40, y: 90 }, { x: 360, y: 90 },
      { x: 200, y: 160 }, { x: 60, y: 240 },
      { x: 340, y: 240 }, { x: 200, y: 320 },
      { x: 60, y: 400 }, { x: 340, y: 400 },
      { x: 200, y: 480 }, { x: 100, y: 540 },
    ]
    const limited = positions.slice(0, this.totalStars)
    for (const p of limited) {
      if (p.x < w && p.y < h) {
        this.stars.push({ x: p.x, y: p.y, alive: true })
      }
    }
  }

  private draw() {
    this.gfx.clear()
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)

    for (const star of this.bgStars) {
      const twinkle = 0.08 + Math.sin(this.time2 * star.speed + star.phase) * 0.08
      this.gfx.fillStyle(0xc4b5fd, twinkle)
      this.gfx.fillCircle(star.x, star.y, star.r)
    }

    for (const w of this.walls) {
      this.gfx.fillStyle(0x1e1145, 0.9)
      this.gfx.fillRoundedRect(w.x, w.y, w.w, w.h, 3)
      this.gfx.lineStyle(1, 0x4338ca, 0.6)
      this.gfx.strokeRoundedRect(w.x, w.y, w.w, w.h, 3)

      this.gfx.fillStyle(0x6366f1, 0.1)
      if (w.w > w.h) {
        this.gfx.fillRect(w.x, w.y - 3, w.w, 3)
        this.gfx.fillRect(w.x, w.y + w.h, w.w, 3)
      } else {
        this.gfx.fillRect(w.x - 3, w.y, 3, w.h)
        this.gfx.fillRect(w.x + w.w, w.y, 3, w.h)
      }
    }

    for (const s of this.stars) {
      if (!s.alive) continue
      const pulse = 0.9 + Math.sin(this.time2 * 4 + s.x * 0.1) * 0.1
      this.gfx.fillStyle(secondary, 0.15)
      this.gfx.fillCircle(s.x, s.y, STAR_R * 1.8 * pulse)
      this.gfx.fillStyle(secondary, 1)
      this.fillStar(this.gfx, s.x, s.y, STAR_R * pulse, STAR_R * 0.5 * pulse, 5)
      this.gfx.fillStyle(0xffffff, 0.3)
      this.fillStar(this.gfx, s.x - 2, s.y - 3, STAR_R * 0.4, STAR_R * 0.2, 5)
    }

    for (let i = 0; i < this.ballTrail.length; i++) {
      const t = this.ballTrail[i]!
      t.alpha -= 0.04
      if (t.alpha > 0) {
        const size = (i / this.ballTrail.length) * BALL_R * 0.7
        this.gfx.fillStyle(primary, t.alpha * 0.3)
        this.gfx.fillCircle(t.x, t.y, size)
      }
    }

    this.gfx.fillStyle(primary, 0.15)
    this.gfx.fillCircle(this.ballX, this.ballY, BALL_R + 6)
    this.gfx.fillStyle(primary, 1)
    this.gfx.fillCircle(this.ballX, this.ballY, BALL_R)
    this.gfx.fillStyle(0xffffff, 0.5)
    this.gfx.fillCircle(this.ballX - 3, this.ballY - 3, 4)
    this.gfx.fillStyle(0xffffff, 0.2)
    this.gfx.fillCircle(this.ballX + 2, this.ballY + 2, 2)

    const dt = 1 / 60
    for (let i = this.collectParticles.length - 1; i >= 0; i--) {
      const p = this.collectParticles[i]!
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 150 * dt; p.life -= dt
      if (p.life <= 0) { this.collectParticles.splice(i, 1); continue }
      this.gfx.fillStyle(p.color, p.life * 1.5)
      this.gfx.fillCircle(p.x, p.y, p.size * p.life)
    }
  }

  private fillStar(g: Phaser.GameObjects.Graphics, cx: number, cy: number, outer: number, inner: number, points: number) {
    const pts: Phaser.Math.Vector2[] = []
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner
      const a = (i * Math.PI) / points - Math.PI / 2
      pts.push(new Phaser.Math.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r))
    }
    g.fillPoints(pts, true)
  }

  private scoreLabel(): string { return `⭐ ${this.collected} / ${this.totalStars}` }
  private togglePause() { this.paused = !this.paused; this.pauseOverlay.setVisible(this.paused) }

  private createPauseOverlay(w: number, h: number): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(20)
    c.add([
      this.add.rectangle(w / 2, h / 2, w, h, 0, 0.7),
      this.add.text(w / 2, h / 2 - 15, '⏸  PAUSA', {
        fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '28px', fontStyle: 'bold', color: '#c4b5fd',
      }).setOrigin(0.5),
      this.add.text(w / 2, h / 2 + 25, 'Toca ⏸ para continuar', {
        fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '14px', color: '#a78bfa',
      }).setOrigin(0.5),
    ])
    return c
  }

  private cleanup() {
    if (this.orientationHandler) {
      window.removeEventListener('deviceorientation', this.orientationHandler)
      this.orientationHandler = null
    }
    this.input.off('pointermove', this.handleFallbackPointer, this)
  }

  destroy() { this.cleanup() }
}
