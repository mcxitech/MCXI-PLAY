import Phaser from 'phaser'
import type { GameConfig } from './config'
import { DEFAULT_CONFIG, hexToNumber } from './config'
import { addCommonPause } from './ui'

const DIFFICULTY_GRID = {
  easy:   { cols: 3, rows: 2 },
  normal: { cols: 4, rows: 3 },
  hard:   { cols: 4, rows: 4 },
}

interface Card {
  container: Phaser.GameObjects.Container
  symbol: number
  faceUp: boolean
  matched: boolean
  glow: Phaser.GameObjects.Graphics
  face: Phaser.GameObjects.Graphics
  symbolGfx: Phaser.GameObjects.Graphics
  back: Phaser.GameObjects.Graphics
  qMark: Phaser.GameObjects.Text
  pattern: Phaser.GameObjects.Graphics
}

interface MatchParticle { x: number; y: number; vx: number; vy: number; life: number; color: number; size: number }

export default class MemoryScene extends Phaser.Scene {
  private gameConfig: GameConfig = DEFAULT_CONFIG
  private cards: Card[] = []
  private flippedCards: Card[] = []
  private canFlip = true
  private matchedPairs = 0
  private moves = 0
  private movesText!: Phaser.GameObjects.Text
  private soundEnabled = true
  private matchSound!: Phaser.Sound.NoAudioSound | Phaser.Sound.HTML5AudioSound | Phaser.Sound.WebAudioSound
  private matchParticles: MatchParticle[] = []
  private gfx!: Phaser.GameObjects.Graphics
  private bgStars: { x: number; y: number; r: number; phase: number; speed: number }[] = []
  private time2 = 0
  private streakText!: Phaser.GameObjects.Text
  private streak = 0
  private cols = 4
  private rows = 3
  private totalPairs = 6
  private autoMemory: Map<number, number> = new Map()
  private selectedCard = 0
  private selectionGfx!: Phaser.GameObjects.Graphics

  constructor() {
    super('Main')
  }

  init(data: { config?: GameConfig }) {
    if (data.config) this.gameConfig = { ...DEFAULT_CONFIG, ...data.config }
    const grid = DIFFICULTY_GRID[this.gameConfig.difficulty] ?? DIFFICULTY_GRID.easy
    this.cols = grid.cols
    this.rows = grid.rows
    this.totalPairs = (grid.cols * grid.rows) / 2
    this.cards = []
    this.flippedCards = []
    this.canFlip = true
    this.matchedPairs = 0
    this.moves = 0
    this.matchParticles = []
    this.bgStars = []
    this.time2 = 0
    this.streak = 0
    this.autoMemory = new Map()
    this.selectedCard = 0
  }

  create() {
    addCommonPause(this)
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

    this.gfx = this.add.graphics().setDepth(15)
    this.selectionGfx = this.add.graphics().setDepth(16)

    this.add
      .text(width / 2, 28, `¡Encuentra las parejas, ${this.gameConfig.recipientName}!`, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px', fontStyle: 'bold', color: '#e9d5ff',
        align: 'center', wordWrap: { width: width - 40 },
        stroke: '#1e1b4b', strokeThickness: 2,
      })
      .setOrigin(0.5)

    this.movesText = this.add
      .text(16, 52, this.movesLabel(), {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px', color: '#c084fc',
      })
      .setDepth(10)

    this.streakText = this.add
      .text(width - 16, 52, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px', fontStyle: 'bold', color: '#fbbf24',
      })
      .setOrigin(1, 0).setDepth(10)

    this.add.text(width / 2, height - 18, 'Flechas: elegir · Enter/Espacio: voltear · 1-9: carta', {
      fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '11px', color: '#c4b5fd',
    }).setOrigin(0.5).setDepth(10)

    const symbols = this.shuffleArray([...Array(this.totalPairs).keys(), ...Array(this.totalPairs).keys()])

    const cardW = 70
    const cardH = 90
    const gapX = 14
    const gapY = 14
    const gridW = this.cols * cardW + (this.cols - 1) * gapX
    const gridH = this.rows * cardH + (this.rows - 1) * gapY
    const startX = (width - gridW) / 2 + cardW / 2
    const startY = (height - gridH) / 2 + cardH / 2 + 20

    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const idx = row * this.cols + col
        const x = startX + col * (cardW + gapX)
        const y = startY + row * (cardH + gapY)
        const symbol = symbols[idx]!
        this.createCard(x, y, cardW, cardH, symbol, primary, secondary, idx)
      }
    }

    if (this.input.keyboard) {
      this.input.keyboard.on('keydown', (event: KeyboardEvent) => {
        const key = event.key.toLowerCase()
        if (key === 'arrowleft' || key === 'arrowup') {
          this.moveSelection(key === 'arrowleft' ? -1 : -this.cols)
          event.preventDefault()
        } else if (key === 'arrowright' || key === 'arrowdown') {
          this.moveSelection(key === 'arrowright' ? 1 : this.cols)
          event.preventDefault()
        } else if (key === 'enter' || key === ' ') {
          this.flipSelectedCard()
          event.preventDefault()
        } else if (/^[1-9]$/.test(key)) {
          const index = Number(key) - 1
          if (index < this.cards.length) {
            this.selectedCard = index
            this.flipSelectedCard()
          }
          event.preventDefault()
        }
      })
    }

    this.generateMatchSound()

    if (this.gameConfig.isPreview) {
      this.time.addEvent({
        delay: 800,
        loop: true,
        callback: () => this.autoPlay(),
      })
    }
  }

  private autoPlay() {
    if (!this.canFlip) return
    const unmatched = this.cards.filter(c => !c.matched && !c.faceUp)
    if (unmatched.length === 0) return

    if (this.flippedCards.length === 0) {
      const known = unmatched.find(c => {
        const remembered = this.autoMemory.get(c.symbol)
        if (remembered === undefined) return false
        const partner = this.cards[remembered]
        return partner && !partner.matched && !partner.faceUp && partner !== c
      })
      const pick = known ?? unmatched[Math.floor(Math.random() * unmatched.length)]!
      this.autoMemory.set(pick.symbol, this.cards.indexOf(pick))
      this.flipCard(pick, pick.face, pick.symbolGfx, pick.back, pick.qMark, pick.pattern)
    } else if (this.flippedCards.length === 1) {
      const first = this.flippedCards[0]!
      const remembered = this.autoMemory.get(first.symbol)
      let pick: Card | undefined
      if (remembered !== undefined) {
        const partner = this.cards[remembered]
        if (partner && !partner.matched && !partner.faceUp && partner !== first) {
          pick = partner
        }
      }
      if (!pick) {
        pick = unmatched[Math.floor(Math.random() * unmatched.length)]!
      }
      this.autoMemory.set(pick.symbol, this.cards.indexOf(pick))
      this.flipCard(pick, pick.face, pick.symbolGfx, pick.back, pick.qMark, pick.pattern)
    }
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

    for (let i = this.matchParticles.length - 1; i >= 0; i--) {
      const p = this.matchParticles[i]!
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 150 * dt; p.life -= dt
      if (p.life <= 0) { this.matchParticles.splice(i, 1); continue }
      this.gfx.fillStyle(p.color, p.life * 1.5)
      this.gfx.fillCircle(p.x, p.y, p.size * p.life)
    }

    for (const card of this.cards) {
      if (card.matched && !card.faceUp) continue
      if (card.matched) {
        const pulse = 0.3 + Math.sin(this.time2 * 3 + card.symbol) * 0.15
        card.glow.setAlpha(pulse)
      }
    }

    this.selectionGfx.clear()
    const selected = this.cards[this.selectedCard]
    if (selected && !selected.matched) {
      this.selectionGfx.lineStyle(3, 0xfbbf24, 0.95)
      this.selectionGfx.strokeRoundedRect(selected.container.x - 38, selected.container.y - 48, 76, 96, 12)
    }
  }

  private moveSelection(delta: number) {
    const row = Math.floor(this.selectedCard / this.cols)
    const col = this.selectedCard % this.cols
    const nextRow = delta < -1 ? Math.max(0, row - 1) : delta > 1 ? Math.min(this.rows - 1, row + 1) : row
    const nextCol = delta === -1 ? Math.max(0, col - 1) : delta === 1 ? Math.min(this.cols - 1, col + 1) : col
    this.selectedCard = nextRow * this.cols + nextCol
  }

  private flipSelectedCard() {
    const card = this.cards[this.selectedCard]
    if (card) this.flipCard(card, card.face, card.symbolGfx, card.back, card.qMark, card.pattern)
  }

  private createCard(x: number, y: number, w: number, h: number, symbol: number, primary: number, secondary: number, idx: number) {
    const c = this.add.container(x, y)

    const shadow = this.add.graphics()
    shadow.fillStyle(0x000000, 0.3)
    shadow.fillRoundedRect(-w / 2 + 3, -h / 2 + 3, w, h, 10)

    const back = this.add.graphics()
    back.fillStyle(0x1e1145, 1)
    back.fillRoundedRect(-w / 2, -h / 2, w, h, 10)
    back.lineStyle(2, 0x4338ca, 0.8)
    back.strokeRoundedRect(-w / 2, -h / 2, w, h, 10)

    const pattern = this.add.graphics()
    pattern.fillStyle(0x3730a3, 0.3)
    for (let py = -h / 2 + 10; py < h / 2 - 5; py += 12) {
      for (let px = -w / 2 + 10; px < w / 2 - 5; px += 12) {
        pattern.fillCircle(px, py, 1.5)
      }
    }

    const qMark = this.add
      .text(0, 0, '?', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '30px', fontStyle: 'bold', color: '#6366f1',
      })
      .setOrigin(0.5)

    const face = this.add.graphics()
    face.fillStyle(0x0f0a2a, 1)
    face.fillRoundedRect(-w / 2, -h / 2, w, h, 10)
    face.lineStyle(2, primary, 0.8)
    face.strokeRoundedRect(-w / 2, -h / 2, w, h, 10)

    const symbolGfx = this.drawSymbol(symbol, primary, secondary)
    face.setVisible(false)
    symbolGfx.setVisible(false)

    const glow = this.add.graphics()
    glow.fillStyle(primary, 0.4)
    glow.fillRoundedRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 14)
    glow.setAlpha(0)

    c.add([shadow, glow, back, pattern, qMark, face, symbolGfx])

    c.setAlpha(0).setScale(0.5)
    this.tweens.add({
      targets: c, alpha: 1, scaleX: 1, scaleY: 1,
      duration: 300, delay: idx * 50, ease: 'Back.easeOut',
    })

    const card: Card = { container: c, symbol, faceUp: false, matched: false, glow, face, symbolGfx, back, qMark, pattern }
    this.cards.push(card)

    const hitZone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true })
    hitZone.on('pointerdown', () => this.flipCard(card, face, symbolGfx, back, qMark, pattern))
  }

  private drawSymbol(symbol: number, primary: number, secondary: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics()
    const colors = [primary, secondary, 0xf472b6, 0xa78bfa, 0x34d399, 0xfbbf24]
    const color = colors[symbol % colors.length]!

    switch (symbol) {
      case 0:
        g.fillStyle(color, 1)
        g.fillCircle(-9, -6, 10)
        g.fillCircle(9, -6, 10)
        g.fillTriangleShape(new Phaser.Geom.Triangle(-19, -4, 19, -4, 0, 20))
        g.fillStyle(0xffffff, 0.3)
        g.fillCircle(-7, -9, 3)
        break
      case 1:
        g.fillStyle(color, 1)
        this.fillStar(g, 0, 0, 20, 10, 5)
        g.fillStyle(0xffffff, 0.25)
        this.fillStar(g, -3, -4, 8, 4, 5)
        break
      case 2:
        g.fillStyle(color, 1)
        g.fillTriangleShape(new Phaser.Geom.Triangle(0, -20, 16, 0, 0, 20))
        g.fillTriangleShape(new Phaser.Geom.Triangle(0, -20, -16, 0, 0, 20))
        g.fillStyle(0xffffff, 0.2)
        g.fillTriangleShape(new Phaser.Geom.Triangle(0, -16, 10, -2, 0, 2))
        break
      case 3:
        g.fillStyle(color, 1)
        g.fillCircle(0, 0, 18)
        g.fillStyle(0x0f0a2a, 1)
        g.fillCircle(0, 0, 10)
        g.fillStyle(0xffffff, 0.2)
        g.fillCircle(-5, -5, 4)
        break
      case 4:
        g.fillStyle(color, 1)
        g.fillCircle(0, 0, 18)
        g.fillStyle(0x0f0a2a, 1)
        g.fillCircle(9, -5, 15)
        break
      case 5:
        g.fillStyle(color, 1)
        g.fillRect(-16, -5, 32, 22)
        g.fillRect(-18, -9, 36, 9)
        g.fillStyle(0x0f0a2a, 1)
        g.fillRect(-2, -9, 4, 31)
        g.fillStyle(0xfbbf24, 1)
        g.fillEllipse(-8, -15, 12, 10)
        g.fillEllipse(8, -15, 12, 10)
        break
    }
    return g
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

  private flipCard(
    card: Card,
    face: Phaser.GameObjects.Graphics,
    symbolGfx: Phaser.GameObjects.Graphics,
    back: Phaser.GameObjects.Graphics,
    qMark: Phaser.GameObjects.Text,
    pattern: Phaser.GameObjects.Graphics,
  ) {
    if (!this.canFlip || card.faceUp || card.matched) return

    card.faceUp = true

    this.tweens.add({
      targets: card.container,
      scaleX: 0,
      duration: 120,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        back.setVisible(false)
        qMark.setVisible(false)
        pattern.setVisible(false)
        face.setVisible(true)
        symbolGfx.setVisible(true)
        this.tweens.add({
          targets: card.container,
          scaleX: 1,
          duration: 120,
          ease: 'Cubic.easeOut',
        })
      },
    })

    this.flippedCards.push(card)

    if (this.flippedCards.length === 2) {
      this.canFlip = false
      this.moves++
      this.movesText.setText(this.movesLabel())

      const [a, b] = this.flippedCards as [Card, Card]
      if (a.symbol === b.symbol) {
        this.matchedPairs++
        this.streak++
        this.flippedCards = []
        this.playMatchSound()

        if (this.streak > 1) {
          this.streakText.setText(`🔥 x${this.streak}`)
          this.tweens.add({
            targets: this.streakText, scaleX: 1.3, scaleY: 1.3,
            duration: 150, yoyo: true,
          })
        }

        a.glow.setAlpha(0.5)
        b.glow.setAlpha(0.5)

        const primary = hexToNumber(this.gameConfig.primaryColor)
        for (const matched of [a, b]) {
          for (let j = 0; j < 8; j++) {
            const angle = Math.random() * Math.PI * 2
            const speed = 50 + Math.random() * 80
            this.matchParticles.push({
              x: matched.container.x, y: matched.container.y,
              vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
              life: 0.6 + Math.random() * 0.4,
              color: Math.random() > 0.5 ? primary : 0xfbbf24,
              size: 2 + Math.random() * 3,
            })
          }
        }

        this.tweens.add({
          targets: [a.container, b.container],
          scaleX: 1.1, scaleY: 1.1,
          duration: 150, yoyo: true,
          onComplete: () => {
            this.tweens.add({
              targets: [a.container, b.container],
              alpha: 0.7, duration: 300,
            })
          },
        })

        a.matched = true
        b.matched = true

        this.time.delayedCall(400, () => {
          this.canFlip = true
          if (this.matchedPairs >= this.totalPairs) {
            this.cameras.main.flash(400)
            this.time.delayedCall(400, () => {
              this.scene.start('Victory', {
                config: this.gameConfig,
                victoryMessage: '¡Encontraste todas las parejas!',
              })
            })
          }
        })
      } else {
        this.streak = 0
        this.streakText.setText('')
        this.time.delayedCall(800, () => {
          for (const c of this.flippedCards) {
            this.tweens.add({
              targets: c.container,
              scaleX: 0,
              duration: 120,
              onComplete: () => {
                c.faceUp = false
                const children = c.container.list as Phaser.GameObjects.GameObject[]
                ;(children[2] as Phaser.GameObjects.Graphics).setVisible(true) // back
                ;(children[3] as Phaser.GameObjects.Graphics).setVisible(true) // pattern
                ;(children[4] as Phaser.GameObjects.Text).setVisible(true) // qMark
                ;(children[5] as Phaser.GameObjects.Graphics).setVisible(false) // face
                ;(children[6] as Phaser.GameObjects.Graphics).setVisible(false) // symbol
                this.tweens.add({
                  targets: c.container,
                  scaleX: 1,
                  duration: 120,
                })
              },
            })
          }
          this.flippedCards = []
          this.time.delayedCall(250, () => { this.canFlip = true })
        })
      }
    }
  }

  private shuffleArray<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j]!, arr[i]!]
    }
    return arr
  }

  private movesLabel(): string { return `🃏 Movimientos: ${this.moves}` }

  private generateMatchSound() {
    const mgr = this.sound as Phaser.Sound.WebAudioSoundManager
    if (!this.sound.locked && mgr.context) {
      try {
        const ctx = mgr.context
        const sr = ctx.sampleRate
        const len = sr * 0.25
        const buffer = ctx.createBuffer(1, len, sr)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < len; i++) {
          const t = i / sr
          data[i] = (Math.sin(660 * 2 * Math.PI * t) + Math.sin(880 * 2 * Math.PI * t) + Math.sin(1100 * 2 * Math.PI * t) * 0.5) * Math.exp(-t * 12) * 0.15
        }
        this.cache.audio.add('match', buffer)
        this.matchSound = this.sound.add('match', { volume: 0.4 })
      } catch { /* no audio */ }
    }
  }

  private playMatchSound() {
    if (this.soundEnabled && this.matchSound) {
      try { this.matchSound.play() } catch { /* ignore */ }
    }
  }
}
