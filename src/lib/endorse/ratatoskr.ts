export type RatatoskrResult = {
  passed: boolean
  foundWords: string[]
  warnings: string[]
}

const NG_WORDS = [
  'バカ',
  '馬鹿',
  '最悪',
  '使えない',
  '役立たず',
  '差別',
  'ハラスメント',
  'クビ',
]

const COERCIVE_PHRASES = [
  'ぜひ高く評価',
  '必ず高評価',
  '絶対に評価',
  '高く評価していただけると',
]

export function checkRatatoskr(
  publicFeedback: string,
  privateMessage: string
): RatatoskrResult {
  const allText = `${publicFeedback} ${privateMessage}`
  const foundWords = NG_WORDS.filter((word) => allText.includes(word))
  const warnings = COERCIVE_PHRASES.filter((phrase) => allText.includes(phrase))

  return {
    passed: foundWords.length === 0,
    foundWords,
    warnings,
  }
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
