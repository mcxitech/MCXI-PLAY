import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'

const DIFFICULTY_SETTINGS = {
  easy:   { goal: 8,  lives: 5, spawnMs: 1200, fallSpeed: 0.7 },
  normal: { goal: 15, lives: 3, spawnMs: 900,  fallSpeed: 1.0 },
  hard:   { goal: 20, lives: 2, spawnMs: 650,  fallSpeed: 1.3 },
}

interface FallingItem {
  container: Phaser.GameObjects.Container
  good: boolean
  speed: number
  glow: Phaser.GameObjects.Graphics
}

interface CatchParticle { x: number; y: number; vx: number; vy: number; life: number; color: number; size: number }
interface ShootingStar { x: number; y: number; vx: number; vy: number; life: number; trail: { x: number; y: number }[] }

export default class CatcherScene extends Phaser.Scene {
  private gameConfig: GameConfig = DEFAULT_CONFIG
  private basket!: Phaser.GameObjects.Container
  private items: FallingItem[] = []
  private caught = 0
  private lives = 3
  private ds = DIFFICULTY_SETTINGS.easy
  private scoreText!: Phaser.GameObjects.Text
  private livesText!: Phaser.GameObjects.Text
  private paused = false
  private pauseOverlay!: Phaser.GameObjects.Container
  private gameOver = false
  private spawnTimer!: Phaser.Time.TimerEvent
  private soundEnabled = true
  private catchSound!: Phaser.Sound.NoAudioSound | Phaser.Sound.HTML5AudioSound | Phaser.Sound.WebAudioSound
  private touchX: number | null = null
  private catchParticles: CatchParticle[] = []
  private shootingStars: ShootingStar[] = []
  private gfx!: Phaser.GameObjects.Graphics
  private combo = 0
  private comboTimer = 0
  private comboText!: Phaser.GameObjects.Text
  private bgStars: { x: number; y: number; r: number; phase: number; speed: number }[] = []
  private time2 = 0
  private shootingStarTimer = 0

  constructor() {
    super('Main')
  }

  init(data: { config?: GameConfig }) {
    if (data.config) this.gameConfig = { ...DEFAULT_CONFIG, ...data.config }
    this.ds = DIFFICULTY_SETTINGS[this.gameConfig.difficulty] ?? DIFFICULTY_SETTINGS.easy
    this.items = []
    this.caught = 0
    this.lives = this.ds.lives
    this.gameOver = false
    this.paused = false
    this.touchX = null
    this.catchParticles = []
    this.shootingStars = []
    this.combo = 0
    this.comboTimer = 0
    this.bgStars = []
    this.time2 = 0
    this.shootingStarTimer = 0
  }

  create() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)

    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0820).setOrigin(0.5)

    for (let i = 0; i < 60; i++) {
      this.bgStars.push({
        x: Math.random() * width, y: Math.random() * height,
        r: 0.3 + Math.random() * 1.8, phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 2,
      })
    }

    this.gfx = this.add.graphics().setDepth(1)
    this.basket = this.createBasket(width / 2, height - 40, primary)

    this.scoreText = this.add
      .text(16, 16, this.scoreLabel(), {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '18px', fontStyle: 'bold', color: '#f0abfc',
        stroke: '#1e1b4b', strokeThickness: 3,
      })
      .setDepth(10)

    this.livesText = this.add
      .text(width - 16, 16, this.livesLabel(), {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '18px', color: '#f0abfc',
      })
      .setOrigin(1, 0).setDepth(10)

    this.comboText = this.add
      .text(width / 2, 50, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '22px', fontStyle: 'bold', color: '#fbbf24',
        stroke: '#1e1b4b', strokeThickness: 4,
      })
      .setOrigin(0.5).setDepth(10).setAlpha(0)

    this.add
      .text(width - 16, 44, '⏸', { fontSize: '24px' })
      .setOrigin(1, 0).setDepth(10)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.togglePause())

    this.pauseOverlay = this.createPauseOverlay(width, height)
    this.pauseOverlay.setVisible(false)

    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-P', () => this.togglePause())
      this.input.keyboard.on('keydown-M', () => { this.soundEnabled = !this.soundEnabled })
    }

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.paused && !this.gameOver) this.touchX = p.x
    })
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown && !this.paused && !this.gameOver) this.touchX = p.x
    })
    this.input.on('pointerup', () => { this.touchX = null })

    this.spawnTimer = this.time.addEvent({
      delay: this.ds.spawnMs, callback: () => this.spawnItem(), loop: true,
    })

    this.generateCatchSound()
  }

  update(_time: number, delta: number) {
    if (this.paused || this.gameOver) return
    const dt = delta / 1000
    this.time2 += dt
    this.moveBasket(dt)
    this.updateItems(dt)

    this.comboTimer -= dt
    if (this.comboTimer <= 0) this.combo = 0

    this.shootingStarTimer += dt
    if (this.shootingStarTimer > 2 + Math.random() * 3) {
      this.shootingStarTimer = 0
      const { width } = this.scale
      this.shootingStars.push({
        x: Math.random() * width, y: -5,
        vx: 100 + Math.random() * 100, vy: 150 + Math.random() * 100,
        life: 1.5, trail: [],
      })
    }

    this.gfx.clear()

    for (const star of this.bgStars) {
      const twinkle = 0.15 + Math.sin(this.time2 * star.speed + star.phase) * 0.15
      this.gfx.fillStyle(0xc4b5fd, twinkle)
      this.gfx.fillCircle(star.x, star.y, star.r)
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const ss = this.shootingStars[i]!
      ss.x += ss.vx * dt; ss.y += ss.vy * dt; ss.life -= dt
      ss.trail.push({ x: ss.x, y: ss.y })
      if (ss.trail.length > 8) ss.trail.shift()
      if (ss.life <= 0) { this.shootingStars.splice(i, 1); continue }
      for (let t = 0; t < ss.trail.length; t++) {
        const tr = ss.trail[t]!
        this.gfx.fillStyle(0xffffff, (t / ss.trail.length) * 0.4)
        this.gfx.fillCircle(tr.x, tr.y, 1.5 * (t / ss.trail.length))
      }
      this.gfx.fillStyle(0xffffff, 0.8)
      this.gfx.fillCircle(ss.x, ss.y, 2)
    }

    for (let i = this.catchParticles.length - 1; i >= 0; i--) {
      const p = this.catchParticles[i]!
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; p.life -= dt
      if (p.life <= 0) { this.catchParticles.splice(i, 1); continue }
      this.gfx.fillStyle(p.color, p.life * 1.5)
      this.gfx.fillCircle(p.x, p.y, p.size * p.life)
    }
  }

  private moveBasket(dt: number) {
    const { width } = this.scale
    const speed = 350

    if (this.gameConfig.isPreview) {
      let targetX = this.basket.x
      let bestDist = Infinity
      for (const item of this.items) {
        if (!item.good) continue
        const dist = Math.abs(item.container.x - this.basket.x)
        if (dist < bestDist) { bestDist = dist; targetX = item.container.x }
      }
      this.basket.x += (targetX - this.basket.x) * 8 * dt
    } else {
      let vx = 0
      if (this.input.keyboard) {
        const cursors = this.input.keyboard.createCursorKeys()
        if (cursors.left.isDown) vx = -1
        else if (cursors.right.isDown) vx = 1
      }
      if (this.touchX !== null) {
        this.basket.x += (this.touchX - this.basket.x) * 12 * dt
      } else {
        this.basket.x += vx * speed * dt
      }
    }
    this.basket.x = Phaser.Math.Clamp(this.basket.x, 30, width - 30)
  }

  private spawnItem() {
    if (this.paused || this.gameOver) return
    const { width } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)
    const x = Phaser.Math.Between(30, width - 30)
    const good = Math.random() > 0.3

    const c = this.add.container(x, -20)
    const g = this.add.graphics()
    const glow = this.add.graphics()

    if (good) {
      const type = Math.floor(Math.random() * 3)
      if (type === 0) {
        g.fillStyle(primary, 1)
        this.fillStar(g, 0, 0, 16, 8, 5)
        g.fillStyle(0xffffff, 0.3)
        this.fillStar(g, -2, -3, 6, 3, 5)
        glow.fillStyle(primary, 0.2)
        glow.fillCircle(0, 0, 22)
      } else if (type === 1) {
        g.fillStyle(primary, 1)
        g.fillCircle(-6, -4, 7)
        g.fillCircle(6, -4, 7)
        g.fillTriangleShape(new Phaser.Geom.Triangle(-13, -2, 13, -2, 0, 14))
        g.fillStyle(0xffffff, 0.3)
        g.fillCircle(-4, -7, 3)
        glow.fillStyle(primary, 0.15)
        glow.fillCircle(0, 0, 20)
      } else {
        g.fillStyle(0xfbbf24, 1)
        g.fillCircle(0, 0, 12)
        g.fillStyle(0x1e1b4b, 1)
        g.fillCircle(-4, -3, 2)
        g.fillCircle(4, -3, 2)
        g.fillStyle(0xffffff, 0.5)
        g.fillCircle(-3, -5, 2.5)
        g.lineStyle(2, 0x1e1b4b)
        g.beginPath()
        g.arc(0, 1, 5, Phaser.Math.DegToRad(10), Phaser.Math.DegToRad(170), false)
        g.strokePath()
        glow.fillStyle(0xfbbf24, 0.15)
        glow.fillCircle(0, 0, 20)
      }
    } else {
      g.fillStyle(secondary, 0.7)
      g.fillCircle(-8, 0, 10)
      g.fillCircle(0, -4, 12)
      g.fillCircle(8, 0, 10)
      g.fillCircle(0, 4, 8)
      g.fillStyle(secondary, 0.3)
      g.fillCircle(-3, -8, 4)
    }

    c.add([glow, g])
    c.setDepth(3)

    const speed = (120 + Math.random() * 100 + this.caught * 4) * this.ds.fallSpeed
    this.items.push({ container: c, good, speed, glow })
  }

  private updateItems(dt: number) {
    const { height } = this.scale
    const basketY = this.basket.y
    const basketX = this.basket.x
    const primary = hexToNumber(this.gameConfig.primaryColor)

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i]!
      item.container.y += item.speed * dt
      item.container.angle += (item.good ? 50 : -30) * dt

      const glowPulse = 0.8 + Math.sin(this.time2 * 5 + i) * 0.2
      item.glow.setScale(glowPulse)

      if (Math.abs(item.container.x - basketX) < 38 && Math.abs(item.container.y - basketY) < 28) {
        if (item.good) {
          this.caught++
          this.combo++
          this.comboTimer = 2
          this.scoreText.setText(this.scoreLabel())
          this.playCatchSound()

          for (let j = 0; j < 8; j++) {
            const angle = Math.random() * Math.PI * 2
            const speed = 60 + Math.random() * 100
            this.catchParticles.push({
              x: item.container.x, y: item.container.y,
              vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
              life: 0.5 + Math.random() * 0.4,
              color: Math.random() > 0.4 ? primary : 0xfbbf24,
              size: 2 + Math.random() * 3,
            })
          }

          if (this.combo > 1) {
            this.comboText.setText(`x${this.combo} COMBO!`)
            this.comboText.setAlpha(1).setScale(1.3)
            this.tweens.add({ targets: this.comboText, scaleX: 1, scaleY: 1, alpha: 0, duration: 1000 })
          }

          this.tweens.add({ targets: this.basket, scaleX: 1.1, scaleY: 0.9, duration: 60, yoyo: true })

          if (this.caught >= this.ds.goal) {
            this.gameOver = true
            this.spawnTimer.destroy()
            this.cameras.main.flash(400)
            this.time.delayedCall(400, () => {
              this.scene.start('Victory', { config: this.gameConfig, victoryMessage: '¡Atrapaste todos los deseos!' })
            })
            return
          }
        } else {
          this.lives--
          this.combo = 0
          this.livesText.setText(this.livesLabel())
          this.cameras.main.shake(150, 0.006)
          this.tweens.add({
            targets: this.basket, alpha: 0.3, yoyo: true, duration: 80, repeat: 3,
            onComplete: () => this.basket.setAlpha(1),
          })
          if (this.lives <= 0) {
            this.gameOver = true
            this.spawnTimer.destroy()
            if (this.gameConfig.isPreview) {
              this.time.delayedCall(300, () => this.scene.start('Main', { config: this.gameConfig }))
            } else {
              this.showGameOver()
            }
            return
          }
        }
        item.container.destroy()
        this.items.splice(i, 1)
        continue
      }

      if (item.container.y > height + 30) {
        item.container.destroy()
        this.items.splice(i, 1)
      }
    }
  }

  private showGameOver() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const c = this.add.container(0, 0).setDepth(20)
    c.add(this.add.rectangle(width / 2, height / 2, width, height, 0, 0.8))

    const title = this.add.text(width / 2, height / 2 - 40, '¡Se acabaron las vidas!', {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '24px', fontStyle: 'bold', color: '#f0abfc',
      stroke: '#1e1b4b', strokeThickness: 3,
    }).setOrigin(0.5)
    c.add(title)

    c.add(this.add.text(width / 2, height / 2, `Atrapaste ${this.caught} de ${this.ds.goal}`, {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '14px', color: '#c084fc',
    }).setOrigin(0.5))

    const btnY = height / 2 + 50
    const btn = this.add.graphics()
    btn.fillStyle(primary, 1)
    btn.fillRoundedRect(width / 2 - 85, btnY - 20, 170, 40, 10)
    c.add(btn)
    c.add(this.add.text(width / 2, btnY, '▶  Intentar de nuevo', {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '15px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5))
    this.add.zone(width / 2, btnY, 170, 40).setDepth(21)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.scene.start('Main', { config: this.gameConfig }))
  }

  private createBasket(x: number, y: number, color: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y)
    const g = this.add.graphics()
    g.fillStyle(color, 0.3)
    g.fillEllipse(0, 2, 70, 14)
    g.fillStyle(color, 1)
    g.fillRoundedRect(-30, -12, 60, 24, 8)
    g.lineStyle(2, 0xffffff, 0.2)
    g.strokeRoundedRect(-30, -12, 60, 24, 8)
    g.fillStyle(color, 0.8)
    g.fillTriangleShape(new Phaser.Geom.Triangle(-24, -12, 24, -12, 0, -26))
    g.fillStyle(0xffffff, 0.15)
    g.fillRoundedRect(-26, -10, 52, 8, 4)
    c.add(g)
    c.setDepth(5)
    return c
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

  private togglePause() {
    this.paused = !this.paused
    this.pauseOverlay.setVisible(this.paused)
    this.spawnTimer.paused = this.paused
  }

  private createPauseOverlay(w: number, h: number): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(20)
    c.add([
      this.add.rectangle(w / 2, h / 2, w, h, 0, 0.7),
      this.add.text(w / 2, h / 2 - 15, '⏸  PAUSA', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '28px', fontStyle: 'bold', color: '#c4b5fd',
      }).setOrigin(0.5),
      this.add.text(w / 2, h / 2 + 25, 'Presiona P o toca ⏸ para continuar', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px', color: '#a78bfa',
      }).setOrigin(0.5),
    ])
    return c
  }

  private scoreLabel(): string { return `⭐ ${this.caught} / ${this.ds.goal}` }
  private livesLabel(): string { return '❤️'.repeat(this.lives) }

  private generateCatchSound() {
    const mgr = this.sound as Phaser.Sound.WebAudioSoundManager
    if (!this.sound.locked && mgr.context) {
      try {
        const ctx = mgr.context
        const sr = ctx.sampleRate
        const len = sr * 0.12
        const buffer = ctx.createBuffer(1, len, sr)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < len; i++) {
          const t = i / sr
          data[i] = (Math.sin(1046 * 2 * Math.PI * t) + Math.sin(1568 * 2 * Math.PI * t) * 0.4) * Math.exp(-t * 25) * 0.25
        }
        this.cache.audio.add('catch', buffer)
        this.catchSound = this.sound.add('catch', { volume: 0.4 })
      } catch { /* no audio */ }
    }
  }

  private playCatchSound() {
    if (this.soundEnabled && this.catchSound) {
      try { this.catchSound.play() } catch { /* ignore */ }
    }
  }
}
