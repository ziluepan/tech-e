import { expect, test } from '@playwright/test'

function createSilentWavBuffer(durationMs = 250) {
  const sampleRate = 8000
  const numChannels = 1
  const bitsPerSample = 16
  const bytesPerSample = bitsPerSample / 8
  const sampleCount = Math.floor((sampleRate * durationMs) / 1000)
  const dataSize = sampleCount * numChannels * bytesPerSample
  const buffer = Buffer.alloc(44 + dataSize)

  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + dataSize, 4)
  buffer.write('WAVE', 8)
  buffer.write('fmt ', 12)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(numChannels, 22)
  buffer.writeUInt32LE(sampleRate, 24)
  buffer.writeUInt32LE(sampleRate * numChannels * bytesPerSample, 28)
  buffer.writeUInt16LE(numChannels * bytesPerSample, 32)
  buffer.writeUInt16LE(bitsPerSample, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(dataSize, 40)

  return buffer
}

test('user can analyze text, see results, and play audio', async ({ page }) => {
  await page.route('**/api/analyses', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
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
            explanationZh: '表达想要做某事。',
            exampleFromInput: 'I want to pick it up'
          }
        ],
        vocabulary: [
          {
            id: 'word-1',
            lemma: 'pick up',
            surface: 'pick up',
            pos: 'phrasal verb',
            explanationZh: '拿起。',
            reasonToLearn: '高频短语动词。',
            exampleFromInput: 'pick it up'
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
                  type: 'linking',
                  display: 'pi-kit',
                  explanationZh: '辅音和元音自然连读。'
                }
              ]
            }
          ]
        }
      })
    })
  })

  await page.route('**/api/tts', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'audio/wav',
      body: createSilentWavBuffer()
    })
  })

  await page.goto('/')
  await page.waitForLoadState('networkidle')

  await page.getByLabel('English text').fill('I want to pick it up and take it away.')
  await page.getByRole('button', { name: 'Analyze text' }).click()

  await expect(page.getByRole('heading', { name: 'Common Patterns' })).toBeVisible()
  await expect(page.getByText('want to + verb')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Words Worth Learning' })).toBeVisible()
  await expect(page.getByText('pick up')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Connected Speech' })).toBeVisible()
  await expect(page.getByText('pi-kit', { exact: true })).toBeVisible()

  const audio = page.getByTestId('tts-audio-player')
  await expect(audio).toBeVisible()

  const startedPlaying = await audio.evaluate(async (element) => {
    const media = element as HTMLAudioElement
    media.muted = true

    try {
      await media.play()
      return !media.paused
    } catch {
      return false
    }
  })

  expect(startedPlaying).toBe(true)
})
