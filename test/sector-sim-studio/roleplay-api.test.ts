import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createRoleplayHandler,
  MAX_BODY_BYTES,
} from '../../server/sector-sim-studio/roleplay'
import { initialScenarios } from '../../src/sector-sim-studio/domain'
import { requestRoleplayTurn } from '../../src/sector-sim-studio/roleplayApi'
import type { RoleplayRequest } from '../../src/sector-sim-studio/roleplayApi'
import roleplayApi from '../../api/roleplay'

const scenario = initialScenarios[0]

function request(
  body: unknown,
  headers: Record<string, string> = {},
) {
  return new Request('http://localhost/api/roleplay', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': '203.0.113.8',
      ...headers,
    },
    body: JSON.stringify(body),
  })
}

function roleplayInput(message: string): RoleplayRequest {
  return {
    mode: 'message',
    scenario: {
      title: scenario.title,
      learnerRole: scenario.fields['learner-role'],
      partnerRole: scenario.fields['partner-role'],
      openInformation: scenario.fields['open-information'],
      facts: scenario.facts,
    },
    dialogue: [],
    revealedFactIds: [],
    message,
  }
}

describe('OpenAI roleplay API boundary', () => {
  it('exports a Vercel Web Standard fetch handler', async () => {
    assert.equal(typeof roleplayApi.fetch, 'function')
    const response = await roleplayApi.fetch(
      new Request('https://portfolio.example/api/roleplay', { method: 'GET' }),
    )

    assert.equal(response.status, 405)
    assert.match(response.headers.get('content-type') ?? '', /application\/json/)
  })

  it('reports the HTTP status when the API route returns non-JSON content', async () => {
    const originalFetch = globalThis.fetch
    globalThis.fetch = async () =>
      new Response('<!doctype html><title>Not Found</title>', {
        status: 404,
        headers: { 'Content-Type': 'text/html' },
      })

    try {
      await assert.rejects(
        () => requestRoleplayTurn(roleplayInput('Who uses the service?')),
        /HTTP 404.*serverless API route is deployed/,
      )
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  it('fails clearly when the server key is not configured', async () => {
    const handler = createRoleplayHandler({ getApiKey: () => undefined })
    const response = await handler(
      request({ ...roleplayInput('Who are the users?'), mode: 'message' }),
    )
    const payload = await response.json()

    assert.equal(response.status, 503)
    assert.match(payload.error, /OPENAI_API_KEY/)
    assert.doesNotMatch(JSON.stringify(payload), /sk-[a-zA-Z0-9]/)
  })

  it('reads the API key from the server environment', async () => {
    const previousKey = process.env.OPENAI_API_KEY
    process.env.OPENAI_API_KEY = 'test-server-environment-key'
    try {
      const handler = createRoleplayHandler({
        generate: async () => ({
          reply: 'A reply.',
          revealedFactIds: [],
        }),
      })
      const response = await handler(request(roleplayInput('Who uses the service?')))

      assert.equal(response.status, 200)
    } finally {
      if (previousKey === undefined) delete process.env.OPENAI_API_KEY
      else process.env.OPENAI_API_KEY = previousKey
    }
  })

  it('logs provider error diagnostics without logging the error message', async () => {
    const logged: unknown[][] = []
    const originalConsoleError = console.error
    console.error = (...args: Parameters<typeof console.error>) => {
      logged.push(args)
    }

    try {
      const handler = createRoleplayHandler({
        getApiKey: () => 'test-key-not-a-real-credential',
        generate: async () => {
          throw new Error('private provider response')
        },
      })
      const response = await handler(request(roleplayInput('Hello?')))

      assert.equal(response.status, 502)
      assert.match(JSON.stringify(logged), /OpenAI roleplay request failed/)
      assert.match(JSON.stringify(logged), /"name":"Error"/)
      assert.match(JSON.stringify(logged), /"stack":/)
      assert.doesNotMatch(JSON.stringify(logged), /private provider response/)
    } finally {
      console.error = originalConsoleError
    }
  })

  it('sends explicit partner guidance and logs the rejected API parameter', async () => {
    const originalFetch = globalThis.fetch
    const originalConsoleError = console.error
    let requestBody: Record<string, unknown> | undefined
    const logged: unknown[][] = []
    globalThis.fetch = async (input, init) => {
      const request = new Request(input, init)
      requestBody = (await request.json()) as Record<string, unknown>
      return new Response(
        JSON.stringify({
          error: {
            message: 'private provider response',
            type: 'invalid_request_error',
            param: 'text.format',
            code: 'unsupported_value',
          },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      )
    }
    console.error = (...args: Parameters<typeof console.error>) => {
      logged.push(args)
    }

    try {
      const handler = createRoleplayHandler({
        getApiKey: () => 'test-key-not-a-real-credential',
      })
      const response = await handler(request(roleplayInput('Hello?')))
      const text = requestBody?.text as Record<string, unknown> | undefined
      const instructions =
        typeof requestBody?.instructions === 'string'
          ? requestBody.instructions
          : ''

      assert.equal(response.status, 502)
      assert.ok(requestBody)
      assert.equal('verbosity' in (text ?? {}), false)
      assert.match(instructions, /conversation partner described by partnerRole/)
      assert.match(instructions, /human is the learner described by learnerRole/)
      assert.match(instructions, /On the opening turn, begin in character/)
      assert.match(instructions, /answer the learner's latest question directly first/)
      assert.match(instructions, /Do not return the same question to the learner/)
      assert.match(instructions, /sports-centre manager and business stakeholder/)
      assert.match(instructions, /Pepper's owner, not a veterinary professional/)
      assert.match(instructions, /mock client and the learner is the financial adviser/)
      assert.match(JSON.stringify(logged), /"param":"text\.format"/)
      assert.doesNotMatch(JSON.stringify(logged), /private provider response/)
    } finally {
      globalThis.fetch = originalFetch
      console.error = originalConsoleError
    }
  })

  it('passes only matching, unrevealed facts to the model and filters returned ids', async () => {
    let eligibleFactIds: string[] = []
    const handler = createRoleplayHandler({
      getApiKey: () => 'test-key-not-a-real-credential',
      generate: async (_input, eligibleFacts) => {
        eligibleFactIds = eligibleFacts.map((fact) => fact.id)
        return JSON.stringify({
          reply: 'Families often register more than one child.',
          revealedFactIds: ['sports-users', 'sports-scope', 'unknown-id'],
        })
      },
    })
    const response = await handler(request(roleplayInput('Who uses the service?')))
    const payload = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(eligibleFactIds, ['sports-users'])
    assert.deepEqual(payload.revealedFactIds, ['sports-users'])
  })

  it('makes matching facts available for direct yes/no questions', async () => {
    let eligibleFactIds: string[] = []
    let technique: string | null = null
    const handler = createRoleplayHandler({
      getApiKey: () => 'test-key-not-a-real-credential',
      generate: async (_input, eligibleFacts, elicitationTechnique) => {
        eligibleFactIds = eligibleFacts.map((fact) => fact.id)
        technique = elicitationTechnique
        return { reply: 'Some activities use junior and adult age groups.', revealedFactIds: ['sports-age-groups'] }
      },
    })
    const response = await handler(
      request(roleplayInput('Are any events or sporting groups categorised by age?')),
    )
    const payload = await response.json()

    assert.equal(response.status, 200)
    assert.equal(technique, 'closed')
    assert.deepEqual(eligibleFactIds, ['sports-age-groups'])
    assert.deepEqual(payload.revealedFactIds, ['sports-age-groups'])
  })

  it('does not pass hidden facts on a non-eliciting message', async () => {
    let eligibleFactCount = -1
    const handler = createRoleplayHandler({
      getApiKey: () => 'test-key-not-a-real-credential',
      generate: async (_input, eligibleFacts) => {
        eligibleFactCount = eligibleFacts.length
        return { reply: 'Could you ask me a little more?', revealedFactIds: [] }
      },
    })
    const response = await handler(request(roleplayInput('Okay, I see.')))

    assert.equal(response.status, 200)
    assert.equal(eligibleFactCount, 0)
  })

  it('does not re-enable a fact already revealed before the retained dialogue', async () => {
    let eligibleFactCount = -1
    const handler = createRoleplayHandler({
      getApiKey: () => 'test-key-not-a-real-credential',
      generate: async (_input, eligibleFacts) => {
        eligibleFactCount = eligibleFacts.length
        return { reply: 'Could you ask me a little more?', revealedFactIds: [] }
      },
    })
    const response = await handler(
      request({
        ...roleplayInput('Who uses the service?'),
        revealedFactIds: ['sports-users'],
      }),
    )

    assert.equal(response.status, 200)
    assert.equal(eligibleFactCount, 0)
  })

  it('rejects malformed or oversized requests before calling the model', async () => {
    let generated = false
    const handler = createRoleplayHandler({
      getApiKey: () => 'test-key-not-a-real-credential',
      generate: async () => {
        generated = true
        return { reply: 'A reply.', revealedFactIds: [] }
      },
    })
    const invalid = await handler(request({ mode: 'message' }))
    const oversized = await handler(
      new Request('http://localhost/api/roleplay', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': String(MAX_BODY_BYTES + 1),
        },
        body: '{}',
      }),
    )

    assert.equal(invalid.status, 400)
    assert.equal(oversized.status, 413)
    assert.equal(generated, false)
  })

  it('limits requests from one client address within a minute', async () => {
    let now = 1_000_000
    const handler = createRoleplayHandler({
      getApiKey: () => undefined,
      now: () => now,
    })
    let lastResponse: Response | undefined
    for (let index = 0; index < 21; index += 1) {
      lastResponse = await handler(request(roleplayInput('Hello.')))
    }

    assert.equal(lastResponse?.status, 429)
    now += 60_001
    const afterWindow = await handler(request(roleplayInput('Hello.')))
    assert.equal(afterWindow.status, 503)
  })

  it('rejects non-POST methods', async () => {
    const handler = createRoleplayHandler()
    const response = await handler(
      new Request('http://localhost/api/roleplay', { method: 'GET' }),
    )
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'POST')
  })

  it('rejects cross-origin requests before processing their payload', async () => {
    let generated = false
    const handler = createRoleplayHandler({
      getApiKey: () => 'test-key-not-a-real-credential',
      generate: async () => {
        generated = true
        return { reply: 'A reply.', revealedFactIds: [] }
      },
    })
    const response = await handler(
      request(roleplayInput('Who uses the service?'), {
        Origin: 'https://other.example',
      }),
    )

    assert.equal(response.status, 403)
    assert.equal(generated, false)
  })
})
