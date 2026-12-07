export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export function jsonError(message: string, status = 400): Response {
  return json({ error: message }, status)
}

const MAX_BODY_SIZE = 8 * 1024 // 8 KB — plenty for order/login payloads

export async function readJson(request: Request): Promise<unknown> {
  const contentLength = request.headers.get('Content-Length')
  if (contentLength && parseInt(contentLength, 10) > MAX_BODY_SIZE) return null

  try {
    const text = await request.text()
    if (text.length > MAX_BODY_SIZE) return null
    return JSON.parse(text)
  } catch {
    return null
  }
}
