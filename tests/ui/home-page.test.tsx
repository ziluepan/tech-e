import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import HomePage from '@/app/page'

describe('HomePage', () => {
  beforeEach(() => {
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn().mockReturnValue('blob:mock-audio'),
      revokeObjectURL: vi.fn()
    })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)

        if (url.includes('/api/analyses')) {
          return {
            ok: true,
            json: async () => ({
              input: {
                originalText: 'I wants pick it up and take it away.',
                correctedText: 'I want to pick it up and take it away.',
                text: 'I want to pick it up and take it away.'
              },
              patterns: [
                {
                  id: 'pattern-1',
                  label: 'want to + verb',
                  explanationZh: '表达想要做某事。',
                  exampleFromInput: 'I want to pick it up'
                },
                {
                  id: 'pattern-2',
                  label: 'phrasal verb + object + particle',
                  explanationZh: '代词常放在短语动词中间。',
                  exampleFromInput: 'pick it up'
                }
              ],
              vocabulary: [
                {
                  id: 'word-1',
                  surface: 'pick up',
                  lemma: 'pick up',
                  explanationZh: '拿起。',
                  reasonToLearn: '高频短语动词。'
                },
                {
                  id: 'word-2',
                  surface: 'take away',
                  lemma: 'take away',
                  explanationZh: '拿走。',
                  reasonToLearn: '常见动作表达。'
                }
              ],
              connectedSpeech: {
                annotatedText: 'I [wan-tə] [pi-kit] up and [tay-kit] away.',
                sentences: [
                  {
                    sentenceId: 'sentence-1',
                    text: 'I want to pick it up and take it away.',
                    annotated: 'I [wan-tə] [pi-kit] up and [tay-kit] away.',
                    links: [
                      {
                        fromWord: 'pick',
                        toWord: 'it',
                        display: 'pi-kit',
                        explanationZh: '辅音和元音自然连读。'
                      }
                    ]
                  }
                ]
              }
            })
          }
        }

        if (url.includes('/api/tts')) {
          expect(JSON.parse(String(init?.body))).toEqual({
            text: 'I want to pick it up and take it away.'
          })

          return new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: {
              'Content-Type': 'audio/mpeg'
            }
          })
        }

        throw new Error(`Unhandled fetch: ${url}`)
      })
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('submits text and renders mock learning result', async () => {
    const user = userEvent.setup()

    render(<HomePage />)

    await user.type(
      screen.getByLabelText('English text'),
      'I wants pick it up and take it away.'
    )
    await user.click(screen.getByRole('button', { name: 'Analyze text' }))

    expect(await screen.findByText('Common Patterns')).toBeInTheDocument()
    expect(screen.getByText('Grammar-adjusted text')).toBeInTheDocument()
    expect(screen.getAllByText('I want to pick it up and take it away.').length).toBeGreaterThan(0)
    expect(screen.getByText('want to + verb')).toBeInTheDocument()
    expect(screen.getByText('phrasal verb + object + particle')).toBeInTheDocument()
    expect(screen.getByText('Words Worth Learning')).toBeInTheDocument()
    expect(screen.getByText('take away')).toBeInTheDocument()
    expect(screen.getByText('Connected Speech')).toBeInTheDocument()
    expect(screen.getByText('Audio')).toBeInTheDocument()
    expect(screen.getByTestId('tts-audio-player')).toHaveAttribute('src', 'blob:mock-audio')
    expect(screen.getByText('pi-kit')).toBeInTheDocument()
    expect(screen.getByText('I [wan-tə] [pi-kit] up and [tay-kit] away.')).toBeInTheDocument()
  })
})
