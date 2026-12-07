import { useEffect, useRef, useState } from 'react'
import { DEFAULT_CONFIG } from '@/game/config'

const CAPTURE_W = 200
const CAPTURE_H = 300
const FPS = 8
const FRAME_INTERVAL = 1000 / FPS
const RECORD_SECONDS = 4
const TOTAL_FRAMES = FPS * RECORD_SECONDS
const MAX_CONCURRENT = 4

const framesCache = new Map<string, string[]>()
const listeners = new Map<string, Set<(frames: string[]) => void>>()
const queued = new Set<string>()
let activeCount = 0
const recordQueue: string[] = []

function enqueue(gameType: string) {
  if (framesCache.has(gameType) || queued.has(gameType)) return
  queued.add(gameType)
  recordQueue.push(gameType)
  drain()
}

function drain() {
  while (activeCount < MAX_CONCURRENT && recordQueue.length > 0) {
    const gt = recordQueue.shift()!
    activeCount++
    record(gt).finally(() => { activeCount--; drain() })
  }
}

async function record(gameType: string): Promise<void> {
  if (framesCache.has(gameType)) { notify(gameType, framesCache.get(gameType)!); return }

  const box = document.createElement('div')
  box.style.cssText =
    'position:fixed;left:0;top:0;width:400px;height:600px;z-index:-9999;opacity:0.01;pointer-events:none;overflow:hidden;'
  document.body.appendChild(box)

  try {
    const { createGame } = await import('@/game/createGame')
    const game = createGame(box, { ...DEFAULT_CONFIG, isDemo: true, isPreview: true }, gameType)

    const canvas = await waitForCanvas(box)
    if (!canvas) { game.destroy(true); return }

    await sleep(400)

    const tmp = document.createElement('canvas')
    tmp.width = CAPTURE_W
    tmp.height = CAPTURE_H
    const ctx = tmp.getContext('2d')!
    const frames: string[] = []

    for (let i = 0; i < TOTAL_FRAMES; i++) {
      await sleep(FRAME_INTERVAL)
      try {
        ctx.drawImage(canvas, 0, 0, CAPTURE_W, CAPTURE_H)
        frames.push(tmp.toDataURL('image/webp', 0.5))
      } catch {
        ctx.drawImage(canvas, 0, 0, CAPTURE_W, CAPTURE_H)
        frames.push(tmp.toDataURL('image/png'))
      }
    }

    game.destroy(true)

    if (frames.length > 0) {
      framesCache.set(gameType, frames)
      notify(gameType, frames)
    }
  } catch {
    // silent fail
  } finally {
    document.body.removeChild(box)
  }
}

function notify(gameType: string, frames: string[]) {
  listeners.get(gameType)?.forEach(cb => cb(frames))
  listeners.delete(gameType)
}

function subscribe(gameType: string, cb: (frames: string[]) => void): () => void {
  const cached = framesCache.get(gameType)
  if (cached) { queueMicrotask(() => cb(cached)); return () => {} }
  if (!listeners.has(gameType)) listeners.set(gameType, new Set())
  listeners.get(gameType)!.add(cb)
  enqueue(gameType)
  return () => { listeners.get(gameType)?.delete(cb) }
}

function waitForCanvas(container: HTMLElement): Promise<HTMLCanvasElement | null> {
  return new Promise(resolve => {
    let tries = 0
    const check = () => {
      const c = container.querySelector('canvas')
      if (c) return resolve(c)
      if (++tries > 100) return resolve(null)
      requestAnimationFrame(check)
    }
    requestAnimationFrame(check)
  })
}

function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms))
}

interface Props {
  gameType: string
  image: string
  alt: string
}

export default function GamePreview({ gameType, image, alt }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgsRef = useRef<HTMLImageElement[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    return subscribe(gameType, frames => {
      imgsRef.current = frames.map(src => { const img = new Image(); img.src = src; return img })
      setReady(true)
    })
  }, [gameType])

  useEffect(() => {
    if (!ready) return
    const canvas = canvasRef.current
    const imgs = imgsRef.current
    if (!canvas || imgs.length === 0) return

    const ctx = canvas.getContext('2d')!
    canvas.width = CAPTURE_W
    canvas.height = CAPTURE_H
    let idx = 0
    let last = 0
    let id = 0

    const draw = (t: number) => {
      if (t - last >= FRAME_INTERVAL) {
        const img = imgs[idx % imgs.length]!
        if (img.complete) ctx.drawImage(img, 0, 0, CAPTURE_W, CAPTURE_H)
        idx++
        last = t
      }
      id = requestAnimationFrame(draw)
    }
    id = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(id)
  }, [ready])

  return ready ? (
    <canvas ref={canvasRef} className="w-full h-full" />
  ) : (
    <img src={image} alt={alt} className="w-full h-full object-contain drop-shadow-lg p-4" />
  )
}
