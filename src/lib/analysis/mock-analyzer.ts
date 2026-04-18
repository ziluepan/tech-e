import type {
  AnalysisPattern,
  AnalysisResult,
  AnalysisVocabulary,
  ConnectedSpeechLink
} from '@/lib/analysis/types'

type MatchRule<T> = {
  id: string
  match: RegExp
  build: (match: RegExpMatchArray) => T
}

type TokenPair = {
  raw: string
  normalized: string
}

function correctGrammar(text: string) {
  let corrected = text.trim()

  corrected = corrected.replace(/\bI wants\b/gi, 'I want')
  corrected = corrected.replace(/\bwe needs\b/gi, 'we need')
  corrected = corrected.replace(/\bthey wants\b/gi, 'they want')
  corrected = corrected.replace(/\bneed figure\b/gi, 'need to figure')
  corrected = corrected.replace(/\bwant pick\b/gi, 'want to pick')
  corrected = corrected.replace(/\bwants pick\b/gi, 'want to pick')

  return corrected
}

const patternRules: Array<MatchRule<AnalysisPattern>> = [
  {
    id: 'pattern-want-to',
    match: /\b(want)\s+to\s+([a-z]+)/i,
    build: (match) => ({
      id: 'pattern-want-to',
      label: 'want to + verb',
      pattern: 'want to + 动词原形',
      explanationZh: '这是表达意图和计划的高频结构，换动词就能继续复用。',
      exampleFromInput: `${match[1]} to ${match[2]}`
    })
  },
  {
    id: 'pattern-need-to',
    match: /\b(need)\s+to\s+([a-z]+)/i,
    build: (match) => ({
      id: 'pattern-need-to',
      label: 'need to + verb',
      pattern: 'need to + 动词原形',
      explanationZh: '这是表达“需要做某事”的核心句型，口语和写作都很常见。',
      exampleFromInput: `${match[1]} to ${match[2]}`
    })
  },
  {
    id: 'pattern-have-to',
    match: /\b(have)\s+to\s+([a-z]+)/i,
    build: (match) => ({
      id: 'pattern-have-to',
      label: 'have to + verb',
      pattern: 'have to + 动词原形',
      explanationZh: '这是表达“不得不 / 必须”的高频结构，真实对话里很常见。',
      exampleFromInput: `${match[1]} to ${match[2]}`
    })
  },
  {
    id: 'pattern-going-to',
    match: /\b(am|is|are)\s+going\s+to\s+([a-z]+)/i,
    build: (match) => ({
      id: 'pattern-going-to',
      label: 'be going to + verb',
      pattern: 'be going to + 动词原形',
      explanationZh: '这是表达近期计划和预测的高频口语结构。',
      exampleFromInput: `${match[1]} going to ${match[2]}`
    })
  },
  {
    id: 'pattern-look-into',
    match: /\blook\s+into\s+([a-z]+)/i,
    build: (match) => ({
      id: 'pattern-look-into',
      label: 'verb + into + noun',
      pattern: 'look into + 名词',
      explanationZh: '这是表达“调查、深入了解”的高频搭配，适合整体记忆。',
      exampleFromInput: `look into ${match[1]}`
    })
  },
  {
    id: 'pattern-come-up-with',
    match: /\bcome\s+up\s+with\s+([a-z]+)/i,
    build: (match) => ({
      id: 'pattern-come-up-with',
      label: 'verb + up with + noun',
      pattern: 'come up with + 名词',
      explanationZh: '这是表达“想出、提出”的常用三词短语动词，商务和日常都高频。',
      exampleFromInput: `come up with ${match[1]}`
    })
  },
  {
    id: 'pattern-make-sure',
    match: /\bmake\s+sure\b/i,
    build: () => ({
      id: 'pattern-make-sure',
      label: 'make sure + clause',
      pattern: 'make sure + 从句 / to do',
      explanationZh: '这是表达“务必确认”的高频表达块，实用度高。',
      exampleFromInput: 'make sure'
    })
  },
  {
    id: 'pattern-make-noun',
    match: /\bmake\s+(a\s+decision|arrangements?|a\s+plan|plans?)\b/i,
    build: (match) => ({
      id: `pattern-make-${match[1].replace(/\s+/g, '-')}`.toLowerCase(),
      label: 'make + noun',
      pattern: 'make + 名词',
      explanationZh: '这是典型 delexical 搭配，重点不在 make 本身，而在整个表达块。',
      exampleFromInput: `make ${match[1]}`
    })
  },
  {
    id: 'pattern-take-noun',
    match: /\btake\s+(a\s+break|a\s+look|a\s+decision)\b/i,
    build: (match) => ({
      id: `pattern-take-${match[1].replace(/\s+/g, '-')}`.toLowerCase(),
      label: 'take + noun',
      pattern: 'take + 名词',
      explanationZh: '这是高频 delexical 结构，适合把整个短语当作一个可复用表达学习。',
      exampleFromInput: `take ${match[1]}`
    })
  },
  {
    id: 'pattern-have-noun',
    match: /\bhave\s+(a\s+look|a\s+drink|a\s+break)\b/i,
    build: (match) => ({
      id: `pattern-have-${match[1].replace(/\s+/g, '-')}`.toLowerCase(),
      label: 'have + noun',
      pattern: 'have + 名词',
      explanationZh: '这类 have 搭配在口语里非常自然，通常比直译式表达更地道。',
      exampleFromInput: `have ${match[1]}`
    })
  },
  {
    id: 'pattern-phrasal-pronoun',
    match: /\b([a-z]+)\s+(it|them|him|her)\s+(up|out|away|off|on|back|over|down)\b/i,
    build: (match) => ({
      id: `pattern-phrasal-${match[1]}-${match[3]}`.toLowerCase(),
      label: 'phrasal verb + object + particle',
      pattern: '动词 + 代词宾语 + 小品词',
      explanationZh: '短语动词里如果宾语是代词，通常放在中间，这种位置关系很值得专门掌握。',
      exampleFromInput: `${match[1]} ${match[2]} ${match[3]}`
    })
  }
]

const vocabularyRules: Array<MatchRule<AnalysisVocabulary>> = [
  {
    id: 'word-pick-up',
    match: /\bpick\s+(?:it|them|him|her)\s+up\b/i,
    build: () => ({
      id: 'word-pick-up',
      lemma: 'pick up',
      surface: 'pick up',
      pos: 'phrasal verb',
      explanationZh: '拿起；捡起。',
      reasonToLearn: '生活场景里非常常见，比单独记 pick 更有实战价值。',
      exampleFromInput: 'pick it up'
    })
  },
  {
    id: 'word-take-away',
    match: /\btake\s+(?:it|them|him|her)\s+away\b/i,
    build: () => ({
      id: 'word-take-away',
      lemma: 'take away',
      surface: 'take away',
      pos: 'phrasal verb',
      explanationZh: '拿走；带走。',
      reasonToLearn: '常用于处理物品、移动东西、清理场景，复用率高。',
      exampleFromInput: 'take it away'
    })
  },
  {
    id: 'word-figure-out',
    match: /\bfigure\s+(?:it|them|this|that)\s+out\b/i,
    build: () => ({
      id: 'word-figure-out',
      lemma: 'figure out',
      surface: 'figure out',
      pos: 'phrasal verb',
      explanationZh: '弄明白；搞清楚。',
      reasonToLearn: '表达“想明白、找到办法”时非常自然。',
      exampleFromInput: 'figure it out'
    })
  },
  {
    id: 'word-find-out',
    match: /\bfind\s+out\b/i,
    build: () => ({
      id: 'word-find-out',
      lemma: 'find out',
      surface: 'find out',
      pos: 'phrasal verb',
      explanationZh: '查明；弄清楚。',
      reasonToLearn: '和信息获取、调查、发现结果高度相关，实用性强。',
      exampleFromInput: 'find out'
    })
  },
  {
    id: 'word-look-into',
    match: /\blook\s+into\b/i,
    build: () => ({
      id: 'word-look-into',
      lemma: 'look into',
      surface: 'look into',
      pos: 'phrasal verb',
      explanationZh: '调查；研究；深入了解。',
      reasonToLearn: 'British Council 明确把它作为高频 phrasal verb 示例，商务和问题排查里都很常见。',
      exampleFromInput: 'look into'
    })
  },
  {
    id: 'word-come-up-with',
    match: /\bcome\s+up\s+with\b/i,
    build: () => ({
      id: 'word-come-up-with',
      lemma: 'come up with',
      surface: 'come up with',
      pos: 'phrasal-prepositional verb',
      explanationZh: '想出；提出。',
      reasonToLearn: 'British Council 用它示范三词短语动词，是表达“提出方案”的核心口语块。',
      exampleFromInput: 'come up with'
    })
  },
  {
    id: 'word-sort-out',
    match: /\bsort\s+(?:the\s+)?[a-z]+\s+out\b|\bsort\s+out\b/i,
    build: () => ({
      id: 'word-sort-out',
      lemma: 'sort out',
      surface: 'sort out',
      pos: 'phrasal verb',
      explanationZh: '解决；理清；处理好。',
      reasonToLearn: 'Cambridge 用它对比正式词 solve/resolve，说明它在口语里很高频。',
      exampleFromInput: 'sort out'
    })
  },
  {
    id: 'word-fill-in',
    match: /\bfill\s+(?:it|this|the\s+\w+)?\s*in\b/i,
    build: () => ({
      id: 'word-fill-in',
      lemma: 'fill in',
      surface: 'fill in',
      pos: 'phrasal verb',
      explanationZh: '填写。',
      reasonToLearn: 'British Council 把它列为常见可分短语动词，表格和表单场景很常见。',
      exampleFromInput: 'fill it in'
    })
  },
  {
    id: 'word-bring-up',
    match: /\bbring\s+(?:it|that|the\s+\w+)?\s*up\b/i,
    build: () => ({
      id: 'word-bring-up',
      lemma: 'bring up',
      surface: 'bring up',
      pos: 'phrasal verb',
      explanationZh: '提起；提出（话题）。',
      reasonToLearn: 'British Council 把它列为常见可分短语动词，会议和讨论场景高频。',
      exampleFromInput: 'bring it up'
    })
  },
  {
    id: 'word-look-after',
    match: /\blook\s+after\b/i,
    build: () => ({
      id: 'word-look-after',
      lemma: 'look after',
      surface: 'look after',
      pos: 'prepositional verb',
      explanationZh: '照顾；照看。',
      reasonToLearn: 'British Council 和 Cambridge 都把它作为常见不可分结构示例。',
      exampleFromInput: 'look after'
    })
  },
  {
    id: 'word-come-across',
    match: /\bcome\s+across\b/i,
    build: () => ({
      id: 'word-come-across',
      lemma: 'come across',
      surface: 'come across',
      pos: 'phrasal verb',
      explanationZh: '偶然发现；碰见。',
      reasonToLearn: 'British Council 将它列为常见不可分 phrasal verb，阅读和口语都实用。',
      exampleFromInput: 'come across'
    })
  },
  {
    id: 'word-get-over',
    match: /\bget\s+over\b/i,
    build: () => ({
      id: 'word-get-over',
      lemma: 'get over',
      surface: 'get over',
      pos: 'phrasal verb',
      explanationZh: '恢复；走出。',
      reasonToLearn: 'British Council 把它列为常见不可分 phrasal verb，情绪和健康场景常见。',
      exampleFromInput: 'get over'
    })
  },
  {
    id: 'word-get-rid-of',
    match: /\bget\s+rid\s+of\b/i,
    build: () => ({
      id: 'word-get-rid-of',
      lemma: 'get rid of',
      surface: 'get rid of',
      pos: 'phrasal-prepositional verb',
      explanationZh: '摆脱；清除。',
      reasonToLearn: 'British Council 把它列为常见三词结构，生活和整理场景非常常用。',
      exampleFromInput: 'get rid of'
    })
  },
  {
    id: 'word-get-on-with',
    match: /\bget\s+on\s+with\b/i,
    build: () => ({
      id: 'word-get-on-with',
      lemma: 'get on with',
      surface: 'get on with',
      pos: 'phrasal-prepositional verb',
      explanationZh: '与……相处得好；继续做。',
      reasonToLearn: 'British Council 把它列为常见三词短语动词，社交场景高频。',
      exampleFromInput: 'get on with'
    })
  },
  {
    id: 'word-put-up-with',
    match: /\bput\s+up\s+with\b/i,
    build: () => ({
      id: 'word-put-up-with',
      lemma: 'put up with',
      surface: 'put up with',
      pos: 'phrasal-prepositional verb',
      explanationZh: '忍受。',
      reasonToLearn: 'British Council 将它列为高频三词结构，口语里很常见。',
      exampleFromInput: 'put up with'
    })
  },
  {
    id: 'word-look-forward-to',
    match: /\blook\s+forward\s+to\b/i,
    build: () => ({
      id: 'word-look-forward-to',
      lemma: 'look forward to',
      surface: 'look forward to',
      pos: 'phrasal-prepositional verb',
      explanationZh: '期待。',
      reasonToLearn: 'British Council 和 Cambridge 都把它列为典型三词结构，邮件和日常交流高频。',
      exampleFromInput: 'look forward to'
    })
  },
  {
    id: 'word-work-out',
    match: /\bwork\s+out\b/i,
    build: () => ({
      id: 'word-work-out',
      lemma: 'work out',
      surface: 'work out',
      pos: 'phrasal verb',
      explanationZh: '解决；算出；进展顺利。',
      reasonToLearn: '一词多义且使用频率高，很值得作为词块整体记忆。',
      exampleFromInput: 'work out'
    })
  },
  {
    id: 'word-move-on',
    match: /\bmove\s+on\b/i,
    build: () => ({
      id: 'word-move-on',
      lemma: 'move on',
      surface: 'move on',
      pos: 'phrasal verb',
      explanationZh: '继续往下进行；翻篇。',
      reasonToLearn: '会议、叙事推进、情绪转场里都很常见。',
      exampleFromInput: 'move on'
    })
  },
  {
    id: 'word-go-on',
    match: /\bgo\s+on\b/i,
    build: () => ({
      id: 'word-go-on',
      lemma: 'go on',
      surface: 'go on',
      pos: 'phrasal verb',
      explanationZh: '继续；发生。',
      reasonToLearn: '是推进叙述和表达“继续”的核心口语短语。',
      exampleFromInput: 'go on'
    })
  },
  {
    id: 'word-make-sure',
    match: /\bmake\s+sure\b/i,
    build: () => ({
      id: 'word-make-sure',
      lemma: 'make sure',
      surface: 'make sure',
      pos: 'verb phrase',
      explanationZh: '务必确认；确保。',
      reasonToLearn: '在请求、提醒、流程说明里非常高频。',
      exampleFromInput: 'make sure'
    })
  },
  {
    id: 'word-make-a-decision',
    match: /\bmake\s+a\s+decision\b/i,
    build: () => ({
      id: 'word-make-a-decision',
      lemma: 'make a decision',
      surface: 'make a decision',
      pos: 'delexical expression',
      explanationZh: '做决定。',
      reasonToLearn: 'British Council 的 delexical verbs 和 listening 材料都反复用它，属于高频块。',
      exampleFromInput: 'make a decision'
    })
  },
  {
    id: 'word-make-arrangements',
    match: /\bmake\s+arrangements?\b/i,
    build: () => ({
      id: 'word-make-arrangements',
      lemma: 'make arrangements',
      surface: 'make arrangements',
      pos: 'delexical expression',
      explanationZh: '做安排。',
      reasonToLearn: 'British Council 把 arrangements 列在 make 的常见搭配里，很适合整体记忆。',
      exampleFromInput: 'make arrangements'
    })
  },
  {
    id: 'word-take-a-break',
    match: /\btake\s+a\s+break\b/i,
    build: () => ({
      id: 'word-take-a-break',
      lemma: 'take a break',
      surface: 'take a break',
      pos: 'delexical expression',
      explanationZh: '休息一下。',
      reasonToLearn: 'British Council 把它列为 take 的核心搭配，口语和工作场景高频。',
      exampleFromInput: 'take a break'
    })
  },
  {
    id: 'word-have-a-look',
    match: /\bhave\s+a\s+look\b/i,
    build: () => ({
      id: 'word-have-a-look',
      lemma: 'have a look',
      surface: 'have a look',
      pos: 'delexical expression',
      explanationZh: '看一下。',
      reasonToLearn: 'British Council 把它列为 have 的常见搭配，是很自然的口语块。',
      exampleFromInput: 'have a look'
    })
  },
  {
    id: 'word-want-to',
    match: /\bwant\s+to\b/i,
    build: () => ({
      id: 'word-want-to',
      lemma: 'want to',
      surface: 'want to',
      pos: 'verb phrase',
      explanationZh: '想要做……；打算做……。',
      reasonToLearn: '与其单独记 want，不如直接掌握更常用的整块表达。',
      exampleFromInput: 'want to'
    })
  },
  {
    id: 'word-need-to',
    match: /\bneed\s+to\b/i,
    build: () => ({
      id: 'word-need-to',
      lemma: 'need to',
      surface: 'need to',
      pos: 'verb phrase',
      explanationZh: '需要做……。',
      reasonToLearn: '它是最常见的“需求 / 必要性”表达块之一。',
      exampleFromInput: 'need to'
    })
  },
  {
    id: 'word-have-to',
    match: /\bhave\s+to\b/i,
    build: () => ({
      id: 'word-have-to',
      lemma: 'have to',
      surface: 'have to',
      pos: 'verb phrase',
      explanationZh: '不得不；必须。',
      reasonToLearn: '在真实对话里比 must 更常用，值得整体记忆。',
      exampleFromInput: 'have to'
    })
  },
  {
    id: 'word-going-to',
    match: /\bgoing\s+to\b/i,
    build: () => ({
      id: 'word-going-to',
      lemma: 'going to',
      surface: 'going to',
      pos: 'verb phrase',
      explanationZh: '将要；打算。',
      reasonToLearn: '它在口语里高频弱读，既值得记意思，也值得练读法。',
      exampleFromInput: 'going to'
    })
  }
]

function uniqueById<T extends { id: string }>(items: T[]) {
  return items.filter((item, index) => items.findIndex((candidate) => candidate.id === item.id) === index)
}

function extractPatterns(text: string) {
  const patterns = patternRules
    .map((rule) => {
      const match = text.match(rule.match)
      return match ? rule.build(match) : null
    })
    .filter((pattern): pattern is AnalysisPattern => pattern !== null)

  return uniqueById(patterns).slice(0, 6)
}

function extractVocabulary(text: string) {
  const vocabulary = vocabularyRules
    .map((rule) => {
      const match = text.match(rule.match)
      return match ? rule.build(match) : null
    })
    .filter((word): word is AnalysisVocabulary => word !== null)

  return uniqueById(vocabulary).slice(0, 8)
}

function tokenizeWords(text: string): TokenPair[] {
  const matches = text.match(/[A-Za-z']+/g) ?? []
  return matches.map((raw) => ({
    raw,
    normalized: raw.toLowerCase()
  }))
}

function isVowel(char: string) {
  return /^[aeiou]$/i.test(char)
}

function getTeachingSound(word: string) {
  const normalized = word.toLowerCase()

  const overrides: Record<string, string> = {
    about: 'ə-bout',
    and: 'ən',
    away: 'yə-way',
    did: 'di',
    figure: 'fi-guər',
    find: 'fain',
    go: 'gow',
    have: 'haf',
    her: 'ər',
    it: 'it',
    move: 'moo-v',
    need: 'nee-d',
    of: 'əv',
    on: 'wan',
    out: 'out',
    pick: 'pi',
    take: 'tay',
    to: 'tə',
    want: 'wan',
    would: 'wud',
    you: 'ju'
  }

  return overrides[normalized] ?? normalized
}

function formatConnectedSpeechChunk(from: TokenPair, to?: TokenPair) {
  const fromWord = from.normalized
  const toWord = to?.normalized

  if (fromWord === 'pick' && toWord === 'it') return 'pi-kit'
  if (fromWord === 'take' && toWord === 'it') return 'tay-kit'
  if (fromWord === 'figure' && toWord === 'it') return 'fi-guər-it'
  if (fromWord === 'did' && toWord === 'you') return 'di-ju'
  if (fromWord === 'would' && toWord === 'you') return 'wud-ju'
  if (fromWord === 'have' && toWord === 'to') return 'haf-tə'
  if (fromWord === 'need' && toWord === 'to') return 'nee-də'
  if (fromWord === 'want' && toWord === 'to') return 'wan-tə'
  if (fromWord === 'go' && toWord === 'on') return 'gow-wan'
  if (fromWord === 'take' && toWord === 'away') return 'tay-kə-way'
  if (fromWord === 'before' && toWord === 'they') return 'bi-fore-they'

  if (!to) {
    return getTeachingSound(from.raw)
  }

  return [getTeachingSound(from.raw), getTeachingSound(to.raw)].filter(Boolean).join('-')
}

function buildConnectedSpeechLink(from: TokenPair, to: TokenPair): ConnectedSpeechLink | null {
  const fromWord = from.normalized
  const toWord = to.normalized
  const fromLast = fromWord.at(-1) ?? ''
  const toFirst = toWord.at(0) ?? ''

  if (fromWord === 'did' && toWord === 'you') {
    return {
      fromWord,
      toWord,
      type: 'assimilation',
      display: formatConnectedSpeechChunk(from, to),
      explanationZh: 'd 和 you 的 y 连在一起时，口语里常听起来像 “didju”。'
    }
  }

  if (fromWord === 'would' && toWord === 'you') {
    return {
      fromWord,
      toWord,
      type: 'assimilation',
      display: formatConnectedSpeechChunk(from, to),
      explanationZh: 'd + you 常会并成更紧的一块，听感上接近 “wouldju”。'
    }
  }

  if (toWord === 'to') {
    return {
      fromWord,
      toWord,
      type: 'reduction',
      display: formatConnectedSpeechChunk(from, to),
      explanationZh: 'to 在弱读里通常接近 “tə”，前后词会一起顺下来。'
    }
  }

  if (toWord === 'and') {
    return {
      fromWord,
      toWord,
      type: 'reduction',
      display: formatConnectedSpeechChunk(from, to),
      explanationZh: 'and 在口语里常弱读成很轻的 n，前后词不会完整断开。'
    }
  }

  if (toWord === 'of') {
    return {
      fromWord,
      toWord,
      type: 'reduction',
      display: formatConnectedSpeechChunk(from, to),
      explanationZh: 'of 常弱读成 “əv / ə”，要把它当成轻轻带过的连接。'
    }
  }

  if (toWord === 'her') {
    return {
      fromWord,
      toWord,
      type: 'reduction',
      display: formatConnectedSpeechChunk(from, to),
      explanationZh: 'her 在非重读位置经常弱化，前后更容易连成一个节奏块。'
    }
  }

  if (fromWord === 'next' && isVowel(toFirst)) {
    return {
      fromWord,
      toWord,
      type: 'elision',
      display: 'nex-t',
      explanationZh: '词尾的 t 在快读里可能弱化或几乎听不出来，但节奏会保留。'
    }
  }

  if (isVowel(fromLast) && isVowel(toFirst)) {
    return {
      fromWord,
      toWord,
      type: 'linking',
      display: formatConnectedSpeechChunk(from, to),
      explanationZh: '前一个词尾和后一个词首都是元音时，口语里会自然滑过去。'
    }
  }

  if (!isVowel(fromLast) && isVowel(toFirst)) {
    return {
      fromWord,
      toWord,
      type: 'linking',
      display: formatConnectedSpeechChunk(from, to),
      explanationZh: '前一个词尾辅音直接连到后一个词首元音，读起来会更顺。'
    }
  }

  return null
}

function annotateConnectedSpeech(text: string) {
  const normalized = text.trim()
  const tokens = tokenizeWords(normalized)
  const links: ConnectedSpeechLink[] = []
  const linksByStartIndex = new Map<number, ConnectedSpeechLink>()

  for (let index = 0; index < tokens.length - 1; index += 1) {
    const link = buildConnectedSpeechLink(tokens[index], tokens[index + 1])

    if (link) {
      links.push(link)
      linksByStartIndex.set(index, link)
    }
  }

  const uniqueLinks = links.filter(
    (link, index) =>
      links.findIndex(
        (candidate) =>
          candidate.fromWord === link.fromWord &&
          candidate.toWord === link.toWord &&
          candidate.type === link.type
      ) === index
  )

  const annotatedWords: string[] = []

  for (let index = 0; index < tokens.length; index += 1) {
    const link = linksByStartIndex.get(index)

    if (link) {
      annotatedWords.push(`[${link.display}]`)
      index += 1
      continue
    }

    annotatedWords.push(tokens[index].raw)
  }

  const trailingPunctuation = normalized.match(/[.!?]+$/)?.[0] ?? ''
  const annotatedBase = annotatedWords.join(' ')
  const annotated = trailingPunctuation ? `${annotatedBase}${trailingPunctuation}` : annotatedBase

  return {
    annotatedText: annotated,
    sentences: [
      {
        sentenceId: 'sentence-1',
        text: normalized,
        annotated,
        links: uniqueLinks
      }
    ]
  }
}

function fallbackVocabulary(text: string) {
  const lower = text.toLowerCase()

  if (lower.includes('want to')) {
    return [
      {
        id: 'word-want-to',
        lemma: 'want to',
        surface: 'want to',
        pos: 'verb phrase',
        explanationZh: '想要做……；打算做……。',
        reasonToLearn: '这是最常见的表达意图的整块搭配之一。',
        exampleFromInput: 'want to'
      }
    ]
  }

  return []
}

export function analyzeTextMock(text: string): AnalysisResult {
  const originalText = text.trim()
  const correctedText = correctGrammar(originalText)
  const patterns = extractPatterns(correctedText)
  const vocabulary = extractVocabulary(correctedText)
  const connectedSpeech = annotateConnectedSpeech(correctedText)

  return {
    input: {
      originalText,
      correctedText,
      text: correctedText
    },
    patterns,
    vocabulary: vocabulary.length > 0 ? vocabulary : fallbackVocabulary(correctedText),
    connectedSpeech
  }
}
