import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'
import { addCommonPause } from './ui'

const DIFFICULTY_SETTINGS = {
  easy:   { goal: 10, maxMisses: 8, spawnMs: 900,  speedMult: 0.7 },
  normal: { goal: 20, maxMisses: 5, spawnMs: 600,  speedMult: 1.0 },
  hard:   { goal: 30, maxMisses: 3, spawnMs: 450,  speedMult: 1.3 },
}

interface Balloon {
  container: Phaser.GameObjects.Container
  speed: number
  hitZone: Phaser.GameObjects.Zone
  color: number
}

interface PopParticle { x: number; y: number; vx: number; vy: number; life: number; color: number; size: number; type: 'spark' | 'ring' }
interface ScorePopup { text: Phaser.GameObjects.Text; life: number }

export default class BalloonScene extends Phaser.Scene {
  private gameConfig: GameConfig = DEFAULT_CONFIG
  private balloons: Balloon[] = []
  private popped = 0
  private missed = 0
  private maxMisses = 5
  private ds = DIFFICULTY_SETTINGS.easy
  private gameOver = false
  private scoreText!: Phaser.GameObjects.Text
  private missText!: Phaser.GameObjects.Text
  private spawnTimer!: Phaser.Time.TimerEvent
  private soundEnabled = true
  private popParticles: PopParticle[] = []
  private scorePopups: ScorePopup[] = []
  private gfx!: Phaser.GameObjects.Graphics
  private bgStars: { x: number; y: number; r: number; phase: number; speed: number }[] = []
  private time2 = 0
  private combo = 0
  private comboTimer = 0
  private comboText!: Phaser.GameObjects.Text
  private selectedBalloon: Balloon | null = null
  private selectionGfx!: Phaser.GameObjects.Graphics

  constructor() {
    super('Main')
  }

  init(data: { config?: GameConfig }) {
    if (data.config) this.gameConfig = { ...DEFAULT_CONFIG, ...data.config }
    this.ds = DIFFICULTY_SETTINGS[this.gameConfig.difficulty] ?? DIFFICULTY_SETTINGS.easy
    this.maxMisses = this.ds.maxMisses
    this.balloons = []
    this.popped = 0
    this.missed = 0
    this.gameOver = false
    this.popParticles = []
    this.scorePopups = []
    this.bgStars = []
    this.time2 = 0
    this.combo = 0
    this.comboTimer = 0
    this.selectedBalloon = null
  }

  create() {
    addCommonPause(this)
    const { width, height } = this.scale
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0820).setOrigin(0.5)

    for (let i = 0; i < 50; i++) {
      this.bgStars.push({
        x: Math.random() * width, y: Math.random() * height,
        r: 0.3 + Math.random() * 1.5, phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 2,
      })
    }

    this.gfx = this.add.graphics().setDepth(1)
    this.selectionGfx = this.add.graphics().setDepth(5)

    this.add.text(width / 2, 25, `¡${this.gameConfig.recipientName}, revienta los globos!`, {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '14px', fontStyle: 'bold',
      color: '#e9d5ff', align: 'center', wordWrap: { width: width - 40 },
      stroke: '#1e1b4b', strokeThickness: 2,
    }).setOrigin(0.5)

    this.scoreText = this.add.text(16, 50, this.scoreLabel(), {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '18px', fontStyle: 'bold',
      color: '#f0abfc', stroke: '#1e1b4b', strokeThickness: 3,
    }).setDepth(10)

    this.missText = this.add.text(width - 16, 50, this.missLabel(), {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '14px',
      color: '#f87171',
    }).setOrigin(1, 0).setDepth(10)

    this.comboText = this.add.text(width / 2, 80, '', {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '22px', fontStyle: 'bold', color: '#fbbf24',
      stroke: '#1e1b4b', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(10).setAlpha(0)
    this.add.text(width / 2, height - 18, 'Flechas: elegir globo · Enter/Espacio: reventar', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '11px', color: '#c4b5fd',
    }).setOrigin(0.5).setDepth(10)

    if (this.input.keyboard) {
      this.input.keyboard.on('keydown', (event: KeyboardEvent) => {
        const key = event.key.toLowerCase()
        if (key === 'arrowleft' || key === 'arrowright') {
          this.selectBalloon(key === 'arrowright' ? 1 : -1)
          event.preventDefault()
        } else if (key === 'enter' || key === ' ') {
          if (!this.selectedBalloon && this.balloons.length > 0) this.selectedBalloon = this.balloons[0]!
          const balloon = this.selectedBalloon
          if (balloon) this.popBalloon(balloon.container, balloon.hitZone, balloon.color)
          event.preventDefault()
        }
      })
    }

    this.spawnTimer = this.time.addEvent({
      delay: this.ds.spawnMs, callback: () => this.spawnBalloon(), loop: true,
    })

    this.generatePopSound()

    if (this.gameConfig.isPreview) {
      this.time.addEvent({
        delay: 350,
        loop: true,
        callback: () => {
          if (this.balloons.length === 0) return
          let best = this.balloons[0]!
          for (const b of this.balloons) {
            if (b.container.y > best.container.y) best = b
          }
          this.popBalloon(best.container, best.hitZone, best.color)
        },
      })
    }
  }

  update(_time: number, delta: number) {
    if (this.gameOver) return
    const dt = delta / 1000
    this.time2 += dt

    this.comboTimer -= dt
    if (this.comboTimer <= 0) this.combo = 0

    for (let i = this.balloons.length - 1; i >= 0; i--) {
      const b = this.balloons[i]!
      b.container.y -= b.speed * dt
      b.container.x += Math.sin(b.container.y * 0.015 + i) * 0.6
      b.hitZone.setPosition(b.container.x, b.container.y)

      if (b.container.y < -50) {
        b.container.destroy()
        b.hitZone.destroy()
        this.balloons.splice(i, 1)
        this.missed++
        this.combo = 0
        this.missText.setText(this.missLabel())
        this.cameras.main.shake(80, 0.003)
        if (this.missed >= this.maxMisses) {
          this.gameOver = true
          this.spawnTimer.destroy()
          this.showGameOver()
          return
        }
      }
    }

    this.gfx.clear()

    for (const star of this.bgStars) {
      const twinkle = 0.12 + Math.sin(this.time2 * star.speed + star.phase) * 0.12
      this.gfx.fillStyle(0xc4b5fd, twinkle)
      this.gfx.fillCircle(star.x, star.y, star.r)
    }

    if (this.selectedBalloon && !this.balloons.includes(this.selectedBalloon)) this.selectedBalloon = null
    this.selectionGfx.clear()
    if (this.selectedBalloon) {
      this.selectionGfx.lineStyle(3, 0xfbbf24, 0.95)
      this.selectionGfx.strokeEllipse(this.selectedBalloon.container.x, this.selectedBalloon.container.y, 54, 64)
    }

    for (let i = this.popParticles.length - 1; i >= 0; i--) {
      const p = this.popParticles[i]!
      p.x += p.vx * dt; p.y += p.vy * dt
      p.vy += 200 * dt; p.life -= dt
      if (p.life <= 0) { this.popParticles.splice(i, 1); continue }
      const alpha = Math.min(p.life * 2, 1)
      if (p.type === 'ring') {
        this.gfx.lineStyle(2, p.color, alpha * 0.4)
        this.gfx.strokeCircle(p.x, p.y, p.size * (1 - p.life) * 2)
      } else {
        this.gfx.fillStyle(p.color, alpha)
        this.gfx.fillCircle(p.x, p.y, p.size * Math.min(p.life * 2, 1))
      }
    }

    for (let i = this.scorePopups.length - 1; i >= 0; i--) {
      const sp = this.scorePopups[i]!
      sp.life -= dt
      sp.text.y -= 40 * dt
      sp.text.setAlpha(sp.life)
      if (sp.life <= 0) {
        sp.text.destroy()
        this.scorePopups.splice(i, 1)
      }
    }
  }

  private spawnBalloon() {
    if (this.gameOver) return
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)
    const colors = [primary, secondary, 0xf472b6, 0xa78bfa, 0x34d399, 0xfbbf24, 0x60a5fa, 0xfb923c]
    const color = colors[Math.floor(Math.random() * colors.length)]!

    const x = Phaser.Math.Between(45, width - 45)
    const y = height + 40
    const c = this.add.container(x, y)

    const g = this.add.graphics()
    g.fillStyle(color, 0.15)
    g.fillEllipse(0, 0, 50, 58)
    g.fillStyle(color, 1)
    g.fillEllipse(0, 0, 40, 48)
    const darkerColor = Phaser.Display.Color.IntegerToColor(color).darken(30).color
    g.fillStyle(darkerColor, 0.3)
    g.fillEllipse(4, 4, 36, 44)
    g.fillStyle(color, 0.8)
    g.fillTriangleShape(new Phaser.Geom.Triangle(-7, 22, 7, 22, 0, 32))
    g.lineStyle(1.5, 0x6366f1, 0.4)
    g.lineBetween(0, 32, Phaser.Math.Between(-8, 8), 55)
    g.fillStyle(0xffffff, 0.4)
    g.fillEllipse(-8, -10, 10, 16)

    c.add(g)
    c.setDepth(3)

    const hitZone = this.add.zone(x, y, 48, 56).setInteractive({ useHandCursor: true }).setDepth(4)
    hitZone.on('pointerdown', () => this.popBalloon(c, hitZone, color))

    const speed = (55 + Math.random() * 50 + this.popped * 2) * this.ds.speedMult
    this.balloons.push({ container: c, speed, hitZone, color })
    if (!this.selectedBalloon) this.selectedBalloon = this.balloons[this.balloons.length - 1]!

    this.tweens.add({
      targets: c, scaleX: 1.04, scaleY: 0.96,
      duration: 400 + Math.random() * 300,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    })
  }

  private popBalloon(container: Phaser.GameObjects.Container, hitZone: Phaser.GameObjects.Zone, color: number) {
    if (this.gameOver || !container.active) return

    const idx = this.balloons.findIndex(b => b.container === container)
    if (idx === -1) return

    const removed = this.balloons[idx]
    this.balloons.splice(idx, 1)
    if (this.selectedBalloon === removed) this.selectedBalloon = null
    this.popped++
    this.combo++
    this.comboTimer = 2
    this.scoreText.setText(this.scoreLabel())
    this.playPopSound()

    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 80 + Math.random() * 140
      this.popParticles.push({
        x: container.x, y: container.y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
        life: 0.5 + Math.random() * 0.5,
        color: [color, primary, secondary, 0xfbbf24][Math.floor(Math.random() * 4)]!,
        size: 2 + Math.random() * 4, type: 'spark',
      })
    }

    this.popParticles.push({
      x: container.x, y: container.y, vx: 0, vy: 0,
      life: 0.5, color, size: 25, type: 'ring',
    })

    const points = this.combo > 1 ? this.combo : 1
    const popup = this.add.text(container.x, container.y - 20, `+${points}`, {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: points > 1 ? '20px' : '16px',
      fontStyle: 'bold',
      color: points > 1 ? '#fbbf24' : '#ffffff',
      stroke: '#1e1b4b', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(10)
    this.scorePopups.push({ text: popup, life: 1 })

    if (this.combo > 1) {
      this.comboText.setText(`x${this.combo} COMBO!`)
      this.comboText.setAlpha(1).setScale(1.3)
      this.tweens.add({ targets: this.comboText, scaleX: 1, scaleY: 1, alpha: 0, duration: 1000 })
    }

    this.tweens.add({
      targets: container, scaleX: 1.6, scaleY: 1.6, alpha: 0,
      duration: 120,
      onComplete: () => { container.destroy(); hitZone.destroy() },
    })

    if (this.popped >= this.ds.goal) {
      this.gameOver = true
      this.spawnTimer.destroy()
      this.cameras.main.flash(400)
      this.time.delayedCall(400, () => {
        this.scene.start('Victory', { config: this.gameConfig, victoryMessage: '¡Reventaste todos los globos!' })
      })
    }
  }

  private selectBalloon(direction: number) {
    if (this.balloons.length === 0) return
    const current = this.selectedBalloon ? this.balloons.indexOf(this.selectedBalloon) : -1
    const next = (current + direction + this.balloons.length) % this.balloons.length
    this.selectedBalloon = this.balloons[next]!
  }

  private showGameOver() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const c = this.add.container(0, 0).setDepth(20)
    c.add(this.add.rectangle(width / 2, height / 2, width, height, 0, 0.8))
    c.add(this.add.text(width / 2, height / 2 - 40, '¡Se escaparon muchos globos!', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#f0abfc',
      stroke: '#1e1b4b', strokeThickness: 3,
    }).setOrigin(0.5))
    c.add(this.add.text(width / 2, height / 2 - 5, `Reventaste ${this.popped} de ${this.ds.goal}`, {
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

  private scoreLabel(): string { return `🎈 ${this.popped} / ${this.ds.goal}` }
  private missLabel(): string { return `💨 ${this.missed} / ${this.maxMisses}` }

  private generatePopSound() {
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
          d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 40) * 0.2
            + Math.sin(900 * 2 * Math.PI * t * Math.exp(-t * 15)) * 0.15
            + Math.sin(1200 * 2 * Math.PI * t) * Math.exp(-t * 50) * 0.1
        }
        this.cache.audio.add('pop', buf)
      } catch { /* no audio */ }
    }
  }

  private playPopSound() {
    if (this.soundEnabled && this.cache.audio.exists('pop')) {
      try { this.sound.play('pop', { volume: 0.3 }) } catch { /* ignore */ }
    }
  }
}
