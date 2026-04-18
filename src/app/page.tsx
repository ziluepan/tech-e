'use client'

import React, { FormEvent, useState } from 'react'

import type { AnalysisResult } from '@/lib/analysis/types'

type RequestState = {
  loading: boolean
  error: string | null
  result: AnalysisResult | null
  audioUrl: string | null
}

const initialState: RequestState = {
  loading: false,
  error: null,
  result: null,
  audioUrl: null
}

export default function HomePage() {
  const [text, setText] = useState('')
  const [state, setState] = useState<RequestState>(initialState)

  async function loadAudio(nextText: string) {
    try {
      const ttsResponse = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text: nextText })
      })

      if (!ttsResponse.ok) {
        return
      }

      const audioBlob = await ttsResponse.blob()
      const audioUrl = URL.createObjectURL(audioBlob)

      setState((current) => ({
        ...current,
        audioUrl
      }))
    } catch {
      // Keep the analysis result visible even if audio generation fails.
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setState({
      loading: true,
      error: null,
      result: null,
      audioUrl: null
    })

    const analysisResponse = await fetch('/api/analyses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text })
    })

    const analysisPayload = await analysisResponse.json()

    if (!analysisResponse.ok) {
      setState({
        loading: false,
        error: analysisPayload.error?.message ?? 'Analysis failed.',
        result: null,
        audioUrl: null
      })
      return
    }

    setState({
      loading: false,
      error: null,
      result: analysisPayload,
      audioUrl: null
    })

    void loadAudio(analysisPayload.input.correctedText)
  }

  return (
    <main className="page-shell">
      <section className="hero">
        <div className="hero-grid">
          <div>
            <p className="hero-kicker">English learning studio</p>
            <h1>Turn raw English into study-ready feedback.</h1>
            <p>
              Paste one short passage and get a clean learning view of reusable patterns,
              worthwhile vocabulary, connected-speech cues, and a playable voice track.
            </p>
          </div>

          <aside className="hero-panel" aria-label="What you get">
            <p className="hero-panel-title">What you get</p>
            <ul className="hero-panel-list">
              <li>
                <strong>Patterns:</strong> reusable sentence frames instead of abstract grammar jargon.
              </li>
              <li>
                <strong>Vocabulary:</strong> expression chunks worth retaining, not filler words.
              </li>
              <li>
                <strong>Connected speech:</strong> readable rhythm hints for smoother listening and speaking.
              </li>
            </ul>
          </aside>
        </div>
      </section>

      <form className="analysis-form" onSubmit={handleSubmit}>
        <div className="form-card">
          <label className="field-label" htmlFor="english-text">
            English text
          </label>
          <p className="field-note">
            Keep it to one short paragraph for the clearest pattern and pronunciation feedback.
          </p>
          <textarea
            className="text-input"
            id="english-text"
            name="english-text"
            rows={6}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Paste English text here. Example: I want to pick it up and take it away."
          />
          <div className="form-footer">
            <span className="character-note">{text.trim().length} characters</span>
            <button className="primary-button" type="submit" disabled={state.loading}>
              {state.loading ? 'Analyzing...' : 'Analyze text'}
            </button>
          </div>
        </div>
      </form>

      {state.error ? (
        <p className="error-banner" role="alert">
          {state.error}
        </p>
      ) : null}

      {state.result ? (
        <section aria-label="analysis-result" className="results-shell">
          <div className="results-grid">
            <section className="card card-audio">
              <div className="card-header">
                <div>
                  <h2>Grammar-adjusted text</h2>
                  <p className="card-subtitle">
                    Obvious grammar issues are corrected first, and the corrected version is used for
                    the analysis and the generated audio.
                  </p>
                </div>
              </div>

              <div className="speech-lines">
                <div className="speech-row">
                  <p className="speech-row-label">Original input</p>
                  <p className="speech-row-text">{state.result.input.originalText}</p>
                </div>

                <div className="speech-row speech-row-annotated">
                  <p className="speech-row-label">Corrected text</p>
                  <p className="speech-row-text">{state.result.input.correctedText}</p>
                </div>
              </div>
            </section>

            <section className="card card-audio">
              <div className="card-header">
                <div>
                  <h2>Audio</h2>
                  <p className="card-subtitle">
                    Use the generated playback to shadow the original text and compare your rhythm.
                  </p>
                </div>
              </div>

              {state.audioUrl ? (
                <audio
                  className="audio-player"
                  controls
                  src={state.audioUrl}
                  data-testid="tts-audio-player"
                />
              ) : (
                <p className="audio-state">Audio is temporarily unavailable.</p>
              )}
            </section>

            <section className="card card-patterns">
              <div className="card-header">
                <div>
                  <h2>Common Patterns</h2>
                  <p className="card-subtitle">
                    Focus on structures you can swap into new sentences, not rules in isolation.
                  </p>
                </div>
              </div>

              <ul className="list-reset">
                {state.result.patterns.map((pattern) => (
                  <li className="list-item" key={pattern.id}>
                    <p className="list-item-title">{pattern.label}</p>
                    <p className="list-item-meta">{pattern.pattern}</p>
                    <p>{pattern.explanationZh}</p>
                    <p className="excerpt">{pattern.exampleFromInput}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card card-vocabulary">
              <div className="card-header">
                <div>
                  <h2>Words Worth Learning</h2>
                  <p className="card-subtitle">
                    These items are shown as useful chunks so they are easier to recall in context.
                  </p>
                </div>
              </div>

              <ul className="list-reset">
                {state.result.vocabulary.map((word) => (
                  <li className="list-item" key={word.id}>
                    <p className="list-item-title">{word.surface}</p>
                    <p className="list-item-meta">{word.pos}</p>
                    <p>{word.explanationZh}</p>
                    <p>{word.reasonToLearn}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card card-speech">
              <div className="card-header">
                <div>
                  <h2>Connected Speech</h2>
                  <p className="card-subtitle">
                    Read the original line first, then compare it with the teaching line below to hear
                    where native rhythm smooths the joins.
                  </p>
                </div>
              </div>

              <div className="speech-lines">
                {state.result.connectedSpeech.sentences.map((sentence) => (
                  <section className="speech-pair" key={sentence.sentenceId}>
                    <div className="speech-row">
                      <p className="speech-row-label">Original</p>
                      <p className="speech-row-text">{sentence.text}</p>
                    </div>

                    <div className="speech-row speech-row-annotated">
                      <p className="speech-row-label">Connected speech</p>
                      <p className="speech-row-text">{sentence.annotated}</p>
                    </div>

                    {sentence.links.length > 0 ? (
                      <ul className="speech-chip-list">
                        {sentence.links.map((link) => (
                          <li
                            className="speech-chip"
                            key={`${sentence.sentenceId}-${link.fromWord}-${link.toWord}-${link.type}`}
                          >
                            <strong>{link.display}</strong>
                            <p>{link.explanationZh}</p>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </section>
                ))}
              </div>
            </section>
          </div>
        </section>
      ) : null}
    </main>
  )
}
