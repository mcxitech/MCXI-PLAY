import { Repo } from './lib/repo'
import { jsonError } from './lib/json'
import { handlePublicRoutes } from './routes/public'
import { handleAdminRoutes } from './routes/admin'

export interface Env {
  DB: D1Database
  ASSETS: Fetcher
  ADMIN_PASSWORD_HASH?: string
  STRIPE_SECRET_KEY?: string
  STRIPE_WEBHOOK_SECRET?: string
}

function addSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers)
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('X-Frame-Options', 'DENY')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

async function serveFrontend(request: Request, url: URL, assets: Fetcher): Promise<Response> {
  const asset = await assets.fetch(request)
  const acceptsHtml = request.headers.get('Accept')?.includes('text/html') ?? false
  const isNavigation = request.headers.get('Sec-Fetch-Mode') === 'navigate'
  if (asset.status !== 404 || request.method !== 'GET' || (!acceptsHtml && !isNavigation) || !isKnownSpaRoute(url.pathname)) return asset

  // Explicit deep-link fallback; API paths never reach this helper.
  // Cloudflare Assets may normalize `/index.html` to `/`; request the public
  // root so the fallback works consistently in local Wrangler and production.
  return assets.fetch(new Request(new URL('/', url), request))
}

function isKnownSpaRoute(pathname: string): boolean {
  return pathname === '/'
    || pathname === '/crear-evento'
    || /^\/(game|demo|customize|crear-evento|order|pedido|gift|regalo|my-gift|mi-regalo)\/[a-z0-9-]+$/i.test(pathname)
    || /^\/(admin|admin\/login|admin\/pedidos|admin\/plantillas|admin\/auditoria)(?:\/[a-z0-9-]+)?$/i.test(pathname)
    || pathname === '/privacy'
    || pathname === '/privacidad'
    || pathname === '/terms'
    || pathname === '/condiciones'
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname.startsWith('/export-kit/')) {
      return addSecurityHeaders(jsonError('Ruta no encontrada', 404))
    }

    if (!url.pathname.startsWith('/api/')) {
      return addSecurityHeaders(await serveFrontend(request, url, env.ASSETS))
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': url.origin,
          'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      })
    }

    const isStripeWebhook = url.pathname === '/api/stripe/webhook'
    if (request.method !== 'GET' && request.method !== 'OPTIONS' && !isStripeWebhook) {
      const origin = request.headers.get('Origin')
      if (!origin || origin !== url.origin) {
        return addSecurityHeaders(jsonError('Origen no permitido', 403))
      }
    }

    try {
      const repo = new Repo(env.DB)

      const publicResponse = await handlePublicRoutes(request, url, repo, env.ASSETS, env.STRIPE_SECRET_KEY, env.STRIPE_WEBHOOK_SECRET)
      if (publicResponse) return addSecurityHeaders(publicResponse)

      const adminResponse = await handleAdminRoutes(request, url, repo, env.ADMIN_PASSWORD_HASH, env.ASSETS)
      if (adminResponse) return addSecurityHeaders(adminResponse)

      return addSecurityHeaders(jsonError('Ruta no encontrada', 404))
    } catch (err) {
      console.error('Worker error:', err)
      return addSecurityHeaders(jsonError('Error interno del servidor', 500))
    }
  },
} satisfies ExportedHandler<Env>
