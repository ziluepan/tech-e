import { describe, expect, it } from 'vitest'

import { analyzeTextMock } from '@/lib/analysis/mock-analyzer'

describe('analyzeTextMock', () => {
  it('returns learnable patterns, focused vocabulary, and readable connected speech', () => {
    const result = analyzeTextMock('I want to pick it up and take it away.')

    expect(result.input.originalText).toBe('I want to pick it up and take it away.')
    expect(result.input.correctedText).toBe('I want to pick it up and take it away.')
    expect(result.patterns).toHaveLength(2)
    expect(result.vocabulary).toHaveLength(3)
    expect(result.patterns.map((pattern) => pattern.label)).toEqual([
      'want to + verb',
      'phrasal verb + object + particle'
    ])
    expect(result.vocabulary.map((word) => word.lemma)).toEqual([
      'pick up',
      'take away',
      'want to'
    ])
    expect(result.vocabulary.map((word) => word.surface)).not.toEqual(
      expect.arrayContaining(['it', 'and', 'i'])
    )
    expect(result.connectedSpeech.annotatedText).toContain('[wan-tə]')
    expect(result.connectedSpeech.annotatedText).toContain('[pi-kit]')
    expect(result.connectedSpeech.annotatedText).toContain('[tay-kit]')
    expect(result.connectedSpeech.sentences[0].links).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fromWord: 'pick',
          toWord: 'it',
          type: 'linking',
          display: 'pi-kit'
        })
      ])
    )
  })

  it('extracts reusable structures from a different sentence without surfacing low-value words', () => {
    const result = analyzeTextMock('We need to figure it out before we move on.')

    expect(result.patterns.map((pattern) => pattern.label)).toContain('need to + verb')
    expect(result.patterns.map((pattern) => pattern.label)).toContain(
      'phrasal verb + object + particle'
    )
    expect(result.vocabulary.map((word) => word.lemma)).toEqual(
      expect.arrayContaining(['figure out', 'move on'])
    )
    expect(result.vocabulary.map((word) => word.surface)).not.toEqual(
      expect.arrayContaining(['we', 'before', 'it'])
    )
    expect(result.connectedSpeech.annotatedText).toContain('[fi-guər-it]')
  })

  it('corrects basic grammar before downstream analysis', () => {
    const result = analyzeTextMock('I wants pick it up and take it away.')

    expect(result.input.originalText).toBe('I wants pick it up and take it away.')
    expect(result.input.correctedText).toBe('I want to pick it up and take it away.')
    expect(result.input.text).toBe('I want to pick it up and take it away.')
    expect(result.patterns.map((pattern) => pattern.label)).toContain('want to + verb')
  })

  it('covers more high-value chunks and multiple connected-speech types', () => {
    const result = analyzeTextMock('Did you have to find out about it and ask her to go on?')

    expect(result.patterns.map((pattern) => pattern.label)).toEqual(
      expect.arrayContaining(['have to + verb'])
    )
    expect(result.vocabulary.map((word) => word.lemma)).toEqual(
      expect.arrayContaining(['have to', 'find out', 'go on'])
    )
    expect(result.connectedSpeech.sentences[0].links).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ fromWord: 'did', toWord: 'you', type: 'assimilation' }),
        expect.objectContaining({ fromWord: 'have', toWord: 'to', type: 'reduction' }),
        expect.objectContaining({ fromWord: 'go', toWord: 'on', type: 'linking' })
      ])
    )
    expect(result.connectedSpeech.annotatedText).toContain('[di-ju]')
    expect(result.connectedSpeech.annotatedText).toContain('[haf-tə]')
    expect(result.connectedSpeech.annotatedText).toContain('[gow-wan]')
  })

  it('includes source-backed common phrasal verbs and delexical expressions', () => {
    const result = analyzeTextMock(
      'We need to look into the problem, come up with a solution, and make a decision.'
    )

    expect(result.patterns.map((pattern) => pattern.label)).toEqual(
      expect.arrayContaining(['need to + verb', 'verb + up with + noun', 'make + noun'])
    )
    expect(result.vocabulary.map((word) => word.lemma)).toEqual(
      expect.arrayContaining(['look into', 'come up with', 'make a decision'])
    )
  })
})
