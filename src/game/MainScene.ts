import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'
import { addPreviewWatermark } from './edition'

const DIFFICULTY_SETTINGS = {
  easy:   { hearts: 5,  obstacles: 1, obstacleSpeed: 0.6, playerSpeed: 340 },
  normal: { hearts: 10, obstacles: 3, obstacleSpeed: 1.0, playerSpeed: 300 },
  hard:   { hearts: 15, obstacles: 5, obstacleSpeed: 1.4, playerSpeed: 280 },
}

interface TrailDot { x: number; y: number; alpha: number }
interface CollectParticle { x: number; y: number; vx: number; vy: number; life: number; color: number; size: number }

export default class MainScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private hearts: Phaser.GameObjects.Container[] = []
  private obstacles: Phaser.GameObjects.Container[] = []
  private collected = 0
  private scoreText!: Phaser.GameObjects.Text
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  private paused = false
  private pauseOverlay!: Phaser.GameObjects.Container
  private gameConfig: GameConfig = DEFAULT_CONFIG
  private playerSpeed = 300
  private ds = DIFFICULTY_SETTINGS.easy
  private touchPointer: Phaser.Input.Pointer | null = null
  private gameOver = false
  private soundEnabled = true
  private collectSound!: Phaser.Sound.NoAudioSound | Phaser.Sound.HTML5AudioSound | Phaser.Sound.WebAudioSound
  private trail: TrailDot[] = []
  private collectParticles: CollectParticle[] = []
  private gfx!: Phaser.GameObjects.Graphics
  private combo = 0
  private comboTimer = 0
  private comboText!: Phaser.GameObjects.Text
  private bgStars: { x: number; y: number; r: number; phase: number; speed: number }[] = []
  private time2 = 0
  private playerGlow!: Phaser.GameObjects.Graphics

  constructor() {
    super('Main')
  }

  init(data: { config?: GameConfig }) {
    if (data.config) this.gameConfig = { ...DEFAULT_CONFIG, ...data.config }
    this.ds = DIFFICULTY_SETTINGS[this.gameConfig.difficulty] ?? DIFFICULTY_SETTINGS.easy
    this.playerSpeed = this.ds.playerSpeed
    this.collected = 0
    this.gameOver = false
    this.paused = false
    this.hearts = []
    this.obstacles = []
    this.trail = []
    this.collectParticles = []
    this.combo = 0
    this.comboTimer = 0
    this.bgStars = []
    this.time2 = 0
  }

  create() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)

    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0820).setOrigin(0.5)

    for (let i = 0; i < 50; i++) {
      this.bgStars.push({
        x: Math.random() * width, y: Math.random() * height,
        r: 0.3 + Math.random() * 1.8, phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 2,
      })
    }

    this.gfx = this.add.graphics().setDepth(1)

    this.player = this.createPlayer(width / 2, height - 60, primary)
    this.playerGlow = this.add.graphics().setDepth(4)
    this.spawnHearts(width, height, primary)
    this.spawnObstacles(width, height, secondary)
    addPreviewWatermark(this)

    this.scoreText = this.add
      .text(16, 16, this.scoreLabel(), {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f0abfc',
        stroke: '#1e1b4b',
        strokeThickness: 3,
      })
      .setDepth(10)

    this.comboText = this.add
      .text(width / 2, 50, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#fbbf24',
        stroke: '#1e1b4b',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0)

    this.add
      .text(width - 16, 16, '⏸', { fontSize: '24px' })
      .setOrigin(1, 0).setDepth(10)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.togglePause())

    this.pauseOverlay = this.createPauseOverlay(width, height)
    this.pauseOverlay.setVisible(false)

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys()
      this.input.keyboard.on('keydown-P', () => this.togglePause())
      this.input.keyboard.on('keydown-M', () => { this.soundEnabled = !this.soundEnabled })
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.paused || this.gameOver) return
      this.touchPointer = pointer
    })
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown && !this.paused && !this.gameOver) this.touchPointer = pointer
    })
    this.input.on('pointerup', () => { this.touchPointer = null })

    this.generateCollectSound()
  }

  update(_time: number, delta: number) {
    if (this.paused || this.gameOver) return
    const dt = delta / 1000
    this.time2 += dt

    this.movePlayer(dt)
    this.checkCollisions()
    this.moveObstacles(dt)

    this.comboTimer -= dt
    if (this.comboTimer <= 0) this.combo = 0

    this.trail.push({ x: this.player.x, y: this.player.y, alpha: 0.6 })
    if (this.trail.length > 15) this.trail.shift()

    this.gfx.clear()

    for (const star of this.bgStars) {
      const twinkle = 0.15 + Math.sin(this.time2 * star.speed + star.phase) * 0.15
      this.gfx.fillStyle(0xc4b5fd, twinkle)
      this.gfx.fillCircle(star.x, star.y, star.r)
    }

    const primary = hexToNumber(this.gameConfig.primaryColor)
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i]!
      t.alpha -= dt * 3
      if (t.alpha > 0) {
        const size = (i / this.trail.length) * 8
        this.gfx.fillStyle(primary, t.alpha * 0.3)
        this.gfx.fillCircle(t.x, t.y, size)
      }
    }

    for (let i = this.collectParticles.length - 1; i >= 0; i--) {
      const p = this.collectParticles[i]!
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy += 200 * dt
      p.life -= dt
      if (p.life <= 0) { this.collectParticles.splice(i, 1); continue }
      this.gfx.fillStyle(p.color, p.life * 1.5)
      this.gfx.fillCircle(p.x, p.y, p.size * p.life)
    }

    this.playerGlow.clear()
    const glowAlpha = 0.1 + Math.sin(this.time2 * 4) * 0.05
    this.playerGlow.fillStyle(primary, glowAlpha)
    this.playerGlow.fillCircle(this.player.x, this.player.y, 30)
    this.playerGlow.fillStyle(primary, glowAlpha * 0.5)
    this.playerGlow.fillCircle(this.player.x, this.player.y, 42)
  }

  private movePlayer(dt: number) {
    const { width, height } = this.scale
    let vx = 0
    let vy = 0

    if (this.gameConfig.isPreview) {
      let nearest: Phaser.GameObjects.Container | null = null
      let minDist = Infinity
      for (const h of this.hearts) {
        if (!h.visible) continue
        const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, h.x, h.y)
        if (d < minDist) { minDist = d; nearest = h }
      }
      if (nearest) {
        const dx = nearest.x - this.player.x
        const dy = nearest.y - this.player.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 1
        vx = dx / dist; vy = dy / dist
      }
    } else {
      if (this.cursors?.left.isDown) vx = -1
      else if (this.cursors?.right.isDown) vx = 1
      if (this.cursors?.up.isDown) vy = -1
      else if (this.cursors?.down.isDown) vy = 1

      if (this.touchPointer?.isDown) {
        const dx = this.touchPointer.x - this.player.x
        const dy = this.touchPointer.y - this.player.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist > 10) { vx = dx / dist; vy = dy / dist }
      }
    }

    const len = Math.sqrt(vx * vx + vy * vy)
    if (len > 0) { vx /= len; vy /= len }

    this.player.x += vx * this.playerSpeed * dt
    this.player.y += vy * this.playerSpeed * dt
    this.player.x = Phaser.Math.Clamp(this.player.x, 20, width - 20)
    this.player.y = Phaser.Math.Clamp(this.player.y, 20, height - 20)
  }

  private checkCollisions() {
    const px = this.player.x
    const py = this.player.y
    const pr = 18
    const primary = hexToNumber(this.gameConfig.primaryColor)

    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i]!
      if (!h.visible) continue
      const dist = Phaser.Math.Distance.Between(px, py, h.x, h.y)
      if (dist < pr + 14) {
        h.setVisible(false)
        this.collected++
        this.combo++
        this.comboTimer = 2
        this.scoreText.setText(this.scoreLabel())
        this.playCollectSound()

        for (let j = 0; j < 10; j++) {
          const angle = Math.random() * Math.PI * 2
          const speed = 50 + Math.random() * 100
          this.collectParticles.push({
            x: h.x, y: h.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 50,
            life: 0.5 + Math.random() * 0.5,
            color: Math.random() > 0.5 ? primary : 0xfbbf24,
            size: 2 + Math.random() * 3,
          })
        }

        if (this.combo > 1) {
          this.comboText.setText(`x${this.combo} COMBO!`)
          this.comboText.setAlpha(1).setScale(1.3)
          this.tweens.add({
            targets: this.comboText,
            scaleX: 1, scaleY: 1, alpha: 0,
            duration: 1000,
            ease: 'Power2',
          })
        }

        this.tweens.add({
          targets: this.player,
          scaleX: 1.15, scaleY: 1.15,
          duration: 80,
          yoyo: true,
        })

        if (this.collected >= this.ds.hearts) this.winGame()
      }
    }

    for (const obs of this.obstacles) {
      if (!obs.visible) continue
      const dist = Phaser.Math.Distance.Between(px, py, obs.x, obs.y)
      if (dist < pr + 12) this.hitObstacle(obs)
    }
  }

  private hitObstacle(obs: Phaser.GameObjects.Container) {
    this.combo = 0
    this.cameras.main.shake(100, 0.005)

    this.tweens.add({
      targets: this.player,
      alpha: 0.3, yoyo: true, duration: 80, repeat: 3,
      onComplete: () => this.player.setAlpha(1),
    })

    const dx = this.player.x - obs.x
    const dy = this.player.y - obs.y
    const dist = Math.sqrt(dx * dx + dy * dy) || 1
    this.player.x += (dx / dist) * 40
    this.player.y += (dy / dist) * 40
  }

  private moveObstacles(dt: number) {
    const { width, height } = this.scale
    for (const obs of this.obstacles) {
      const data = obs.getData('vel') as { vx: number; vy: number }
      obs.x += data.vx * dt
      obs.y += data.vy * dt
      if (obs.x < -20) obs.x = width + 20
      if (obs.x > width + 20) obs.x = -20
      if (obs.y < -20) obs.y = height + 20
      if (obs.y > height + 20) obs.y = -20
      obs.angle += 60 * dt
    }
  }

  private winGame() {
    this.gameOver = true
    this.cameras.main.flash(500, 255, 255, 255)
    this.time.delayedCall(500, () => {
      this.scene.start('Victory', { config: this.gameConfig })
    })
  }

  private togglePause() { this.paused = !this.paused; this.pauseOverlay.setVisible(this.paused) }

  private createPlayer(x: number, y: number, color: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y)
    const body = this.add.circle(0, 0, 18, color)
    const eyeL = this.add.circle(-6, -5, 4, 0xffffff)
    const eyeR = this.add.circle(6, -5, 4, 0xffffff)
    const pupilL = this.add.circle(-5, -6, 2, 0x1e1b4b)
    const pupilR = this.add.circle(7, -6, 2, 0x1e1b4b)
    const shineL = this.add.circle(-4, -7, 1, 0xffffff)
    const shineR = this.add.circle(8, -7, 1, 0xffffff)
    const mouth = this.add.graphics()
    mouth.lineStyle(2, 0xffffff)
    mouth.beginPath()
    mouth.arc(0, 2, 7, Phaser.Math.DegToRad(10), Phaser.Math.DegToRad(170), false)
    mouth.strokePath()
    const cheekL = this.add.circle(-12, 2, 4, 0xffa0a0).setAlpha(0.3)
    const cheekR = this.add.circle(12, 2, 4, 0xffa0a0).setAlpha(0.3)
    c.add([body, cheekL, cheekR, eyeL, eyeR, pupilL, pupilR, shineL, shineR, mouth])
    c.setDepth(5)
    return c
  }

  private createHeart(x: number, y: number, color: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y)
    const g = this.add.graphics()
    g.fillStyle(color, 1)
    g.fillCircle(-7, -4, 8)
    g.fillCircle(7, -4, 8)
    g.fillTriangleShape(new Phaser.Geom.Triangle(-15, -2, 15, -2, 0, 16))
    g.fillStyle(0xffffff, 0.3)
    g.fillCircle(-5, -7, 3)
    c.add(g)

    this.tweens.add({
      targets: c,
      scaleX: 1.2, scaleY: 1.2,
      yoyo: true, repeat: -1,
      duration: 500 + Math.random() * 400,
      ease: 'Sine.easeInOut',
    })

    this.tweens.add({
      targets: c,
      y: y - 5,
      yoyo: true, repeat: -1,
      duration: 1000 + Math.random() * 500,
      ease: 'Sine.easeInOut',
    })

    return c
  }

  private createObstacle(x: number, y: number, type: number, color: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y)
    const g = this.add.graphics()

    if (type === 0) {
      g.fillStyle(color, 0.8)
      const pts: Phaser.Math.Vector2[] = []
      for (let j = 0; j < 10; j++) {
        const r = j % 2 === 0 ? 16 : 8
        const a = (j * Math.PI) / 5 - Math.PI / 2
        pts.push(new Phaser.Math.Vector2(Math.cos(a) * r, Math.sin(a) * r))
      }
      g.fillPoints(pts, true)
      g.lineStyle(2, color, 0.4)
      g.strokePoints(pts, true)
    } else {
      g.fillStyle(color, 0.8)
      g.fillRect(-10, -10, 20, 20)
      g.lineStyle(2, color, 0.4)
      g.strokeRect(-10, -10, 20, 20)
    }

    c.add(g)
    c.setDepth(3)
    return c
  }

  private spawnHearts(w: number, h: number, color: number) {
    const margin = 40
    for (let i = 0; i < this.ds.hearts; i++) {
      const x = Phaser.Math.Between(margin, w - margin)
      const y = Phaser.Math.Between(margin, h - margin - 80)
      this.hearts.push(this.createHeart(x, y, color))
    }
  }

  private spawnObstacles(w: number, h: number, color: number) {
    const count = this.ds.obstacles + 1
    for (let i = 0; i < count; i++) {
      const x = Phaser.Math.Between(40, w - 40)
      const y = Phaser.Math.Between(40, h - 120)
      const type = i % 2
      const obs = this.createObstacle(x, y, type, color)
      const speed = (40 + Math.random() * 60) * this.ds.obstacleSpeed
      const angle = Math.random() * Math.PI * 2
      obs.setData('vel', { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed })
      this.obstacles.push(obs)
    }
  }

  private createPauseOverlay(w: number, h: number): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(20)
    c.add([
      this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.7),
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

  private scoreLabel(): string { return `❤️ ${this.collected} / ${this.ds.hearts}` }

  private generateCollectSound() {
    const mgr = this.sound as Phaser.Sound.WebAudioSoundManager
    if (!this.sound.locked && mgr.context) {
      try {
        const ctx = mgr.context
        const sr = ctx.sampleRate
        const len = sr * 0.15
        const buffer = ctx.createBuffer(1, len, sr)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < len; i++) {
          const t = i / sr
          data[i] = (Math.sin(880 * 2 * Math.PI * t) + Math.sin(1320 * 2 * Math.PI * t) * 0.5) * Math.exp(-t * 20) * 0.25
        }
        this.cache.audio.add('collect', buffer)
        this.collectSound = this.sound.add('collect', { volume: 0.4 })
      } catch { /* no audio */ }
    }
  }

  private playCollectSound() {
    if (this.soundEnabled && this.collectSound) {
      try { this.collectSound.play() } catch { /* ignore */ }
    }
  }
}
