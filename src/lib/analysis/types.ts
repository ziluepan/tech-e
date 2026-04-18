export type AnalysisPattern = {
  id: string
  label: string
  pattern: string
  explanationZh: string
  exampleFromInput: string
}

export type AnalysisVocabulary = {
  id: string
  lemma: string
  surface: string
  pos: string
  explanationZh: string
  reasonToLearn: string
  exampleFromInput: string
}

export type ConnectedSpeechLink = {
  fromWord: string
  toWord: string
  type: 'linking' | 'reduction' | 'assimilation' | 'elision'
  display: string
  explanationZh: string
}

export type AnalysisResult = {
  input: {
    originalText: string
    correctedText: string
    text: string
  }
  patterns: AnalysisPattern[]
  vocabulary: AnalysisVocabulary[]
  connectedSpeech: {
    annotatedText: string
    sentences: Array<{
      sentenceId: string
      text: string
      annotated: string
      links: ConnectedSpeechLink[]
    }>
  }
}
