export type ReskillSuggestion = {
  type: 'skill_trend' | 'reskill_match'
  title: string
  body: string
  evidence_fields: string[]
}

export type ReskillAiResponse = {
  suggestions: ReskillSuggestion[]
  disclaimer: string
  is_mock: true
}

export const U002_RESKILL_AI_MOCK: ReskillAiResponse = {
  suggestions: [
    {
      type: 'reskill_match',
      title: 'AI・データサイエンス講座との高い親和性',
      body: 'A大学でのNLP研究経験と現職のフィンテックデータ分析スキルを組み合わせると、生成AI活用領域での市場価値が大きく向上する可能性があります。A大学のリカレント講座はこの連続性を活かせる内容です。',
      evidence_fields: ['修士研究（NLP）', '現職キャリア（データ部門VP）'],
    },
    {
      type: 'skill_trend',
      title: 'フィンテック×生成AIの需要急増',
      body: '金融×AI領域の専門人材の需要が急増しています。現職スキルにLLMの実装知識を加えることで、さらなる差別化が期待できます。',
      evidence_fields: ['現職スキルタグ', '市場トレンド（参考）'],
    },
  ],
  disclaimer: 'AIの情報はあくまで参考です。意思決定はご自身で行ってください。',
  is_mock: true,
}

const U002_HOLDER_ID = 'U002'

export async function generateReskillSuggestions(
  holderId: string
): Promise<ReskillAiResponse> {
  if (holderId === U002_HOLDER_ID) {
    return U002_RESKILL_AI_MOCK
  }

  return {
    suggestions: [
      {
        type: 'skill_trend',
        title: 'キャリア形成の参考情報',
        body: 'ウォレットに公開情報が増えるほど、より具体的なリスキル提案が表示されます。',
        evidence_fields: ['公開プロフィール'],
      },
    ],
    disclaimer: U002_RESKILL_AI_MOCK.disclaimer,
    is_mock: true,
  }
}
