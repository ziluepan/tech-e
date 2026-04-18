const DEFAULT_OPENAI_API_BASE_URL = 'https://api.openai.com/v1'
const DEFAULT_GOOGLE_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'

function normalizeBaseUrl(url: string) {
  return url.trim().replace(/\/+$/, '')
}

export function getOpenAiAnalysisApiBaseUrl() {
  const configured =
    process.env.OPENAI_ANALYSIS_API_BASE_URL?.trim() ?? process.env.OPENAI_API_BASE_URL?.trim()

  if (!configured) {
    return DEFAULT_OPENAI_API_BASE_URL
  }

  return normalizeBaseUrl(configured)
}

export function getOpenAiTtsApiBaseUrl() {
  const configured =
    process.env.OPENAI_TTS_API_BASE_URL?.trim() ?? process.env.OPENAI_API_BASE_URL?.trim()

  if (!configured) {
    return DEFAULT_OPENAI_API_BASE_URL
  }

  return normalizeBaseUrl(configured)
}

export function getGoogleApiBaseUrl() {
  const configured = process.env.GOOGLE_API_BASE_URL?.trim()

  if (!configured) {
    return DEFAULT_GOOGLE_API_BASE_URL
  }

  return normalizeBaseUrl(configured)
}
