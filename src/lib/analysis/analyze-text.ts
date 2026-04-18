import { analyzeTextMock } from '@/lib/analysis/mock-analyzer'
import type { AnalysisResult } from '@/lib/analysis/types'
import { getGoogleApiBaseUrl, getOpenAiAnalysisApiBaseUrl } from '@/lib/openai/config'

type AnalysisProvider = 'mock' | 'openai' | 'google'

class AnalysisProviderError extends Error {
  code: 'CONFIGURATION_ERROR' | 'UPSTREAM_ERROR' | 'INVALID_RESPONSE'

  constructor(code: 'CONFIGURATION_ERROR' | 'UPSTREAM_ERROR' | 'INVALID_RESPONSE', message: string) {
    super(message)
    this.code = code
  }
}

const ANALYSIS_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    input: {
      type: 'object',
      additionalProperties: false,
      properties: {
        originalText: { type: 'string' },
        correctedText: { type: 'string' },
        text: { type: 'string' }
      },
      required: ['originalText', 'correctedText', 'text']
    },
    patterns: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          pattern: { type: 'string' },
          explanationZh: { type: 'string' },
          exampleFromInput: { type: 'string' }
        },
        required: ['id', 'label', 'pattern', 'explanationZh', 'exampleFromInput']
      }
    },
    vocabulary: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          lemma: { type: 'string' },
          surface: { type: 'string' },
          pos: { type: 'string' },
          explanationZh: { type: 'string' },
          reasonToLearn: { type: 'string' },
          exampleFromInput: { type: 'string' }
        },
        required: ['id', 'lemma', 'surface', 'pos', 'explanationZh', 'reasonToLearn', 'exampleFromInput']
      }
    },
    connectedSpeech: {
      type: 'object',
      additionalProperties: false,
      properties: {
        annotatedText: { type: 'string' },
        sentences: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              sentenceId: { type: 'string' },
              text: { type: 'string' },
              annotated: { type: 'string' },
              links: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    fromWord: { type: 'string' },
                    toWord: { type: 'string' },
                    type: { type: 'string' },
                    display: { type: 'string' },
                    explanationZh: { type: 'string' }
                  },
                  required: ['fromWord', 'toWord', 'type', 'display', 'explanationZh']
                }
              }
            },
            required: ['sentenceId', 'text', 'annotated', 'links']
          }
        }
      },
      required: ['annotatedText', 'sentences']
    }
  },
  required: ['input', 'patterns', 'vocabulary', 'connectedSpeech']
} as const

function getAnalysisProvider(): AnalysisProvider {
  const provider = process.env.ANALYSIS_PROVIDER?.toLowerCase()

  if (provider === 'openai' || provider === 'google' || provider === 'mock') {
    return provider
  }

  return 'mock'
}

function buildAnalysisPrompt(text: string) {
  return [
    'You are an English-learning analysis engine.',
    'Return JSON only.',
    'Task:',
    '1. Extract common English expressions and patterns worth learning.',
    '2. Extract high-frequency vocabulary or phrase chunks worth learning.',
    '3. Add connected-speech annotations useful for teaching pronunciation.',
    'Requirements:',
    '- explanationZh must be simplified Chinese.',
    '- First correct obvious grammar mistakes in the input.',
    '- input.originalText must be the raw user input.',
    '- input.correctedText must be the grammar-corrected text.',
    '- input.text must equal the corrected text and downstream analysis must use the corrected text.',
    '- Prefer chunks and reusable expressions over isolated filler words.',
    '- connectedSpeech should be readable for learners, not pure phonetics.',
    '- Use a unified bracket template for connected speech, for example: [ge-doutəv] here [bifore_they] [tayk-me-yəway].',
    '- annotatedText and each sentence.annotated must use this bracketed teaching-pronunciation style, not raw word copies like [get out of] or mixed formats.',
    '- Each links[].display should match the exact bracket content without the surrounding brackets.',
    '- Return 3 to 8 vocabulary items when possible.',
    '- Return 2 to 6 patterns when possible.',
    `Input text: ${text}`
  ].join('\n')
}

function isAnalysisResult(value: unknown): value is AnalysisResult {
  if (!value || typeof value !== 'object') {
    return false
  }

  const result = value as Partial<AnalysisResult>
  return (
    typeof result.input?.originalText === 'string' &&
    typeof result.input?.correctedText === 'string' &&
    typeof result.input?.text === 'string' &&
    Array.isArray(result.patterns) &&
    Array.isArray(result.vocabulary) &&
    typeof result.connectedSpeech?.annotatedText === 'string' &&
    Array.isArray(result.connectedSpeech?.sentences)
  )
}

async function parseJsonText(text: string): Promise<AnalysisResult> {
  let parsed: unknown

  try {
    parsed = JSON.parse(text)
  } catch {
    throw new AnalysisProviderError('INVALID_RESPONSE', 'Analysis provider returned non-JSON.')
  }

  if (!isAnalysisResult(parsed)) {
    throw new AnalysisProviderError('INVALID_RESPONSE', 'Analysis provider returned an invalid shape.')
  }

  return parsed
}

async function analyzeWithOpenAI(text: string): Promise<AnalysisResult> {
  const apiKey = process.env.OPENAI_API_KEY
  const model = process.env.OPENAI_ANALYSIS_MODEL ?? 'gpt-4.1-mini'

  if (!apiKey) {
    throw new AnalysisProviderError('CONFIGURATION_ERROR', 'Missing OPENAI_API_KEY.')
  }

  const response = await fetch(`${getOpenAiAnalysisApiBaseUrl()}/responses`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model,
      input: buildAnalysisPrompt(text),
      text: {
        format: {
          type: 'json_schema',
          name: 'english_learning_analysis',
          schema: ANALYSIS_OUTPUT_SCHEMA,
          strict: true
        }
      }
    })
  })

  if (!response.ok) {
    throw new AnalysisProviderError('UPSTREAM_ERROR', 'OpenAI analysis request failed.')
  }

  const payload = (await response.json()) as {
    output?: Array<{
      content?: Array<{
        type?: string
        text?: string
      }>
    }>
  }

  const textPart = payload.output
    ?.flatMap((item) => item.content ?? [])
    .find((part) => part.type === 'output_text' && typeof part.text === 'string')

  if (!textPart?.text) {
    throw new AnalysisProviderError('INVALID_RESPONSE', 'OpenAI analysis response was empty.')
  }

  return parseJsonText(textPart.text)
}

async function analyzeWithGoogle(text: string): Promise<AnalysisResult> {
  const apiKey = process.env.GOOGLE_API_KEY
  const model = process.env.GOOGLE_ANALYSIS_MODEL ?? 'gemini-3-flash-preview'

  if (!apiKey) {
    throw new AnalysisProviderError('CONFIGURATION_ERROR', 'Missing GOOGLE_API_KEY.')
  }

  const response = await fetch(`${getGoogleApiBaseUrl()}/models/${model}:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: buildAnalysisPrompt(text)
            }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseJsonSchema: ANALYSIS_OUTPUT_SCHEMA
      }
    })
  })

  if (!response.ok) {
    throw new AnalysisProviderError('UPSTREAM_ERROR', 'Google analysis request failed.')
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string
        }>
      }
    }>
  }

  const textPart = payload.candidates?.[0]?.content?.parts?.find((part) => typeof part.text === 'string')

  if (!textPart?.text) {
    throw new AnalysisProviderError('INVALID_RESPONSE', 'Google analysis response was empty.')
  }

  return parseJsonText(textPart.text)
}

export { AnalysisProviderError }

export async function analyzeText(text: string): Promise<AnalysisResult> {
  const provider = getAnalysisProvider()

  if (provider === 'openai') {
    return analyzeWithOpenAI(text)
  }

  if (provider === 'google') {
    return analyzeWithGoogle(text)
  }

  return analyzeTextMock(text)
}
