import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { POST } from '@/app/api/tts/route'

describe('POST /api/tts', () => {
  beforeEach(() => {
    process.env.OPENAI_API_KEY = 'test-key'
  })

  afterEach(() => {
    vi.restoreAllMocks()
    delete process.env.OPENAI_API_KEY
  })

  it('returns playable audio for valid text', async () => {
    const audioBytes = new Uint8Array([1, 2, 3, 4])
    process.env.OPENAI_TTS_API_BASE_URL = 'https://tts-proxy.test/v1'
    process.env.OPENAI_ANALYSIS_API_BASE_URL = 'https://analysis-proxy.test/v1'

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(audioBytes, {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg'
        }
      })
    )

    vi.stubGlobal('fetch', fetchMock)

    const request = new Request('http://localhost/api/tts', {
      method: 'POST',
      body: JSON.stringify({
        text: 'I want to pick it up and take it away.'
      }),
      headers: {
        'Content-Type': 'application/json'
      }
    })

    const response = await POST(request)

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('audio/mpeg')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(audioBytes)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://tts-proxy.test/v1/audio/speech',
      expect.objectContaining({
        method: 'POST'
      })
    )
  })

  it('rejects empty text', async () => {
    const request = new Request('http://localhost/api/tts', {
      method: 'POST',
      body: JSON.stringify({
        text: '   '
      }),
      headers: {
        'Content-Type': 'application/json'
      }
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error.code).toBe('INVALID_INPUT')
  })

  it('hides provider error details', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json(
          {
            error: {
              message: 'provider-specific message'
            }
          },
          { status: 429 }
        )
      )
    )

    const request = new Request('http://localhost/api/tts', {
      method: 'POST',
      body: JSON.stringify({
        text: 'Hello there.'
      }),
      headers: {
        'Content-Type': 'application/json'
      }
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(502)
    expect(data.error.code).toBe('TTS_UNAVAILABLE')
    expect(data.error.message).toBe('Speech generation is temporarily unavailable.')
    expect(JSON.stringify(data)).not.toContain('provider-specific message')
  })
})
