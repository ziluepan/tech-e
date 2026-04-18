import { getOpenAiTtsApiBaseUrl } from '@/lib/openai/config'

const DEFAULT_TTS_MODEL = process.env.OPENAI_TTS_MODEL ?? 'gpt-4o-mini-tts'
const DEFAULT_TTS_VOICE = process.env.OPENAI_TTS_VOICE ?? 'alloy'

export class TtsClientError extends Error {
  code: 'CONFIGURATION_ERROR' | 'UPSTREAM_ERROR'

  constructor(code: 'CONFIGURATION_ERROR' | 'UPSTREAM_ERROR', message: string) {
    super(message)
    this.code = code
  }
}

export async function synthesizeSpeech(text: string): Promise<ArrayBuffer> {
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    throw new TtsClientError('CONFIGURATION_ERROR', 'Missing OPENAI_API_KEY.')
  }

  const response = await fetch(`${getOpenAiTtsApiBaseUrl()}/audio/speech`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: DEFAULT_TTS_MODEL,
      voice: DEFAULT_TTS_VOICE,
      input: text,
      response_format: 'mp3'
    })
  })

  if (!response.ok) {
    throw new TtsClientError('UPSTREAM_ERROR', 'TTS provider request failed.')
  }

  return response.arrayBuffer()
}
