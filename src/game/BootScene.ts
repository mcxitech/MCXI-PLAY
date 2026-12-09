import Phaser from 'phaser'

export default class BootScene extends Phaser.Scene {
  private particles: { x: number; y: number; vx: number; vy: number; alpha: number; size: number; color: number }[] = []
  private gfx!: Phaser.GameObjects.Graphics
  private time2 = 0

  constructor() {
    super('Boot')
  }

  create() {
    const { width, height } = this.scale
    if (this.registry.get('reducedMotion') === true) {
      this.scene.start('Main', { config: this.registry.get('gameConfig') })
      return
    }

    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0820).setOrigin(0.5)

    const starGfx = this.add.graphics()
    for (let i = 0; i < 60; i++) {
      const alpha = 0.1 + Math.random() * 0.4
      starGfx.fillStyle(0xc4b5fd, alpha)
      starGfx.fillCircle(Math.random() * width, Math.random() * height, 0.3 + Math.random() * 1.5)
    }

    this.gfx = this.add.graphics().setDepth(5)

    const logoY = height / 2 - 50

    const logoIcon = this.add.graphics().setDepth(10)
    logoIcon.fillStyle(0x7c3aed, 1)
    logoIcon.fillRoundedRect(width / 2 - 25, logoY - 25, 50, 50, 12)
    logoIcon.fillStyle(0xffffff, 0.9)
    const triSize = 14
    logoIcon.fillTriangleShape(new Phaser.Geom.Triangle(
      width / 2 - triSize / 2 + 3, logoY - triSize + 2,
      width / 2 - triSize / 2 + 3, logoY + triSize - 2,
      width / 2 + triSize / 2 + 3, logoY,
    ))
    logoIcon.setAlpha(0).setScale(0.5)

    this.tweens.add({
      targets: logoIcon,
      alpha: 1, scaleX: 1, scaleY: 1,
      duration: 500,
      ease: 'Back.easeOut',
    })

    const logoText = this.add
      .text(width / 2, logoY + 45, 'MCXI PLAY', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#c4b5fd',
        letterSpacing: 4,
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0)

    this.tweens.add({
      targets: logoText,
      alpha: 1,
      duration: 400,
      delay: 300,
    })

    const barW = 220
    const barH = 8
    const barX = width / 2 - barW / 2
    const barY = height / 2 + 40

    const barBg = this.add.graphics().setDepth(10)
    barBg.fillStyle(0x1e1145, 1)
    barBg.fillRoundedRect(barX, barY, barW, barH, 4)
    barBg.setAlpha(0)

    this.tweens.add({
      targets: barBg,
      alpha: 1,
      duration: 300,
      delay: 500,
    })

    const barFill = this.add.graphics().setDepth(11)

    const loadingText = this.add
      .text(width / 2, barY + 25, 'Preparando tu regalo...', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '13px',
        color: '#a78bfa',
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0)

    this.tweens.add({
      targets: loadingText,
      alpha: 0.8,
      duration: 300,
      delay: 600,
    })

    const progress = { value: 0 }
    this.tweens.add({
      targets: progress,
      value: 1,
      duration: 1200,
      delay: 600,
      ease: 'Cubic.easeInOut',
      onUpdate: () => {
        barFill.clear()
        const fillW = (barW - 4) * progress.value
        if (fillW > 0) {
          barFill.fillStyle(0x7c3aed, 1)
          barFill.fillRoundedRect(barX + 2, barY + 2, fillW, barH - 4, 2)
          barFill.fillStyle(0xa78bfa, 0.5)
          barFill.fillRoundedRect(barX + 2, barY + 2, fillW, (barH - 4) / 2, 2)
        }
      },
      onComplete: () => {
        this.tweens.add({
          targets: [logoIcon, logoText, barBg, barFill, loadingText],
          alpha: 0,
          duration: 300,
          onComplete: () => {
            const config = this.registry.get('gameConfig')
            this.scene.start('Main', { config })
          },
        })
      },
    })

    for (let i = 0; i < 15; i++) {
      this.particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 20,
        vy: -10 - Math.random() * 20,
        alpha: 0.2 + Math.random() * 0.3,
        size: 1 + Math.random() * 3,
        color: Math.random() > 0.5 ? 0x7c3aed : 0xc084fc,
      })
    }
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000
    this.time2 += dt
    const { width, height } = this.scale

    this.gfx.clear()
    for (const p of this.particles) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.y < -10) { p.y = height + 10; p.x = Math.random() * width }
      if (p.x < -10) p.x = width + 10
      if (p.x > width + 10) p.x = -10

      const pulse = p.alpha * (0.6 + Math.sin(this.time2 * 2 + p.x) * 0.4)
      this.gfx.fillStyle(p.color, pulse)
      this.gfx.fillCircle(p.x, p.y, p.size)
    }
  }
}
