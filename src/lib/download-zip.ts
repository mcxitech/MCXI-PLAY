import type { GameConfig } from '@/game/config'
import { generateStandaloneHTML, generateReadme, generateLicense } from './export-game'

interface JSZipInstance {
  folder(name: string): JSZipInstance
  file(name: string, data: string): JSZipInstance
  generateAsync(opts: { type: string }): Promise<Blob>
}

interface JSZipConstructor {
  new(): JSZipInstance
}

let jsZipPromise: Promise<JSZipConstructor> | null = null

function loadJSZip(): Promise<JSZipConstructor> {
  if (jsZipPromise) return jsZipPromise
  jsZipPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'
    script.integrity = 'sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG'
    script.crossOrigin = 'anonymous'
    script.onload = () => {
      const JSZip = (window as unknown as Record<string, unknown>)['JSZip'] as JSZipConstructor
      resolve(JSZip)
    }
    script.onerror = () => reject(new Error('No se pudo cargar JSZip'))
    document.head.appendChild(script)
  })
  return jsZipPromise
}

export async function downloadGiftZip(
  config: GameConfig,
  gameName: string,
  orderNumber: string,
  gameType?: string,
): Promise<void> {
  if (gameType === 'pixel-hop' || gameType === 'pixel-dash') {
    throw new Error('Este juego pixel necesita la exportación activada; el ZIP legacy no es compatible y se bloqueó para evitar descargar otro juego.')
  }
  const JSZip = await loadJSZip()
  const zip = new JSZip()

  const folderName = `regalo-${orderNumber}`
  const folder = zip.folder(folderName)

  folder.file('index.html', generateStandaloneHTML(config, gameName, gameType))
  folder.file('config.json', JSON.stringify(config, null, 2))
  folder.file('README.txt', generateReadme(gameName, config.recipientName))
  folder.file('LICENCIA.txt', generateLicense())

  const blob = await zip.generateAsync({ type: 'blob' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${folderName}.zip`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
