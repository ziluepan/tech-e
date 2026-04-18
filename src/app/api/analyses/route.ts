import { analyzeText, AnalysisProviderError } from '@/lib/analysis/analyze-text'
import { validateEnglishTextInput } from '@/lib/validation/text'

type AnalyzeRequestBody = {
  text?: string
}

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const body = (await request.json()) as AnalyzeRequestBody
  const validation = validateEnglishTextInput(body.text)

  if (!validation.ok) {
    return Response.json({ error: validation.error }, { status: validation.status })
  }

  try {
    return Response.json(await analyzeText(validation.text))
  } catch (error) {
    if (error instanceof AnalysisProviderError && error.code === 'CONFIGURATION_ERROR') {
      return Response.json(
        {
          error: {
            code: 'ANALYSIS_NOT_CONFIGURED',
            message: 'Analysis provider is not configured.'
          }
        },
        { status: 500 }
      )
    }

    return Response.json(
      {
        error: {
          code: 'ANALYSIS_UNAVAILABLE',
          message: 'Text analysis is temporarily unavailable.'
        }
      },
      { status: 502 }
    )
  }
}
