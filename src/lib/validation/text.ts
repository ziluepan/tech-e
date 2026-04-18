const MAX_TEXT_LENGTH = 2000

export type TextValidationResult =
  | {
      ok: true
      text: string
    }
  | {
      ok: false
      status: number
      error: {
        code: 'INVALID_INPUT' | 'TEXT_TOO_LONG'
        message: string
      }
    }

export function validateEnglishTextInput(input: unknown): TextValidationResult {
  const text = typeof input === 'string' ? input.trim() : ''

  if (!text) {
    return {
      ok: false,
      status: 400,
      error: {
        code: 'INVALID_INPUT',
        message: 'Text is required.'
      }
    }
  }

  if (text.length > MAX_TEXT_LENGTH) {
    return {
      ok: false,
      status: 400,
      error: {
        code: 'TEXT_TOO_LONG',
        message: `Text must be ${MAX_TEXT_LENGTH} characters or fewer.`
      }
    }
  }

  return {
    ok: true,
    text
  }
}
