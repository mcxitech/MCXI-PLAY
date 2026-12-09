import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'
import { addCommonPause } from './ui'

const DIFFICULTY_SETTINGS = {
  easy:   { taps: 15 },
  normal: { taps: 30 },
  hard:   { taps: 50 },
}

interface HitParticle { x: number; y: number; vx: number; vy: number; life: number; color: number; size: number; type: 'candy' | 'spark' | 'confetti' }

export default class PinataScene extends Phaser.Scene {
  private gameConfig: GameConfig = DEFAULT_CONFIG
  private taps = 0
  private pinata!: Phaser.GameObjects.Container
  private progressBar!: Phaser.GameObjects.Graphics
  private tapText!: Phaser.GameObjects.Text
  private gameOver = false
  private soundEnabled = true
  private tapSound!: Phaser.Sound.NoAudioSound | Phaser.Sound.HTML5AudioSound | Phaser.Sound.WebAudioSound
  private hitParticles: HitParticle[] = []
  private gfx!: Phaser.GameObjects.Graphics
  private bgStars: { x: number; y: number; r: number; phase: number; speed: number }[] = []
  private time2 = 0
  private crackGfx!: Phaser.GameObjects.Graphics
  private cracks: { x1: number; y1: number; x2: number; y2: number }[] = []
  private hitFlash!: Phaser.GameObjects.Graphics
  private tapSpeed = 0
  private lastTapTime = 0
  private tapsToWin = 30

  constructor() {
    super('Main')
  }

  init(data: { config?: GameConfig }) {
    if (data.config) this.gameConfig = { ...DEFAULT_CONFIG, ...data.config }
    this.tapsToWin = (DIFFICULTY_SETTINGS[this.gameConfig.difficulty] ?? DIFFICULTY_SETTINGS.easy).taps
    this.taps = 0
    this.gameOver = false
    this.hitParticles = []
    this.bgStars = []
    this.time2 = 0
    this.cracks = []
    this.tapSpeed = 0
    this.lastTapTime = 0
  }

  create() {
    addCommonPause(this)
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)

    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0820).setOrigin(0.5)

    for (let i = 0; i < 50; i++) {
      this.bgStars.push({
        x: Math.random() * width, y: Math.random() * height,
        r: 0.3 + Math.random() * 1.5, phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 2,
      })
    }

    this.gfx = this.add.graphics().setDepth(1)

    this.add.text(width / 2, 35, `¡${this.gameConfig.recipientName}, rompe la piñata!`, {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '17px', fontStyle: 'bold', color: '#e9d5ff',
      align: 'center', wordWrap: { width: width - 40 },
      stroke: '#1e1b4b', strokeThickness: 2,
    }).setOrigin(0.5)

    this.add.text(width / 2, 62, '¡Toca rápido para romperla!', {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '12px', color: '#a78bfa',
    }).setOrigin(0.5)

    const ropeG = this.add.graphics().setDepth(2)
    ropeG.lineStyle(3, 0x4338ca, 0.6)
    ropeG.lineBetween(width / 2, 0, width / 2, height / 2 - 90)

    this.pinata = this.createPinata(width / 2, height / 2 - 10, primary, secondary)

    this.crackGfx = this.add.graphics().setDepth(7)
    this.hitFlash = this.add.graphics().setDepth(6)

    this.tweens.add({
      targets: this.pinata, angle: 8,
      duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    })

    const barW = 240
    const barH = 20
    const barX = width / 2 - barW / 2
    const barY = height - 100

    const barBg = this.add.graphics().setDepth(10)
    barBg.fillStyle(0x1e1145, 1)
    barBg.fillRoundedRect(barX, barY, barW, barH, 10)
    barBg.lineStyle(2, 0x4338ca, 0.5)
    barBg.strokeRoundedRect(barX, barY, barW, barH, 10)

    this.progressBar = this.add.graphics().setDepth(11)
    this.updateProgressBar(barX, barY, barW, barH, primary)

    this.tapText = this.add
      .text(width / 2, barY + barH + 25, this.tapLabel(), {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '18px', fontStyle: 'bold', color: '#c084fc',
        stroke: '#1e1b4b', strokeThickness: 3,
      })
      .setOrigin(0.5).setDepth(10)

    const hitZone = this.add.zone(width / 2, height / 2 - 10, 200, 200).setInteractive({ useHandCursor: true })
    hitZone.on('pointerdown', () => this.hitPinata())

    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-SPACE', () => this.hitPinata())
      this.input.keyboard.on('keydown-M', () => { this.soundEnabled = !this.soundEnabled })
    }

    this.generateTapSound()

    if (this.gameConfig.isPreview) {
      this.time.addEvent({ delay: 180, loop: true, callback: () => this.hitPinata() })
    }
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000
    this.time2 += dt

    this.gfx.clear()

    for (const star of this.bgStars) {
      const twinkle = 0.12 + Math.sin(this.time2 * star.speed + star.phase) * 0.12
      this.gfx.fillStyle(0xc4b5fd, twinkle)
      this.gfx.fillCircle(star.x, star.y, star.r)
    }

    for (let i = this.hitParticles.length - 1; i >= 0; i--) {
      const p = this.hitParticles[i]!
      p.x += p.vx * dt; p.y += p.vy * dt
      p.vy += 300 * dt; p.life -= dt
      if (p.life <= 0) { this.hitParticles.splice(i, 1); continue }
      const alpha = Math.min(p.life * 2, 1)
      if (p.type === 'candy') {
        this.gfx.fillStyle(p.color, alpha)
        this.gfx.fillRoundedRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size * 0.6, 2)
      } else if (p.type === 'confetti') {
        this.gfx.fillStyle(p.color, alpha)
        const cos = Math.cos(this.time2 * 8 + i)
        this.gfx.fillRect(p.x, p.y, p.size * Math.abs(cos), p.size * 0.5)
      } else {
        this.gfx.fillStyle(p.color, alpha)
        this.gfx.fillCircle(p.x, p.y, p.size * alpha)
      }
    }

    this.crackGfx.clear()
    if (this.cracks.length > 0) {
      this.crackGfx.lineStyle(2, 0xffffff, 0.6)
      for (const crack of this.cracks) {
        this.crackGfx.lineBetween(crack.x1, crack.y1, crack.x2, crack.y2)
      }
    }

    if (!this.gameOver) {
      const pct = this.taps / this.tapsToWin
      const swingAmplitude = 8 + pct * 12
      const swingSpeed = 1 + pct * 1.5
      this.pinata.angle = Math.sin(this.time2 * swingSpeed * Math.PI) * swingAmplitude
    }
  }

  private hitPinata() {
    if (this.gameOver) return
    this.taps++

    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)

    const now = Date.now()
    if (now - this.lastTapTime < 300) this.tapSpeed++
    else this.tapSpeed = 1
    this.lastTapTime = now

    this.tweens.add({
      targets: this.pinata, scaleX: 0.88, scaleY: 1.12,
      duration: 40, yoyo: true,
    })

    const pct = this.taps / this.tapsToWin
    const particleCount = 3 + Math.floor(pct * 8)
    const colors = [primary, secondary, 0xfbbf24, 0x34d399, 0xf472b6, 0x60a5fa, 0xfb923c]

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 80 + Math.random() * 150
      const types: Array<'candy' | 'spark' | 'confetti'> = ['candy', 'spark', 'confetti']
      this.hitParticles.push({
        x: this.pinata.x + Phaser.Math.Between(-35, 35),
        y: this.pinata.y + Phaser.Math.Between(-25, 25),
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 80,
        life: 0.6 + Math.random() * 0.8,
        color: colors[Math.floor(Math.random() * colors.length)]!,
        size: 4 + Math.random() * 6,
        type: types[Math.floor(Math.random() * types.length)]!,
      })
    }

    if (pct > 0.3 && Math.random() < pct) {
      const cx = Phaser.Math.Between(-20, 20)
      const cy = Phaser.Math.Between(-15, 15)
      this.cracks.push({
        x1: this.pinata.x + cx,
        y1: this.pinata.y + cy,
        x2: this.pinata.x + cx + Phaser.Math.Between(-15, 15),
        y2: this.pinata.y + cy + Phaser.Math.Between(-15, 15),
      })
    }

    this.playTapSound()

    const barW = 240
    const barH = 20
    const barX = width / 2 - barW / 2
    const barY = height - 100
    this.updateProgressBar(barX, barY, barW, barH, primary)
    this.tapText.setText(this.tapLabel())

    const shake = Math.min(pct * 6, 6)
    this.cameras.main.shake(60, shake * 0.001)

    this.hitFlash.clear()
    this.hitFlash.fillStyle(0xffffff, 0.15)
    this.hitFlash.fillCircle(this.pinata.x, this.pinata.y, 60)
    this.tweens.add({
      targets: this.hitFlash, alpha: 0,
      duration: 100,
      onComplete: () => { this.hitFlash.clear(); this.hitFlash.setAlpha(1) },
    })

    if (this.taps >= this.tapsToWin) {
      this.gameOver = true
      this.breakPinata()
    }
  }

  private breakPinata() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)
    const colors = [primary, secondary, 0xfbbf24, 0x34d399, 0xf472b6, 0x60a5fa, 0xfb923c]

    this.tweens.add({
      targets: this.pinata, scaleX: 1.5, scaleY: 1.5, alpha: 0,
      duration: 500, ease: 'Back.easeIn',
    })

    this.cameras.main.shake(500, 0.01)
    this.cameras.main.flash(300)

    for (let i = 0; i < 60; i++) {
      this.time.delayedCall(i * 15, () => {
        const angle = Math.random() * Math.PI * 2
        const speed = 100 + Math.random() * 250
        const types: Array<'candy' | 'confetti'> = ['candy', 'confetti']
        this.hitParticles.push({
          x: width / 2 + Phaser.Math.Between(-50, 50),
          y: height / 2 - 10 + Phaser.Math.Between(-40, 40),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 100,
          life: 1.5 + Math.random() * 1.5,
          color: colors[Math.floor(Math.random() * colors.length)]!,
          size: 5 + Math.random() * 8,
          type: types[Math.floor(Math.random() * 2)]!,
        })
      })
    }

    this.time.delayedCall(1200, () => {
      this.scene.start('Victory', {
        config: this.gameConfig,
        victoryMessage: '¡Rompiste la piñata!',
      })
    })
  }

  private createPinata(x: number, y: number, primary: number, secondary: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y)
    const g = this.add.graphics()

    g.fillStyle(primary, 0.2)
    g.fillEllipse(0, 0, 115, 95)

    g.fillStyle(primary, 1)
    g.fillEllipse(0, 0, 100, 80)

    g.fillStyle(secondary, 0.7)
    for (let row = -3; row <= 3; row++) {
      for (let col = -4; col <= 4; col++) {
        const sx = col * 11 + (row % 2 === 0 ? 5 : 0)
        const sy = row * 10
        if (sx * sx / 2500 + sy * sy / 1600 < 0.85) {
          g.fillRoundedRect(sx - 4, sy - 4, 8, 8, 2)
        }
      }
    }

    g.fillStyle(0xffffff, 0.15)
    g.fillEllipse(-15, -15, 30, 20)

    const cone = this.add.graphics()
    cone.fillStyle(primary, 0.9)
    cone.fillTriangleShape(new Phaser.Geom.Triangle(-50, 10, -72, -10, -50, -10))
    cone.fillTriangleShape(new Phaser.Geom.Triangle(50, 10, 72, -10, 50, -10))
    cone.fillTriangleShape(new Phaser.Geom.Triangle(-12, 40, 12, 40, 0, 62))
    cone.lineStyle(2, 0xffffff, 0.15)
    cone.strokeTriangleShape(new Phaser.Geom.Triangle(-50, 10, -72, -10, -50, -10))
    cone.strokeTriangleShape(new Phaser.Geom.Triangle(50, 10, 72, -10, 50, -10))

    const streamers = this.add.graphics()
    const sColors = [0xfbbf24, 0x34d399, 0xf472b6, 0x60a5fa, 0xfb923c, 0xe879f9, 0xa78bfa]
    for (let i = 0; i < 9; i++) {
      streamers.lineStyle(2.5, sColors[i % sColors.length]!)
      const sx = -36 + i * 9
      streamers.beginPath()
      streamers.moveTo(sx, 40)
      streamers.lineTo(sx + Phaser.Math.Between(-10, 10), 58)
      streamers.lineTo(sx + Phaser.Math.Between(-15, 15), 76)
      streamers.strokePath()
    }

    c.add([cone, g, streamers])
    c.setDepth(5)
    return c
  }

  private updateProgressBar(x: number, y: number, maxW: number, h: number, color: number) {
    this.progressBar.clear()
    const pct = Math.min(this.taps / this.tapsToWin, 1)
    if (pct > 0) {
      this.progressBar.fillStyle(color, 1)
      this.progressBar.fillRoundedRect(x + 2, y + 2, (maxW - 4) * pct, h - 4, 8)
      this.progressBar.fillStyle(0xffffff, 0.2)
      this.progressBar.fillRoundedRect(x + 2, y + 2, (maxW - 4) * pct, (h - 4) / 2, 8)
    }
  }

  private tapLabel(): string {
    const pct = Math.min(Math.round((this.taps / this.tapsToWin) * 100), 100)
    if (pct < 33) return `🎉 ${pct}% — ¡Sigue!`
    if (pct < 66) return `🎉 ${pct}% — ¡Ya casi!`
    if (pct < 100) return `🎉 ${pct}% — ¡Un poco más!`
    return '🎉 100% — ¡BOOM!'
  }

  private generateTapSound() {
    const mgr = this.sound as Phaser.Sound.WebAudioSoundManager
    if (!this.sound.locked && mgr.context) {
      try {
        const ctx = mgr.context
        const sr = ctx.sampleRate
        const len = sr * 0.08
        const buffer = ctx.createBuffer(1, len, sr)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < len; i++) {
          const t = i / sr
          data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 35) * 0.15
            + Math.sin(440 * 2 * Math.PI * t) * Math.exp(-t * 40) * 0.1
        }
        this.cache.audio.add('tap', buffer)
        this.tapSound = this.sound.add('tap', { volume: 0.3 })
      } catch { /* no audio */ }
    }
  }

  private playTapSound() {
    if (this.soundEnabled && this.tapSound) {
      try { this.tapSound.play() } catch { /* ignore */ }
    }
  }
}
