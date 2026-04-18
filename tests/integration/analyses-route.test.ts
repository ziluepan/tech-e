import { describe, expect, it } from 'vitest'

import { POST } from '@/app/api/analyses/route'

describe('POST /api/analyses', () => {
  it('returns mock analysis data for valid text', async () => {
    const request = new Request('http://localhost/api/analyses', {
      method: 'POST',
      body: JSON.stringify({
        text: 'I want to pick it up and take it away.'
      }),
      headers: {
        'Content-Type': 'application/json'
      }
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.input.originalText).toBe('I want to pick it up and take it away.')
    expect(data.input.correctedText).toBe('I want to pick it up and take it away.')
    expect(data.input.text).toBe('I want to pick it up and take it away.')
    expect(data.patterns[0]).toEqual(
      expect.objectContaining({
        label: 'want to + verb'
      })
    )
    expect(data.patterns[1]).toEqual(
      expect.objectContaining({
        label: 'phrasal verb + object + particle'
      })
    )
    expect(data.vocabulary.map((word: { lemma: string }) => word.lemma)).toEqual([
      'pick up',
      'take away',
      'want to'
    ])
    expect(data.connectedSpeech.annotatedText).toContain('[pi-kit]')
  })

  it('returns corrected text when input grammar needs fixing', async () => {
    const request = new Request('http://localhost/api/analyses', {
      method: 'POST',
      body: JSON.stringify({
        text: 'I wants pick it up and take it away.'
      }),
      headers: {
        'Content-Type': 'application/json'
      }
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.input.originalText).toBe('I wants pick it up and take it away.')
    expect(data.input.correctedText).toBe('I want to pick it up and take it away.')
  })

  it('rejects empty text', async () => {
    const request = new Request('http://localhost/api/analyses', {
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

  it('rejects overly long text', async () => {
    const request = new Request('http://localhost/api/analyses', {
      method: 'POST',
      body: JSON.stringify({
        text: 'a'.repeat(2001)
      }),
      headers: {
        'Content-Type': 'application/json'
      }
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error.code).toBe('TEXT_TOO_LONG')
  })
})
