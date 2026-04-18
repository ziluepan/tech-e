import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { analyzeText } from '@/lib/analysis/analyze-text'

describe('analyzeText provider selection', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    process.env = originalEnv
    vi.restoreAllMocks()
  })

  it('uses mock analysis by default', async () => {
    delete process.env.ANALYSIS_PROVIDER

    const result = await analyzeText('I want to pick it up and take it away.')

    expect(result.patterns[0]?.label).toBe('want to + verb')
  })

  it('uses OpenAI when configured', async () => {
    process.env.ANALYSIS_PROVIDER = 'openai'
    process.env.OPENAI_API_KEY = 'test-key'
    process.env.OPENAI_ANALYSIS_MODEL = 'gpt-4.1-mini'
    process.env.OPENAI_ANALYSIS_API_BASE_URL = 'https://analysis-proxy.test/v1'
    process.env.OPENAI_TTS_API_BASE_URL = 'https://tts-proxy.test/v1'

    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        output: [
          {
            type: 'message',
            content: [
              {
                type: 'output_text',
                text: JSON.stringify({
                  input: {
                    originalText: 'I want to pick it up and take it away.',
                    correctedText: 'I want to pick it up and take it away.',
                    text: 'I want to pick it up and take it away.'
                  },
                  patterns: [
                    {
                      id: 'pattern-1',
                      label: 'want to + verb',
                      pattern: 'want to + 动词原形',
                      explanationZh: '表达意图。',
                      exampleFromInput: 'want to pick'
                    }
                  ],
                  vocabulary: [
                    {
                      id: 'word-1',
                      lemma: 'pick up',
                      surface: 'pick up',
                      pos: 'phrasal verb',
                      explanationZh: '拿起。',
                      reasonToLearn: '高频。',
                      exampleFromInput: 'pick it up'
                    }
                  ],
                  connectedSpeech: {
                    annotatedText: 'I [wan-tə] [pi-kit] up.',
                    sentences: [
                      {
                        sentenceId: 'sentence-1',
                        text: 'I want to pick it up.',
                        annotated: 'I [wan-tə] [pi-kit] up.',
                        links: []
                      }
                    ]
                  }
                })
              }
            ]
          }
        ]
      })
    )

    vi.stubGlobal('fetch', fetchMock)

    const result = await analyzeText('I want to pick it up and take it away.')

    expect(result.vocabulary[0]?.lemma).toBe('pick up')
    expect(fetchMock).toHaveBeenCalledWith(
      'https://analysis-proxy.test/v1/responses',
      expect.objectContaining({
        method: 'POST'
      })
    )
  })

  it('uses Google when configured', async () => {
    process.env.ANALYSIS_PROVIDER = 'google'
    process.env.GOOGLE_API_KEY = 'test-key'
    process.env.GOOGLE_ANALYSIS_MODEL = 'gemini-2.5-flash'
    process.env.GOOGLE_API_BASE_URL = 'https://google-proxy.test/v1beta'

    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    input: {
                      originalText: 'We need to figure it out.',
                      correctedText: 'We need to figure it out.',
                      text: 'We need to figure it out.'
                    },
                    patterns: [
                      {
                        id: 'pattern-1',
                        label: 'need to + verb',
                        pattern: 'need to + 动词原形',
                        explanationZh: '表达需要。',
                        exampleFromInput: 'need to figure'
                      }
                    ],
                    vocabulary: [
                      {
                        id: 'word-1',
                        lemma: 'figure out',
                        surface: 'figure out',
                        pos: 'phrasal verb',
                        explanationZh: '弄明白。',
                        reasonToLearn: '高频。',
                        exampleFromInput: 'figure it out'
                      }
                    ],
                    connectedSpeech: {
                      annotatedText: 'We [nee-də] [fi-guər-it] out.',
                      sentences: [
                        {
                          sentenceId: 'sentence-1',
                          text: 'We need to figure it out.',
                          annotated: 'We [nee-də] [fi-guər-it] out.',
                          links: []
                        }
                      ]
                    }
                  })
                }
              ]
            }
          }
        ]
      })
    )

    vi.stubGlobal('fetch', fetchMock)

    const result = await analyzeText('We need to figure it out.')

    expect(result.patterns[0]?.label).toBe('need to + verb')
    expect(fetchMock).toHaveBeenCalledWith(
      'https://google-proxy.test/v1beta/models/gemini-2.5-flash:generateContent',
      expect.objectContaining({
        method: 'POST'
      })
    )
  })
})
