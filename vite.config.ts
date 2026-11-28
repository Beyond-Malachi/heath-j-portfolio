import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv } from 'vite'
import { createRoleplayHandler, MAX_BODY_BYTES } from './server/sector-sim-studio/roleplay.ts'

function isRoleplayApiRequest(request: IncomingMessage) {
  const pathname = new URL(request.url ?? '/', 'http://localhost').pathname
  return pathname === '/api/roleplay' || pathname === '/api/roleplay/'
}

async function dispatchRoleplayRequest(
  request: IncomingMessage,
  response: ServerResponse,
  handler: (request: Request) => Promise<Response>,
) {
  const chunks: Buffer[] = []
  let totalBytes = 0

  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    totalBytes += buffer.byteLength
    if (totalBytes > MAX_BODY_BYTES) {
      response.statusCode = 413
      response.setHeader('Content-Type', 'application/json; charset=utf-8')
      response.setHeader('Cache-Control', 'no-store')
      response.end(JSON.stringify({ error: 'The request is too large.' }))
      return
    }
    chunks.push(buffer)
  }

  const headers = new Headers()
  for (const [name, value] of Object.entries(request.headers)) {
    if (typeof value === 'string') headers.set(name, value)
    else if (Array.isArray(value)) headers.set(name, value.join(', '))
  }

  const protocol =
    request.headers['x-forwarded-proto']?.toString().split(',')[0] || 'http'
  const host = request.headers.host || 'localhost'
  const requestUrl = new URL(request.url ?? '/api/roleplay', `${protocol}://${host}`)
  const body = Buffer.concat(chunks)
  const webRequest = new Request(requestUrl, {
    method: request.method ?? 'GET',
    headers,
    ...(body.byteLength > 0 ? { body } : {}),
  })
  const result = await handler(webRequest)
  result.headers.forEach((value, name) => response.setHeader(name, value))
  response.statusCode = result.status
  response.end(Buffer.from(await result.arrayBuffer()))
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const handleRoleplayRequest = createRoleplayHandler({
    getApiKey: () => env.OPENAI_API_KEY ?? process.env.OPENAI_API_KEY,
  })

  return {
    plugins: [
      react(),
      {
        name: 'sector-sim-studio-local-api',
        configureServer(server) {
          server.middlewares.use((request, response, next) => {
            if (!isRoleplayApiRequest(request)) {
              next()
              return
            }

            void dispatchRoleplayRequest(
              request,
              response,
              handleRoleplayRequest,
            ).catch((error: unknown) => {
              console.error(
                'Sector Sim Studio local API failed.',
                error instanceof Error ? error.name : 'UnknownError',
              )
              if (!response.headersSent) {
                response.statusCode = 502
                response.setHeader('Content-Type', 'application/json; charset=utf-8')
                response.end(
                  JSON.stringify({ error: 'The local roleplay service failed.' }),
                )
              }
            })
          })
        },
      },
    ],
  }
})
