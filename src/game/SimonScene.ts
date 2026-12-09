import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'
import { addCommonPause } from './ui'

const DIFFICULTY_SETTINGS = {
  easy:   { rounds: 4 },
  normal: { rounds: 8 },
  hard:   { rounds: 12 },
}
const ROUNDS_TO_WIN_DEFAULT = 8
const COLORS = [0xe91e63, 0x2196f3, 0x4caf50, 0xffc107]
const FLASH_MS = 400
const GAP_MS = 200

interface RippleEffect { x: number; y: number; radius: number; color: number; life: number }

export default class SimonScene extends Phaser.Scene {
  private gameConfig: GameConfig = DEFAULT_CONFIG
  private sequence: number[] = []
  private playerIndex = 0
  private round = 0
  private playing = false
  private gameOver = false
  private buttons: Phaser.GameObjects.Graphics[] = []
  private overlays: Phaser.GameObjects.Graphics[] = []
  private roundText!: Phaser.GameObjects.Text
  private msgText!: Phaser.GameObjects.Text
  private bgStars: { x: number; y: number; r: number; phase: number; speed: number }[] = []
  private ripples: RippleEffect[] = []
  private gfx!: Phaser.GameObjects.Graphics
  private time2 = 0
  private streakText!: Phaser.GameObjects.Text
  private buttonPositions: { x: number; y: number }[] = []
  private roundsToWin = ROUNDS_TO_WIN_DEFAULT

  constructor() {
    super('Main')
  }

  init(data: { config?: GameConfig }) {
    if (data.config) this.gameConfig = { ...DEFAULT_CONFIG, ...data.config }
    this.roundsToWin = (DIFFICULTY_SETTINGS[this.gameConfig.difficulty] ?? DIFFICULTY_SETTINGS.easy).rounds
    this.sequence = []
    this.playerIndex = 0
    this.round = 0
    this.playing = false
    this.gameOver = false
    this.buttons = []
    this.overlays = []
    this.bgStars = []
    this.ripples = []
    this.time2 = 0
    this.buttonPositions = []
  }

  create() {
    addCommonPause(this)
    const { width, height } = this.scale
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0820).setOrigin(0.5)

    for (let i = 0; i < 40; i++) {
      this.bgStars.push({
        x: Math.random() * width, y: Math.random() * height,
        r: 0.3 + Math.random() * 1.5, phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 2,
      })
    }

    this.gfx = this.add.graphics().setDepth(1)

    this.add.text(width / 2, 35, `¡${this.gameConfig.recipientName}, repite la secuencia!`, {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '14px', fontStyle: 'bold',
      color: '#e9d5ff', align: 'center', wordWrap: { width: width - 40 },
      stroke: '#1e1b4b', strokeThickness: 2,
    }).setOrigin(0.5)

    this.roundText = this.add.text(width / 2, 65, this.roundLabel(), {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#c084fc',
      stroke: '#1e1b4b', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(10)

    this.streakText = this.add.text(width / 2, 90, '', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '14px', color: '#fbbf24',
    }).setOrigin(0.5).setDepth(10)

    this.msgText = this.add.text(width / 2, height - 50, 'Observa...', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#a78bfa',
      stroke: '#1e1b4b', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(10)
    this.add.text(width / 2, height - 22, 'Teclado: 1-4 o Q-W-E-R', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '11px', color: '#c4b5fd',
    }).setOrigin(0.5).setDepth(10)

    const cx = width / 2
    const cy = height / 2 + 20
    const size = 85
    const gap = 12
    const positions = [
      { x: cx - size / 2 - gap / 2, y: cy - size / 2 - gap / 2 },
      { x: cx + size / 2 + gap / 2, y: cy - size / 2 - gap / 2 },
      { x: cx - size / 2 - gap / 2, y: cy + size / 2 + gap / 2 },
      { x: cx + size / 2 + gap / 2, y: cy + size / 2 + gap / 2 },
    ]
    this.buttonPositions = positions

    for (let i = 0; i < 4; i++) {
      const p = positions[i]!

      const shadow = this.add.graphics()
      shadow.fillStyle(0x000000, 0.3)
      shadow.fillRoundedRect(p.x - size / 2 + 3, p.y - size / 2 + 3, size, size, 16)

      const bg = this.add.graphics()
      bg.fillStyle(COLORS[i]!, 0.35)
      bg.fillRoundedRect(p.x - size / 2, p.y - size / 2, size, size, 16)
      bg.lineStyle(2, COLORS[i]!, 0.3)
      bg.strokeRoundedRect(p.x - size / 2, p.y - size / 2, size, size, 16)
      this.buttons.push(bg)

      const ov = this.add.graphics()
      ov.fillStyle(COLORS[i]!, 1)
      ov.fillRoundedRect(p.x - size / 2, p.y - size / 2, size, size, 16)
      ov.fillStyle(0xffffff, 0.2)
      ov.fillRoundedRect(p.x - size / 2 + 6, p.y - size / 2 + 6, size - 12, size / 2 - 8, 10)
      ov.setAlpha(0).setDepth(3)
      this.overlays.push(ov)

      const zone = this.add.zone(p.x, p.y, size, size).setInteractive({ useHandCursor: true }).setDepth(4)
      zone.on('pointerdown', () => this.playerPress(i))
    }

    if (this.input.keyboard) {
      this.input.keyboard.on('keydown', (event: KeyboardEvent) => {
        const key = event.key.toLowerCase()
        const index = ['1', 'q', '2', 'w', '3', 'e', '4', 'r'].indexOf(key)
        if (index !== -1) {
          this.playerPress(Math.floor(index / 2))
          event.preventDefault()
        }
      })
    }

    const centerDot = this.add.graphics().setDepth(3)
    centerDot.fillStyle(0x1e1145, 1)
    centerDot.fillCircle(cx, cy, 18)
    centerDot.lineStyle(2, 0x4338ca, 0.5)
    centerDot.strokeCircle(cx, cy, 18)

    this.generateSounds()
    this.time.delayedCall(600, () => this.nextRound())
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000
    this.time2 += dt

    this.gfx.clear()

    for (const star of this.bgStars) {
      const twinkle = 0.1 + Math.sin(this.time2 * star.speed + star.phase) * 0.1
      this.gfx.fillStyle(0xc4b5fd, twinkle)
      this.gfx.fillCircle(star.x, star.y, star.r)
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i]!
      r.radius += 100 * dt
      r.life -= dt
      if (r.life <= 0) { this.ripples.splice(i, 1); continue }
      this.gfx.lineStyle(2, r.color, r.life * 0.4)
      this.gfx.strokeCircle(r.x, r.y, r.radius)
    }
  }

  private nextRound() {
    this.round++
    this.roundText.setText(this.roundLabel())
    this.sequence.push(Phaser.Math.Between(0, 3))
    this.playing = false
    this.playerIndex = 0
    this.msgText.setText('Observa...')
    this.playSequence()
  }

  private playSequence() {
    let delay = 0
    for (let i = 0; i < this.sequence.length; i++) {
      this.time.delayedCall(delay, () => this.flash(this.sequence[i]!))
      delay += FLASH_MS + GAP_MS
    }
    this.time.delayedCall(delay + 200, () => {
      this.playing = true
      this.msgText.setText('¡Tu turno!')
      this.tweens.add({
        targets: this.msgText, scaleX: 1.1, scaleY: 1.1,
        duration: 150, yoyo: true,
      })
      if (this.gameConfig.isPreview) this.autoplaySequence()
    })
  }

  private flash(idx: number) {
    const ov = this.overlays[idx]!
    this.tweens.add({ targets: ov, alpha: 1, duration: FLASH_MS / 2, yoyo: true })
    this.playTone(idx)
  }

  private playerPress(idx: number) {
    if (!this.playing || this.gameOver) return

    this.flash(idx)

    const p = this.buttonPositions[idx]!
    this.ripples.push({
      x: p.x, y: p.y, radius: 10,
      color: COLORS[idx]!, life: 0.6,
    })

    if (this.sequence[this.playerIndex] !== idx) {
      if (this.gameConfig.isPreview) {
        this.scene.start('Main', { config: this.gameConfig })
        return
      }
      this.gameOver = true
      this.cameras.main.shake(200, 0.006)
      this.showGameOver()
      return
    }

    this.playerIndex++
    if (this.playerIndex >= this.sequence.length) {
      this.playing = false
      if (this.round >= this.roundsToWin) {
        this.gameOver = true
        this.cameras.main.flash(400)
        this.time.delayedCall(400, () => {
          this.scene.start('Victory', {
            config: this.gameConfig,
            victoryMessage: '¡Completaste la secuencia!',
          })
        })
        return
      }
      this.msgText.setText('¡Correcto!')
      this.streakText.setText(`🔥 ${this.round} rondas perfectas`)
      this.tweens.add({ targets: this.streakText, scaleX: 1.2, scaleY: 1.2, duration: 150, yoyo: true })
      this.time.delayedCall(800, () => this.nextRound())
    }
  }

  private autoplaySequence() {
    for (let i = 0; i < this.sequence.length; i++) {
      this.time.delayedCall(600 * i, () => {
        if (!this.gameOver) this.playerPress(this.sequence[i]!)
      })
    }
  }

  private showGameOver() {
    const { width, height } = this.scale
    const primary = hexToNumber(this.gameConfig.primaryColor)
    this.msgText.setText('¡Secuencia incorrecta!')
    const c = this.add.container(0, 0).setDepth(20)
    c.add(this.add.rectangle(width / 2, height / 2, width, height, 0, 0.8))
    c.add(this.add.text(width / 2, height / 2 - 50, '¡Secuencia incorrecta!', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#f0abfc',
      stroke: '#1e1b4b', strokeThickness: 3,
    }).setOrigin(0.5))
    c.add(this.add.text(width / 2, height / 2 - 15, `Llegaste a la ronda ${this.round}`, {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '15px', color: '#c084fc',
    }).setOrigin(0.5))

    const btnY = height / 2 + 40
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

  private roundLabel(): string { return `🔔 Ronda ${this.round} / ${this.roundsToWin}` }

  private generateSounds() {
    const mgr = this.sound as Phaser.Sound.WebAudioSoundManager
    if (!this.sound.locked && mgr.context) {
      try {
        const ctx = mgr.context
        const freqs = [261, 329, 392, 523]
        for (let i = 0; i < 4; i++) {
          const sr = ctx.sampleRate
          const len = sr * 0.3
          const buf = ctx.createBuffer(1, len, sr)
          const d = buf.getChannelData(0)
          for (let j = 0; j < len; j++) {
            const t = j / sr
            d[j] = (Math.sin(freqs[i]! * 2 * Math.PI * t)
              + Math.sin(freqs[i]! * 2 * 2 * Math.PI * t) * 0.3) * Math.exp(-t * 6) * 0.25
          }
          this.cache.audio.add(`tone${i}`, buf)
        }
      } catch { /* no audio */ }
    }
  }

  private playTone(idx: number) {
    try {
      if (this.cache.audio.exists(`tone${idx}`)) {
        this.sound.play(`tone${idx}`, { volume: 0.3 })
      }
    } catch { /* ignore */ }
  }
}
