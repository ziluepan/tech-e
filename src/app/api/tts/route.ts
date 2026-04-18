import { synthesizeSpeech, TtsClientError } from '@/lib/tts/openai'
import { validateEnglishTextInput } from '@/lib/validation/text'

type TtsRequestBody = {
  text?: string
}

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const body = (await request.json()) as TtsRequestBody
  const validation = validateEnglishTextInput(body.text)

  if (!validation.ok) {
    return Response.json({ error: validation.error }, { status: validation.status })
  }

  try {
    const audioBuffer = await synthesizeSpeech(validation.text)

    return new Response(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-store'
      }
    })
  } catch (error) {
    if (error instanceof TtsClientError && error.code === 'CONFIGURATION_ERROR') {
      return Response.json(
        {
          error: {
            code: 'TTS_NOT_CONFIGURED',
            message: 'Speech generation is not configured.'
          }
        },
        { status: 500 }
      )
    }

    return Response.json(
      {
        error: {
          code: 'TTS_UNAVAILABLE',
          message: 'Speech generation is temporarily unavailable.'
        }
      },
      { status: 502 }
    )
  }
}
