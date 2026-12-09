import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'

const DIFFICULTY_SETTINGS = {
  easy:   { goal: 20 },
  normal: { goal: 50 },
  hard:   { goal: 80 },
}
const SHAKE_THRESHOLD = 15

interface GiftParticle { x: number; y: number; vx: number; vy: number; color: number; life: number; size: number; type: 'spark' | 'confetti' }

export default class ShakeScene extends Phaser.Scene {
  private gameConfig: GameConfig = DEFAULT_CONFIG
  private shakeCount = 0
  private gameOver = false
  private paused = false
  private pauseOverlay!: Phaser.GameObjects.Container
  private progressText!: Phaser.GameObjects.Text
  private msgText!: Phaser.GameObjects.Text
  private boxContainer!: Phaser.GameObjects.Container
  private progressBar!: Phaser.GameObjects.Graphics
  private particles: GiftParticle[] = []
  private gfx!: Phaser.GameObjects.Graphics
  private hasMotion = false
  private noMotionText: Phaser.GameObjects.Text | null = null
  private motionHandler: ((e: DeviceMotionEvent) => void) | null = null
  private fallbackActive = false
  private lastAccel = { x: 0, y: 0, z: 0 }
  private bgStars: { x: number; y: number; r: number; phase: number; speed: number }[] = []
  private time2 = 0
  private cracks: { x1: number; y1: number; x2: number; y2: number }[] = []
  private crackGfx!: Phaser.GameObjects.Graphics
  private glowGfx!: Phaser.GameObjects.Graphics
  private shakeGoal = 50

  constructor() {
    super('Main')
  }

  init(data: { config?: GameConfig }) {
    if (data.config) this.gameConfig = { ...DEFAULT_CONFIG, ...data.config }
    this.shakeGoal = (DIFFICULTY_SETTINGS[this.gameConfig.difficulty] ?? DIFFICULTY_SETTINGS.easy).goal
    this.shakeCount = 0
    this.gameOver = false
    this.paused = false
    this.fallbackActive = false
    this.particles = []
    this.bgStars = []
    this.time2 = 0
    this.cracks = []
  }

  create() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)

    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0820).setOrigin(0.5)

    for (let i = 0; i < 50; i++) {
      this.bgStars.push({
        x: Math.random() * width, y: Math.random() * height,
        r: 0.3 + Math.random() * 1.5, phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 2,
      })
    }

    this.gfx = this.add.graphics().setDepth(1)

    this.add.text(width / 2, 35, `¡${this.gameConfig.recipientName},\nagita el teléfono!`, {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '17px', fontStyle: 'bold',
      color: '#e9d5ff', align: 'center', wordWrap: { width: width - 40 },
      stroke: '#1e1b4b', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(10)

    this.glowGfx = this.add.graphics().setDepth(4)
    this.boxContainer = this.createGiftBox(width / 2, height / 2 - 20, primary)
    this.crackGfx = this.add.graphics().setDepth(7)

    this.progressBar = this.add.graphics().setDepth(10)
    this.drawProgress()

    this.progressText = this.add.text(width / 2, height / 2 + 100, `${this.shakeCount} / ${this.shakeGoal}`, {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '20px', color: '#c084fc', fontStyle: 'bold',
      stroke: '#1e1b4b', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(10)

    this.msgText = this.add.text(width / 2, height - 55, '¡Agita fuerte!', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#a78bfa',
      stroke: '#1e1b4b', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(10)

    this.add.text(width - 16, 16, '⏸', { fontSize: '24px' })
      .setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.togglePause())

    this.pauseOverlay = this.createPauseOverlay(width, height)
    this.pauseOverlay.setVisible(false)

    if (this.gameConfig.isPreview) {
      this.time.addEvent({ delay: 250, loop: true, callback: () => this.registerShake() })
    } else {
      this.requestMotion()
    }
    this.events.once('shutdown', this.cleanup, this)
  }

  private requestMotion() {
    const dme = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }
    if (typeof dme.requestPermission === 'function') {
      const btn = this.add.text(this.scale.width / 2, this.scale.height / 2 + 150,
        'Toca para activar\nel acelerómetro', {
          fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '16px', fontStyle: 'bold',
          color: '#f0abfc', align: 'center',
        }).setOrigin(0.5).setDepth(30).setInteractive({ useHandCursor: true })
        .on('pointerdown', async () => {
          try {
            const perm = await dme.requestPermission!()
            if (perm === 'granted') { this.bindMotion(); btn.destroy() }
            else { btn.destroy(); this.enableFallback('Toca la caja para abrirla') }
          } catch { btn.destroy(); this.enableFallback('Toca la caja para abrirla') }
        })
    } else {
      this.bindMotion()
    }
  }

  private bindMotion() {
    this.motionHandler = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity
      if (!a || a.x === null || a.y === null || a.z === null) return
      this.hasMotion = true
      if (this.noMotionText) { this.noMotionText.destroy(); this.noMotionText = null }

      const dx = a.x - this.lastAccel.x
      const dy = a.y - this.lastAccel.y
      const dz = a.z - this.lastAccel.z
      const magnitude = Math.sqrt(dx * dx + dy * dy + dz * dz)
      this.lastAccel = { x: a.x, y: a.y, z: a.z }

      if (magnitude > SHAKE_THRESHOLD && !this.paused && !this.gameOver) {
        this.registerShake()
      }
    }
    window.addEventListener('devicemotion', this.motionHandler)

    this.time.delayedCall(2000, () => {
      if (!this.hasMotion && !this.noMotionText) {
        this.noMotionText = this.add.text(this.scale.width / 2, this.scale.height - 25,
          'Acelerómetro no detectado.\nAbre este juego en un teléfono.', {
            fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '11px', color: '#ef4444', align: 'center',
          }).setOrigin(0.5).setDepth(10)
      }
    })
    this.time.delayedCall(2100, () => {
      if (!this.hasMotion) this.enableFallback('Acelerómetro no disponible: toca la caja para jugar')
    })
  }

  private enableFallback(message: string) {
    if (this.fallbackActive) return
    this.fallbackActive = true
    this.noMotionText?.destroy()
    this.noMotionText = this.add.text(this.scale.width / 2, this.scale.height - 25, message, {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '12px', color: '#e9d5ff', align: 'center',
    }).setOrigin(0.5).setDepth(10)
    this.input.on('pointerdown', this.handleFallbackTap, this)
  }

  private handleFallbackTap(pointer: Phaser.Input.Pointer) {
    if (!this.fallbackActive || this.paused || this.gameOver) return
    if (Phaser.Math.Distance.Between(pointer.x, pointer.y, this.boxContainer.x, this.boxContainer.y) < 120) {
      this.registerShake()
    }
  }

  private registerShake() {
    if (this.gameOver) return
    this.shakeCount++
    this.progressText.setText(`${this.shakeCount} / ${this.shakeGoal}`)
    this.drawProgress()

    const pct = this.shakeCount / this.shakeGoal

    this.tweens.add({
      targets: this.boxContainer,
      x: this.boxContainer.x + Phaser.Math.Between(-10, 10),
      angle: Phaser.Math.Between(-8, 8),
      duration: 50, yoyo: true,
    })

    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)
    const colors = [primary, secondary, 0xfbbf24, 0xf472b6, 0x34d399]
    const particleCount = 2 + Math.floor(pct * 5)

    for (let i = 0; i < particleCount; i++) {
      this.particles.push({
        x: width / 2 + Phaser.Math.Between(-45, 45),
        y: height / 2 - 60,
        vx: Phaser.Math.Between(-120, 120),
        vy: Phaser.Math.Between(-220, -60),
        color: colors[Math.floor(Math.random() * colors.length)]!,
        life: 0.8 + Math.random() * 0.5,
        size: 3 + Math.random() * 5,
        type: Math.random() > 0.5 ? 'spark' : 'confetti',
      })
    }

    if (pct > 0.3 && Math.random() < pct * 0.5) {
      const cx = Phaser.Math.Between(-25, 25)
      const cy = Phaser.Math.Between(-15, 20)
      this.cracks.push({
        x1: width / 2 + cx, y1: height / 2 - 20 + cy,
        x2: width / 2 + cx + Phaser.Math.Between(-18, 18),
        y2: height / 2 - 20 + cy + Phaser.Math.Between(-12, 12),
      })
    }

    this.cameras.main.shake(40, pct * 0.003)

    if (pct < 0.33) this.msgText.setText('¡Sigue agitando!')
    else if (pct < 0.66) this.msgText.setText('¡Ya casi!')
    else this.msgText.setText('¡Un poco más!')

    if (this.shakeCount >= this.shakeGoal) {
      this.gameOver = true

      this.tweens.add({
        targets: this.boxContainer, scaleX: 1.5, scaleY: 1.5, alpha: 0,
        duration: 500, ease: 'Back.easeIn',
      })

      this.cameras.main.shake(500, 0.01)
      this.cameras.main.flash(300)

      for (let i = 0; i < 50; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = 100 + Math.random() * 250
        this.particles.push({
          x: width / 2, y: height / 2 - 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 100,
          color: colors[Math.floor(Math.random() * colors.length)]!,
          life: 1.5 + Math.random() * 1,
          size: 4 + Math.random() * 7,
          type: Math.random() > 0.4 ? 'confetti' : 'spark',
        })
      }

      this.time.delayedCall(1500, () => {
        this.scene.start('Victory', {
          config: this.gameConfig,
          victoryMessage: '¡Abriste tu regalo!',
        })
      })
    }
  }

  update(_time: number, delta: number) {
    if (this.paused) return
    const dt = delta / 1000
    this.time2 += dt

    this.gfx.clear()

    for (const star of this.bgStars) {
      const twinkle = 0.12 + Math.sin(this.time2 * star.speed + star.phase) * 0.12
      this.gfx.fillStyle(0xc4b5fd, twinkle)
      this.gfx.fillCircle(star.x, star.y, star.r)
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!
      p.x += p.vx * dt; p.y += p.vy * dt
      p.vy += 300 * dt; p.life -= dt
      if (p.life <= 0) { this.particles.splice(i, 1); continue }
      const alpha = Math.min(p.life * 2, 1)
      if (p.type === 'confetti') {
        const cos = Math.cos(this.time2 * 8 + i)
        this.gfx.fillStyle(p.color, alpha)
        this.gfx.fillRect(p.x, p.y, p.size * Math.abs(cos), p.size * 0.5)
      } else {
        this.gfx.fillStyle(p.color, alpha)
        this.gfx.fillCircle(p.x, p.y, p.size * alpha)
      }
    }

    this.crackGfx.clear()
    if (this.cracks.length > 0) {
      this.crackGfx.lineStyle(2, 0xffffff, 0.5)
      for (const crack of this.cracks) {
        this.crackGfx.lineBetween(crack.x1, crack.y1, crack.x2, crack.y2)
      }
    }

    if (!this.gameOver) {
      const pct = this.shakeCount / this.shakeGoal
      const primary = hexToNumber(this.gameConfig.primaryColor)
      this.glowGfx.clear()
      const glowAlpha = 0.1 + pct * 0.2 + Math.sin(this.time2 * 3) * 0.05
      this.glowGfx.fillStyle(primary, glowAlpha)
      this.glowGfx.fillEllipse(this.boxContainer.x, this.boxContainer.y, 140 + pct * 30, 110 + pct * 25)
    }
  }

  private drawProgress() {
    const { width } = this.scale
    const barW = 240
    const barH = 16
    const x = (width - barW) / 2
    const y = this.scale.height / 2 + 70
    const pct = Math.min(this.shakeCount / this.shakeGoal, 1)
    const primary = hexToNumber(this.gameConfig.primaryColor)

    this.progressBar.clear()
    this.progressBar.fillStyle(0x1e1145, 1)
    this.progressBar.fillRoundedRect(x, y, barW, barH, 8)
    this.progressBar.lineStyle(1, 0x4338ca, 0.5)
    this.progressBar.strokeRoundedRect(x, y, barW, barH, 8)
    if (pct > 0) {
      this.progressBar.fillStyle(primary, 1)
      this.progressBar.fillRoundedRect(x + 2, y + 2, (barW - 4) * pct, barH - 4, 6)
      this.progressBar.fillStyle(0xffffff, 0.2)
      this.progressBar.fillRoundedRect(x + 2, y + 2, (barW - 4) * pct, (barH - 4) / 2, 6)
    }
  }

  private createGiftBox(x: number, y: number, color: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y).setDepth(5)
    const g = this.add.graphics()

    g.fillStyle(0x000000, 0.3)
    g.fillRoundedRect(-47, -17, 100, 72, 8)

    g.fillStyle(color, 1)
    g.fillRoundedRect(-50, -20, 100, 70, 8)

    const brighter = Phaser.Display.Color.IntegerToColor(color).brighten(25).color
    g.fillStyle(brighter, 1)
    g.fillRoundedRect(-55, -32, 110, 28, 8)

    g.fillStyle(0xffffff, 0.1)
    g.fillRoundedRect(-48, -18, 96, 25, 6)

    g.fillStyle(0xfbbf24, 1)
    g.fillRect(-6, -32, 12, 102)
    g.fillRect(-55, 8, 110, 12)

    g.fillStyle(0xfbbf24, 1)
    g.fillEllipse(-18, -44, 24, 18)
    g.fillEllipse(18, -44, 24, 18)
    g.fillStyle(color, 0.4)
    g.fillEllipse(-18, -44, 12, 9)
    g.fillEllipse(18, -44, 12, 9)

    c.add(g)
    return c
  }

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
    if (this.motionHandler) {
      window.removeEventListener('devicemotion', this.motionHandler)
      this.motionHandler = null
    }
    this.input.off('pointerdown', this.handleFallbackTap, this)
  }

  destroy() { this.cleanup() }
}
