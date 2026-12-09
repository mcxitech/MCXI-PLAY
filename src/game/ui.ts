import Phaser from 'phaser'

const FONT = '"Segoe UI", system-ui, sans-serif'

export interface ProgressBar {
  setProgress(value: number): void
  destroy(): void
}

export function isReducedMotion(scene: Phaser.Scene): boolean {
  return scene.registry.get('reducedMotion') === true
}

/** Shared pause affordance for lightweight scenes without their own pause state. */
export function addCommonPause(scene: Phaser.Scene): void {
  let paused = false
  const button = scene.add.text(scene.scale.width - 14, 12, 'II', {
    fontFamily: FONT, fontSize: '18px', color: '#e9d5ff',
  }).setOrigin(1, 0).setDepth(60).setInteractive({ useHandCursor: true })
  const overlay = scene.add.container(0, 0).setDepth(70).setVisible(false)
  overlay.add(scene.add.rectangle(scene.scale.width / 2, scene.scale.height / 2, scene.scale.width, scene.scale.height, 0x05030f, 0.82))
  overlay.add(scene.add.text(scene.scale.width / 2, scene.scale.height / 2, 'PAUSA\n\nP o Escape para continuar', {
    fontFamily: FONT, fontSize: '20px', color: '#c4b5fd', align: 'center',
  }).setOrigin(0.5))
  const toggle = () => {
    paused = !paused
    overlay.setVisible(paused)
    button.setText(paused ? '▶' : 'II')
    if (paused) scene.tweens.pauseAll()
    else scene.tweens.resumeAll()
    scene.time.paused = paused
  }
  button.on('pointerdown', toggle)
  overlay.setInteractive(new Phaser.Geom.Rectangle(0, 0, scene.scale.width, scene.scale.height), Phaser.Geom.Rectangle.Contains)
  overlay.on('pointerdown', toggle)
  scene.input.keyboard?.on('keydown-P', toggle)
  scene.input.keyboard?.on('keydown-ESC', toggle)
}

/** Rounded progress bar shared by the lightweight game scenes. */
export function createProgressBar(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  fillColor: number,
  depth = 10,
  backgroundColor = 0x1e1145,
): ProgressBar {
  const gfx = scene.add.graphics().setDepth(depth)
  const radius = height / 2
  let value = 0

  const draw = () => {
    gfx.clear()
    gfx.fillStyle(backgroundColor, 0.65)
    gfx.fillRoundedRect(x, y, width, height, radius)
    if (value > 0) {
      gfx.fillStyle(fillColor, 1)
      gfx.fillRoundedRect(x, y, Math.max(height, width * value), height, radius)
      gfx.fillStyle(0xffffff, 0.22)
      gfx.fillRoundedRect(x + 1, y + 1, Math.max(height - 2, width * value - 2), Math.max(1, height / 2 - 1), radius)
    }
  }

  draw()

  return {
    setProgress(next: number) {
      value = Phaser.Math.Clamp(next, 0, 1)
      draw()
    },
    destroy() {
      gfx.destroy()
    },
  }
}

export function createPauseButton(
  scene: Phaser.Scene,
  onToggle: () => void,
  x?: number,
  y = 12,
): Phaser.GameObjects.Text {
  const posX = x ?? scene.scale.width - 14
  return scene.add
    .text(posX, y, '⏸', {
      fontFamily: FONT,
      fontSize: '24px',
      color: '#e9d5ff',
    })
    .setOrigin(1, 0)
    .setDepth(60)
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', onToggle)
}

export function createPauseOverlay(
  scene: Phaser.Scene,
  hint = 'Presiona P o toca ⏸ para continuar',
): Phaser.GameObjects.Container {
  const { width, height } = scene.scale
  const container = scene.add.container(0, 0).setDepth(70)
  container.add([
    scene.add.rectangle(width / 2, height / 2, width, height, 0x05030f, 0.82),
    scene.add
      .text(width / 2, height / 2 - 16, '⏸  PAUSA', {
        fontFamily: FONT,
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#c4b5fd',
      })
      .setOrigin(0.5),
    scene.add
      .text(width / 2, height / 2 + 24, hint, {
        fontFamily: FONT,
        fontSize: '13px',
        color: '#a78bfa',
        align: 'center',
        wordWrap: { width: width - 60 },
      })
      .setOrigin(0.5),
  ])
  container.setVisible(false)
  return container
}

/** P and Escape toggle pause in every lightweight scene. */
export function bindPauseKeys(scene: Phaser.Scene, toggle: () => void): void {
  if (!scene.input.keyboard) return
  scene.input.keyboard.on('keydown-P', toggle)
  scene.input.keyboard.on('keydown-ESC', toggle)
}

export function showBanner(
  scene: Phaser.Scene,
  title: string,
  subtitle?: string,
  color = '#fbbf24',
  yRatio = 0.28,
): Phaser.GameObjects.Container {
  const { width, height } = scene.scale
  const container = scene.add
    .container(width / 2, height * yRatio)
    .setDepth(50)
    .setAlpha(0)
    .setScale(0.82)

  const titleText = scene.add
    .text(0, 0, title, {
      fontFamily: FONT,
      fontSize: '26px',
      fontStyle: 'bold',
      color,
      stroke: '#1e1145',
      strokeThickness: 5,
      align: 'center',
    })
    .setOrigin(0.5)

  container.add(titleText)

  if (subtitle) {
    container.add(
      scene.add
        .text(0, 30, subtitle, {
          fontFamily: FONT,
          fontSize: '13px',
          color: '#e9d5ff',
          stroke: '#1e1145',
          strokeThickness: 3,
          align: 'center',
          wordWrap: { width: width - 50 },
        })
        .setOrigin(0.5),
    )
  }

  scene.tweens.add({
    targets: container,
    alpha: 1,
    scaleX: 1,
    scaleY: 1,
    duration: 220,
    hold: 850,
    yoyo: true,
    ease: 'Back.easeOut',
    onComplete: () => container.destroy(),
  })

  return container
}

export function floatText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  color = '#fbbf24',
  fontSize = 18,
): Phaser.GameObjects.Text {
  const text = scene.add
    .text(x, y, label, {
      fontFamily: FONT,
      fontSize: `${fontSize}px`,
      fontStyle: 'bold',
      color,
      stroke: '#1e1145',
      strokeThickness: 4,
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(55)

  scene.tweens.add({
    targets: text,
    y: y - 42,
    alpha: 0,
    duration: 780,
    ease: 'Power2',
    onComplete: () => text.destroy(),
  })

  return text
}

export interface FailOverlayOptions {
  title: string
  message: string
  retryLabel?: string
  color?: number
  onRetry: () => void
}

export function showFailOverlay(scene: Phaser.Scene, options: FailOverlayOptions): Phaser.GameObjects.Container {
  const { width, height } = scene.scale
  const color = options.color ?? 0xe91e63
  const container = scene.add.container(0, 0).setDepth(80)

  container.add(scene.add.rectangle(width / 2, height / 2, width, height, 0x05030f, 0.84))

  const panelW = Math.min(width - 56, 320)
  const panel = scene.add.graphics()
  panel.fillStyle(0x1e1145, 0.96)
  panel.fillRoundedRect(width / 2 - panelW / 2, height / 2 - 108, panelW, 228, 16)
  panel.lineStyle(2, color, 0.7)
  panel.strokeRoundedRect(width / 2 - panelW / 2, height / 2 - 108, panelW, 228, 16)
  container.add(panel)

  container.add(
    scene.add
      .text(width / 2, height / 2 - 62, options.title, {
        fontFamily: FONT,
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#f0abfc',
        stroke: '#1e1145',
        strokeThickness: 4,
        align: 'center',
        wordWrap: { width: panelW - 40 },
      })
      .setOrigin(0.5),
  )

  container.add(
    scene.add
      .text(width / 2, height / 2, options.message, {
        fontFamily: FONT,
        fontSize: '14px',
        color: '#ddd6fe',
        align: 'center',
        wordWrap: { width: panelW - 46 },
        lineSpacing: 4,
      })
      .setOrigin(0.5),
  )

  const buttonY = height / 2 + 62
  const button = scene.add.graphics()
  button.fillStyle(color, 1)
  button.fillRoundedRect(width / 2 - 86, buttonY - 21, 172, 42, 12)
  button.fillStyle(0xffffff, 0.16)
  button.fillRoundedRect(width / 2 - 83, buttonY - 18, 166, 17, 8)
  container.add(button)

  container.add(
    scene.add
      .text(width / 2, buttonY, options.retryLabel ?? '▶  Intentar de nuevo', {
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5),
  )

  container.add(
    scene.add
      .zone(width / 2, buttonY, 176, 46)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => scene.tweens.add({ targets: container, scaleX: 1.02, scaleY: 1.02, duration: 120 }))
      .on('pointerout', () => scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 120 }))
      .on('pointerdown', options.onRetry),
  )

  return container
}
