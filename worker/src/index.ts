import { Repo } from './lib/repo'
import { jsonError } from './lib/json'
import { handlePublicRoutes } from './routes/public'
import { handleAdminRoutes } from './routes/admin'

export interface Env {
  DB: D1Database
  ADMIN_PASSWORD_HASH?: string
}

function addSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers)
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('X-Frame-Options', 'DENY')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (!url.pathname.startsWith('/api/')) {
      return new Response('Not Found', { status: 404 })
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

    try {
      const repo = new Repo(env.DB)

      const publicResponse = await handlePublicRoutes(request, url, repo)
      if (publicResponse) return addSecurityHeaders(publicResponse)

      const adminResponse = await handleAdminRoutes(request, url, repo, env.ADMIN_PASSWORD_HASH)
      if (adminResponse) return addSecurityHeaders(adminResponse)

      return addSecurityHeaders(jsonError('Ruta no encontrada', 404))
    } catch (err) {
      console.error('Worker error:', err)
      return addSecurityHeaders(jsonError('Error interno del servidor', 500))
    }
  },
} satisfies ExportedHandler<Env>
