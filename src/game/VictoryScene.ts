import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'
import { dedicationForEdition } from './edition'
import { isReducedMotion } from './ui'

interface Firework {
  x: number; y: number; vx: number; vy: number
  color: number; trail: { x: number; y: number; alpha: number }[]
  exploded: boolean; life: number
}

interface Particle {
  x: number; y: number; vx: number; vy: number
  color: number; life: number; maxLife: number; size: number
  type: 'confetti' | 'spark' | 'ring'
  rotation: number; rotSpeed: number
}

export default class VictoryScene extends Phaser.Scene {
  private gameConfig: GameConfig = DEFAULT_CONFIG
  private victoryMessage = '¡Atrapaste todos los corazones!'
  private fireworks: Firework[] = []
  private particles: Particle[] = []
  private gfx!: Phaser.GameObjects.Graphics
  private fireworkTimer = 0
  private confettiTimer = 0
  private titleText!: Phaser.GameObjects.Text
  private messageText!: Phaser.GameObjects.Text
  private dedicationText!: Phaser.GameObjects.Text
  private senderText!: Phaser.GameObjects.Text
  private bgStars: { x: number; y: number; r: number; phase: number; speed: number }[] = []
  private time2 = 0

  constructor() {
    super('Victory')
  }

  init(data: { config?: GameConfig; victoryMessage?: string }) {
    if (data.config) this.gameConfig = { ...DEFAULT_CONFIG, ...data.config }
    if (data.victoryMessage) this.victoryMessage = data.victoryMessage
    this.fireworks = []
    this.particles = []
    this.bgStars = []
    this.fireworkTimer = 0
    this.confettiTimer = 0
    this.time2 = 0

    if (this.gameConfig.isPreview) {
      this.scene.start('Main', { config: this.gameConfig })
      return
    }
  }

  create() {
    const { width, height } = this.scale
    const reducedMotion = isReducedMotion(this)
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)

    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0820).setOrigin(0.5)

    for (let i = 0; i < 80; i++) {
      this.bgStars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.3 + Math.random() * 2,
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 2,
      })
    }

    this.gfx = this.add.graphics().setDepth(2)

    const centerY = height / 2

    this.titleText = this.add
      .text(width / 2, centerY - 100, `¡${this.gameConfig.recipientName}!`, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#7c3aed',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0)
      .setScale(0.3)

    this.tweens.add({
      targets: this.titleText,
      alpha: 1, scaleX: 1, scaleY: 1,
      duration: reducedMotion ? 0 : 800,
      ease: 'Back.easeOut',
    })

    this.messageText = this.add
      .text(width / 2, centerY - 55, this.victoryMessage, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '17px',
        color: '#e9d5ff',
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0)

    this.tweens.add({
      targets: this.messageText,
      alpha: 1, y: centerY - 50,
      duration: reducedMotion ? 0 : 600,
      delay: reducedMotion ? 0 : 400,
      ease: 'Power2',
    })

    const isDemo = !!this.gameConfig.isDemo
    const dedWidth = Math.min(width - 50, 360)
    const dedBoxH = isDemo ? 110 : 90
    const dedBox = this.add.graphics().setDepth(5).setAlpha(0)
    dedBox.fillStyle(0x1e1145, 0.8)
    dedBox.fillRoundedRect(width / 2 - dedWidth / 2, centerY - 15, dedWidth, dedBoxH, 16)
    dedBox.lineStyle(2, primary, 0.5)
    dedBox.strokeRoundedRect(width / 2 - dedWidth / 2, centerY - 15, dedWidth, dedBoxH, 16)

    this.tweens.add({
      targets: dedBox,
      alpha: 1,
      duration: reducedMotion ? 0 : 600,
      delay: reducedMotion ? 0 : 700,
    })

    if (isDemo) {
      const blurredDed = this.gameConfig.dedication.length > 8
        ? this.gameConfig.dedication.slice(0, 4) + '••••••••••••'
        : '••••••••••••••'

      this.dedicationText = this.add
        .text(width / 2, centerY + 15, `"${blurredDed}"`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          color: '#e9d5ff',
          align: 'center',
          wordWrap: { width: dedWidth - 40 },
          fontStyle: 'italic',
          lineSpacing: 4,
        })
        .setOrigin(0.5)
        .setDepth(10)
        .setAlpha(0)

      this.senderText = this.add
        .text(width / 2, centerY + 45, '— ••••••••', {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          color: '#c084fc',
          fontStyle: 'italic',
        })
        .setOrigin(0.5)
        .setDepth(10)
        .setAlpha(0)

      const ctaText = this.add
        .text(width / 2, centerY + 78, '🔒  Compra para ver el mensaje completo', {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '12px',
          color: '#fbbf24',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(10)
        .setAlpha(0)

      this.tweens.add({ targets: this.dedicationText, alpha: 0.5, duration: 600, delay: 900 })
      this.tweens.add({ targets: this.senderText, alpha: 0.4, duration: 500, delay: 1000 })
      this.tweens.add({ targets: ctaText, alpha: 1, duration: 500, delay: 1200 })
    } else {
      this.dedicationText = this.add
        .text(width / 2, centerY + 30, `"${dedicationForEdition(this.gameConfig.dedication)}"`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          color: '#e9d5ff',
          align: 'center',
          wordWrap: { width: dedWidth - 40 },
          fontStyle: 'italic',
          lineSpacing: 4,
        })
        .setOrigin(0.5)
        .setDepth(10)
        .setAlpha(0)

      this.tweens.add({
        targets: this.dedicationText,
        alpha: 1,
        duration: 600,
        delay: 900,
      })

      this.senderText = this.add
        .text(width / 2, centerY + 100, `— ${this.gameConfig.senderName}`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          color: '#c084fc',
          fontStyle: 'italic',
        })
        .setOrigin(0.5)
        .setDepth(10)
        .setAlpha(0)

      this.tweens.add({
        targets: this.senderText,
        alpha: 1,
        duration: 500,
        delay: 1200,
      })
    }

    const btnY = centerY + 155
    const btnContainer = this.add.container(width / 2, btnY).setDepth(10).setAlpha(0).setScale(0.8)

    const btnGlow = this.add.graphics()
    btnGlow.fillStyle(primary, 0.3)
    btnGlow.fillRoundedRect(-95, -25, 190, 50, 14)
    const btnBg = this.add.graphics()
    btnBg.fillStyle(primary, 1)
    btnBg.fillRoundedRect(-85, -20, 170, 40, 10)
    const btnText = this.add
      .text(0, 0, '▶  Jugar de nuevo', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)

    btnContainer.add([btnGlow, btnBg, btnText])

    this.tweens.add({
      targets: btnContainer,
      alpha: 1, scaleX: 1, scaleY: 1,
      duration: 500,
      delay: 1500,
      ease: 'Back.easeOut',
    })

    this.tweens.add({
      targets: btnGlow,
      alpha: 0.3,
      scaleX: 1.08,
      scaleY: 1.08,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })

    this.add
      .zone(width / 2, btnY, 180, 44)
      .setDepth(11)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        this.tweens.add({ targets: btnContainer, scaleX: 1.05, scaleY: 1.05, duration: 150 })
      })
      .on('pointerout', () => {
        this.tweens.add({ targets: btnContainer, scaleX: 1, scaleY: 1, duration: 150 })
      })
      .on('pointerdown', () => {
        this.scene.start('Main', { config: this.gameConfig })
      })

    for (let i = 0; i < (reducedMotion ? 0 : 5); i++) {
      this.time.delayedCall(200 + i * 400, () => {
        this.launchFirework(width, height, primary, secondary)
      })
    }

    this.generateVictorySound()
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000
    this.time2 += dt
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    const secondary = hexToNumber(this.gameConfig.secondaryColor)

    this.fireworkTimer += dt
    if (this.fireworkTimer > 0.8) {
      this.fireworkTimer = 0
      this.launchFirework(width, height, primary, secondary)
    }

    this.confettiTimer += dt
    if (this.confettiTimer > 0.15) {
      this.confettiTimer = 0
      this.spawnConfetti(width, primary, secondary)
    }

    this.gfx.clear()

    for (const star of this.bgStars) {
      const twinkle = 0.3 + Math.sin(this.time2 * star.speed + star.phase) * 0.3
      this.gfx.fillStyle(0xc4b5fd, twinkle)
      this.gfx.fillCircle(star.x, star.y, star.r)
    }

    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i]!
      if (!fw.exploded) {
        fw.x += fw.vx * dt
        fw.y += fw.vy * dt
        fw.vy += 50 * dt
        fw.life -= dt

        fw.trail.push({ x: fw.x, y: fw.y, alpha: 1 })
        if (fw.trail.length > 12) fw.trail.shift()

        for (let t = 0; t < fw.trail.length; t++) {
          const tr = fw.trail[t]!
          tr.alpha -= dt * 3
          if (tr.alpha > 0) {
            this.gfx.fillStyle(fw.color, tr.alpha * 0.6)
            this.gfx.fillCircle(tr.x, tr.y, 2)
          }
        }

        this.gfx.fillStyle(0xffffff, 1)
        this.gfx.fillCircle(fw.x, fw.y, 3)

        if (fw.life <= 0 || fw.vy > -50) {
          fw.exploded = true
          this.explodeFirework(fw.x, fw.y, fw.color)
          this.fireworks.splice(i, 1)
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy += 180 * dt
      p.life -= dt
      p.rotation += p.rotSpeed * dt

      if (p.life <= 0) {
        this.particles.splice(i, 1)
        continue
      }

      const alpha = Math.min(p.life / p.maxLife * 2, 1)

      if (p.type === 'spark') {
        this.gfx.fillStyle(p.color, alpha)
        this.gfx.fillCircle(p.x, p.y, p.size * (p.life / p.maxLife))
      } else if (p.type === 'ring') {
        this.gfx.lineStyle(1.5, p.color, alpha * 0.5)
        this.gfx.strokeCircle(p.x, p.y, p.size * (1 - p.life / p.maxLife) * 3)
      } else {
        this.gfx.save()
        this.gfx.fillStyle(p.color, alpha)
        const s = p.size
        const cos = Math.cos(p.rotation)
        const hw = s * 1.5 * cos
        this.gfx.fillRect(p.x - Math.abs(hw) / 2, p.y - s / 2, Math.abs(hw) + 1, s)
        this.gfx.restore()
      }
    }

    if (this.titleText) {
      const glow = 0.6 + Math.sin(this.time2 * 3) * 0.4
      this.titleText.setStroke('#7c3aed', 2 + glow * 3)
    }
  }

  private launchFirework(w: number, h: number, primary: number, secondary: number) {
    const colors = [primary, secondary, 0xfbbf24, 0xf472b6, 0x34d399, 0x60a5fa, 0xfb923c, 0xc084fc]
    this.fireworks.push({
      x: Phaser.Math.Between(60, w - 60),
      y: h + 10,
      vx: Phaser.Math.Between(-30, 30),
      vy: -(350 + Math.random() * 200),
      color: colors[Math.floor(Math.random() * colors.length)]!,
      trail: [],
      exploded: false,
      life: 1.5,
    })
  }

  private explodeFirework(x: number, y: number, color: number) {
    const count = 30 + Math.floor(Math.random() * 20)
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3
      const speed = 80 + Math.random() * 160
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        color: Math.random() > 0.3 ? color : 0xffffff,
        life: 0.8 + Math.random() * 1.2,
        maxLife: 2,
        size: 1.5 + Math.random() * 2.5,
        type: Math.random() > 0.2 ? 'spark' : 'confetti',
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 10,
      })
    }

    this.particles.push({
      x, y, vx: 0, vy: 0,
      color,
      life: 0.6, maxLife: 0.6,
      size: 20, type: 'ring',
      rotation: 0, rotSpeed: 0,
    })

    this.playFireworkSound()
  }

  private spawnConfetti(w: number, primary: number, secondary: number) {
    const colors = [primary, secondary, 0xfbbf24, 0xf472b6, 0x34d399, 0x60a5fa, 0xfb923c, 0xe879f9]
    for (let i = 0; i < 2; i++) {
      this.particles.push({
        x: Math.random() * w,
        y: -10,
        vx: (Math.random() - 0.5) * 60,
        vy: 30 + Math.random() * 40,
        color: colors[Math.floor(Math.random() * colors.length)]!,
        life: 5 + Math.random() * 3,
        maxLife: 8,
        size: 3 + Math.random() * 4,
        type: 'confetti',
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 8,
      })
    }
  }

  private generateVictorySound() {
    const mgr = this.sound as Phaser.Sound.WebAudioSoundManager
    if (!this.sound.locked && mgr.context) {
      try {
        const ctx = mgr.context
        const sr = ctx.sampleRate
        const len = sr * 0.6
        const buf = ctx.createBuffer(1, len, sr)
        const d = buf.getChannelData(0)
        const notes = [523, 659, 784, 1047]
        for (let i = 0; i < len; i++) {
          const t = i / sr
          let v = 0
          for (let n = 0; n < notes.length; n++) {
            const noteStart = n * 0.12
            if (t >= noteStart) {
              const nt = t - noteStart
              v += Math.sin(notes[n]! * 2 * Math.PI * nt) * Math.exp(-nt * 6) * 0.15
            }
          }
          d[i] = v
        }
        this.cache.audio.add('victory', buf)
        this.sound.play('victory', { volume: 0.4 })

        const popLen = sr * 0.15
        const popBuf = ctx.createBuffer(1, popLen, sr)
        const pd = popBuf.getChannelData(0)
        for (let i = 0; i < popLen; i++) {
          const t = i / sr
          pd[i] = (Math.random() * 2 - 1) * Math.exp(-t * 30) * 0.12
            + Math.sin(1200 * 2 * Math.PI * t * Math.exp(-t * 15)) * Math.exp(-t * 20) * 0.08
        }
        this.cache.audio.add('fwpop', popBuf)
      } catch { /* no audio */ }
    }
  }

  private playFireworkSound() {
    if (this.cache.audio.exists('fwpop')) {
      try {
        this.sound.play('fwpop', { volume: 0.15 + Math.random() * 0.1 })
      } catch { /* ignore */ }
    }
  }
}
