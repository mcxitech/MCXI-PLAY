import Phaser from 'phaser'

// Low-resolution pixel art drawn with Canvas 2D at runtime.
// No image files, no CDN and no external licenses: the exported ZIP keeps
// working offline and the art picks up each gift's primary/secondary color.

export type PixelPalette = Record<string, string>

export function cssColor(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`
}

export function mixColor(from: number, to: number, amount: number): number {
  const t = Phaser.Math.Clamp(amount, 0, 1)
  const fr = (from >> 16) & 0xff
  const fg = (from >> 8) & 0xff
  const fb = from & 0xff
  const tr = (to >> 16) & 0xff
  const tg = (to >> 8) & 0xff
  const tb = to & 0xff
  const r = Math.round(fr + (tr - fr) * t)
  const g = Math.round(fg + (tg - fg) * t)
  const b = Math.round(fb + (tb - fb) * t)
  return (r << 16) | (g << 8) | b
}

export const lighten = (color: number, amount: number) => mixColor(color, 0xffffff, amount)
export const darken = (color: number, amount: number) => mixColor(color, 0x000000, amount)

function finishTexture(scene: Phaser.Scene, key: string) {
  const texture = scene.textures.get(key)
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
}

/**
 * Creates a texture from character rows. Every char is one pixel and maps to a
 * CSS color in `palette`; '.' (or any unmapped char) stays transparent.
 */
export function makePixelTexture(
  scene: Phaser.Scene,
  key: string,
  rows: string[],
  palette: PixelPalette,
  scale = 2,
): void {
  if (scene.textures.exists(key)) return
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0)
  if (width === 0 || rows.length === 0) return

  const texture = scene.textures.createCanvas(key, width * scale, rows.length * scale)
  if (!texture) return
  const ctx = texture.getContext()
  ctx.imageSmoothingEnabled = false

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y] ?? ''
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x] ?? '.']
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(x * scale, y * scale, scale, scale)
    }
  }

  texture.refresh()
  finishTexture(scene, key)
}

/** Same as makePixelTexture but returns one texture per animation frame. */
export function makePixelFrames(
  scene: Phaser.Scene,
  baseKey: string,
  frames: string[][],
  palette: PixelPalette,
  scale = 2,
): string[] {
  return frames.map((rows, index) => {
    const key = `${baseKey}-${index}`
    makePixelTexture(scene, key, rows, palette, scale)
    return key
  })
}

/** Canvas texture for backgrounds and other non row-based pixel patterns. */
export function makeCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (scene.textures.exists(key)) return
  const texture = scene.textures.createCanvas(key, width, height)
  if (!texture) return
  const ctx = texture.getContext()
  ctx.imageSmoothingEnabled = false
  draw(ctx)
  texture.refresh()
  finishTexture(scene, key)
}

/** Seamless-looking starfield tile for parallax layers. */
export function makeStarTile(
  scene: Phaser.Scene,
  key: string,
  size: number,
  count: number,
  colors: number[],
  maxRadius = 2,
): void {
  makeCanvasTexture(scene, key, size, size, (ctx) => {
    for (let i = 0; i < count; i++) {
      const color = colors[Math.floor(Math.random() * colors.length)] ?? 0xffffff
      const radius = 1 + Math.random() * maxRadius
      ctx.fillStyle = cssColor(color)
      ctx.globalAlpha = 0.25 + Math.random() * 0.65
      ctx.fillRect(Math.random() * size, Math.random() * size, radius, radius)
    }
    ctx.globalAlpha = 1
  })
}
