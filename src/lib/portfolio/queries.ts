import { createServiceClient } from '@/lib/supabase/service'
import { formatIssuedAt, getVcTitle } from '@/lib/vc/utils'

type SkillTagRow = {
  tag_id: string
  skill_tags: { id: string; label: string; category: string } | null
}

type FreeTagRow = {
  label: string
  input_by: string
}

type VcRow = Record<string, unknown> & {
  id: string
  vc_type: string
  issuer_name: string
  issuer_dept: string | null
  issued_at: string | null
  status: string
  verified: boolean
  self_claimed: boolean
  data: Record<string, unknown> | null
  vc_skill_tags?: SkillTagRow[]
  vc_free_tags?: FreeTagRow[]
}

export type CreditProgress = {
  label: string
  earned: number
  needed: number
  note?: string
}

export type PortfolioTermCourse = {
  course_name: string
  credits: number
  grade: string
  category: string
  instructor: string | null
  has_vc: boolean
}

export type PortfolioTerm = {
  id: string
  label: string
  academic_year: number
  year_in_program: string
  gpa: number | null
  gpa_label: string | null
  credits_earned: number
  course_count: number
  courses: PortfolioTermCourse[]
}

export type PortfolioStudyRecord = {
  id: string
  program: string
  program_key: string
  org_name: string
  department: string | null
  faculty: string | null
  cumulative_gpa: number | null
  is_current: boolean
  completed_at: string | null
  completed_year: number | null
  degree_badge_title: string | null
  degree_badge_subtitle: string | null
  credit_progress: CreditProgress[]
  terms: PortfolioTerm[]
  courses: PortfolioTermCourse[]
}

export type PortfolioItem = {
  id: string
  kind: 'research' | 'activity' | 'degree_thesis'
  title: string
  meta: string
  tags: string[]
  has_vc: boolean
  status_badge: string | null
  icon: 'file' | 'building' | 'globe'
}

export type ActivityFact = {
  icon: 'users' | 'chart' | 'mic' | 'code' | 'trend' | 'file' | 'map'
  bg: string
  color: string
  text: string
}

export type PublicFeedbackBlock = {
  label: string
  text: string
}

export type PortfolioEndorsement = {
  id: string
  title: string
  meta: string
  activity_period: string
  activity_type: 'internship' | 'pbl' | 'research' | 'other'
  icon_type: 'building' | 'globe' | 'star'
  public_feedback: string
  public_feedbacks: PublicFeedbackBlock[]
  private_message: string | null
  private_hint: string | null
  activity_facts: ActivityFact[]
  skill_tags: { id: string; label: string; category: string }[]
  free_tags: { label: string; input_by: string }[]
  has_vc: boolean
  vc_status: 'valid' | 'pending'
  has_microcredential: boolean
  has_unread_private: boolean
}

export type PortfolioData = {
  affiliation: {
    org_name: string
    department: string | null
    position: string | null
  } | null
  study_records: PortfolioStudyRecord[]
  phd_score: {
    research_independence: number
    academic_contribution: number
    social_implementation: number
    international: number
    note: string
  } | null
  phd_score_rationale: string | null
  phd_basis: { text: string; icon: 'file' | 'building' | 'globe' }[]
  research: PortfolioItem[]
  activities: PortfolioItem[]
  endorsements: PortfolioEndorsement[]
  eval_items: PortfolioEndorsement[]
  eval_unread_count: number
}

const PROGRAM_LABEL: Record<string, string> = {
  bachelor: '学士課程',
  master: '修士課程',
  doctor: '博士課程',
}

function buildPhdScore(scores: Record<string, unknown> | null) {
  if (!scores) return null

  const internship = Number(scores.internship_count ?? 0)
  const pbl = Number(scores.pbl_count ?? 0)
  const endorsements = Number(scores.endorsement_count ?? 0)
  const papers = Number(scores.paper_count ?? 0)
  const international = Boolean(scores.has_international)

  return {
    research_independence: Math.min(95, 45 + papers * 8 + endorsements * 3),
    academic_contribution: Math.min(90, 40 + papers * 10),
    social_implementation: Math.min(95, 50 + internship * 14 + pbl * 12),
    international: international ? 65 : Math.min(60, 30 + papers * 5),
    note:
      `学会発表${papers}件・論文投稿中（査読中）・インターン${internship}社・PBL${pbl}件の実績から自動算出。D1時点の値として参照してください。`,
  }
}

function buildPhdScoreRationale(scores: Record<string, unknown> | null): string | null {
  if (!scores) return null
  const papers = Number(scores.paper_count ?? 0)
  const internship = Number(scores.internship_count ?? 0)
  const pbl = Number(scores.pbl_count ?? 0)
  const endorsements = Number(scores.endorsement_count ?? 0)
  return (
    `根拠ログ: 学会発表${papers}件 / 論文投稿中（査読中） / ` +
    `インターン${internship}社 / PBL${pbl}件 / エンドース${endorsements}件 / ` +
    `GPA修士${scores.gpa_master ?? '—'} / スキルタグ合計${
      Number(scores.sk_tag_count ?? 0) +
      Number(scores.ph_tag_count ?? 0) +
      Number(scores.sp_tag_count ?? 0)
    }件`
  )
}

function mapTags(vc: VcRow): string[] {
  const skill =
    vc.vc_skill_tags
      ?.map((row) => row.skill_tags?.label)
      .filter((label): label is string => Boolean(label)) ?? []
  const free = vc.vc_free_tags?.map((row) => row.label) ?? []
  return [...skill, ...free]
}

function mapResearchItems(vcs: VcRow[]): PortfolioItem[] {
  const items: PortfolioItem[] = []

  for (const vc of vcs) {
    const data = (vc.data ?? {}) as Record<string, unknown>

    if (vc.vc_type === 'degree' && typeof data.thesis_title === 'string') {
      items.push({
        id: vc.id,
        kind: 'degree_thesis',
        title: data.thesis_title,
        meta: `${data.university_name ?? vc.issuer_name} — ${data.graduated_at ? String(data.graduated_at).slice(0, 7).replace('-', '年') + '月' : formatIssuedAt(vc.issued_at)}`,
        tags: ['修士論文', 'NLP'],
        has_vc: true,
        status_badge: null,
        icon: 'file',
      })
      continue
    }

    if (vc.self_claimed) {
      items.push({
        id: vc.id,
        kind: 'research',
        title: getVcTitle(vc.vc_type, data),
        meta: typeof data.venue === 'string' ? data.venue : vc.issuer_name,
        tags: mapTags(vc),
        has_vc: vc.verified,
        status_badge: vc.status === 'pending' ? '査読中' : null,
        icon: 'file',
      })
      continue
    }

    if (vc.vc_type === 'badge' && data.badge_type !== 'pbl') {
      items.push({
        id: vc.id,
        kind: 'research',
        title: String(data.badge_name ?? data.project_name ?? getVcTitle(vc.vc_type, data)),
        meta: String(data.issuer_name ?? vc.issuer_name),
        tags: mapTags(vc),
        has_vc: true,
        status_badge: null,
        icon: 'file',
      })
    }
  }

  return items
}

function mapActivityItems(vcs: VcRow[]): PortfolioItem[] {
  const items: PortfolioItem[] = []

  for (const vc of vcs) {
    const data = (vc.data ?? {}) as Record<string, unknown>

    if (vc.vc_type === 'internship') {
      const company = String(data.company_name ?? vc.issuer_name)
      const role = String(data.role ?? 'インターンシップ')
      const months =
        typeof data.duration_months === 'number' ? `（${data.duration_months}ヶ月）` : ''
      const period =
        data.start_date && data.end_date
          ? `${String(data.start_date).slice(0, 7).replace('-', '年')}月〜${String(data.end_date).slice(0, 7).replace('-', '年')}月${months}`
          : months || formatIssuedAt(vc.issued_at)

      items.push({
        id: vc.id,
        kind: 'activity',
        title: `${company} — ${role}`,
        meta: period,
        tags: mapTags(vc),
        has_vc: true,
        status_badge: null,
        icon: 'building',
      })
      continue
    }

    if (vc.vc_type === 'badge' && data.badge_type === 'pbl') {
      items.push({
        id: vc.id,
        kind: 'activity',
        title: String(data.project_name ?? data.badge_name ?? 'PBLプロジェクト'),
        meta: `${data.issuer_name ?? vc.issuer_name}${typeof data.duration_months === 'number' ? ` — ${data.duration_months}ヶ月` : ''}`,
        tags: mapTags(vc),
        has_vc: true,
        status_badge: null,
        icon: 'globe',
      })
    }
  }

  return items
}

const TERM_LABEL: Record<string, string> = {
  spring: '前期',
  fall: '後期',
}

function formatTermLabel(year: number, term: string, yearInProgram: string) {
  const termJa = TERM_LABEL[term] ?? term
  return `${year}年度 ${termJa}（${yearInProgram}）`
}

function completedYear(iso: string | null): number | null {
  if (!iso) return null
  return new Date(iso).getFullYear()
}

function creditNote(earned: number, needed: number, suffix = '充足済み') {
  if (earned < needed) return undefined
  if (earned > needed) return `✓ ${suffix}（+${earned - needed}超過）`
  return `✓ ${suffix}`
}

const ENDORSE_ENRICHMENT: Record<
  string,
  Omit<
    Partial<PortfolioEndorsement>,
    'id' | 'title' | 'meta' | 'activity_period' | 'skill_tags' | 'free_tags'
  >
> = {
  'VC-006': {
    activity_type: 'internship',
    icon_type: 'building',
    activity_facts: [
      {
        icon: 'users',
        bg: '#E6F1FB',
        color: '#185FA5',
        text: '打合せ参加 延べ28回（週2〜3回のスプリントMTG、月次レビュー含む）',
      },
      {
        icon: 'chart',
        bg: '#FAEEDA',
        color: '#BA7517',
        text: '資料作成 計4本（中間報告34スライド、最終成果発表42スライド、技術仕様書2本）',
      },
      {
        icon: 'mic',
        bg: '#e8f4ec',
        color: '#2a9d6f',
        text: 'プレゼンテーション 3回（中間・最終・全社共有会）',
      },
      {
        icon: 'code',
        bg: '#EEEDFE',
        color: '#534AB7',
        text: 'RAGパイプライン構築による社内ドキュメント検索システムのプロトタイプ作成（Python / LangChain）',
      },
      {
        icon: 'trend',
        bg: '#EEEDFE',
        color: '#534AB7',
        text: 'チャンキング戦略5パターンの比較評価レポート作成（Recall@5: 最大+18%改善を記録）',
      },
    ],
    private_message:
      '田中さんのロジカルな議論整理力は本当に素晴らしかったです。議論の流れを読む能力は非常に高いものを持っています。その力をもっと自信を持って発揮してください。当社にインターンを受けてくれてありがとう。',
    private_hint:
      '一言アドバイス：会議での発言量をあと少しだけ増やしてみると、あなたの存在感がさらに際立ちます。「整理してから話す」の前に「まず一言出す」を試してみてください。',
    has_unread_private: true,
    vc_status: 'valid',
  },
  'VC-007': {
    activity_type: 'pbl',
    icon_type: 'globe',
    activity_facts: [
      {
        icon: 'users',
        bg: '#E6F1FB',
        color: '#185FA5',
        text: 'プロジェクトMTG 延べ22回（教員・NPOスタッフ・学生チーム5名合同）',
      },
      {
        icon: 'map',
        bg: '#e8f4ec',
        color: '#2a9d6f',
        text: '地域ステークホルダーヒアリング 6件（自治体・町内会・消防署担当者）',
      },
      {
        icon: 'mic',
        bg: '#FAEEDA',
        color: '#BA7517',
        text: '中間・最終成果発表 各1回（行政・NPO・学内審査員 計14名への公開発表）',
      },
      {
        icon: 'code',
        bg: '#EEEDFE',
        color: '#534AB7',
        text: '避難行動支援チャットボットのプロトタイプ開発（LLM + 地域情報DB連携）',
      },
    ],
    public_feedbacks: [
      {
        label: '鈴木 正樹 准教授 より',
        text: '技術的な実装力と、地域の方々との対話を通じた課題の再定義を両立できた数少ないメンバーの一人でした。学術的な厳密さと社会実装の現実感を行き来できる人材は、PBLでは特に貴重です。',
      },
      {
        label: '佐藤 由美（NPO防災ネット 代表）より',
        text: '地域の高齢者や行政担当者へのヒアリングを丁寧に行い、技術の言葉を現場の言葉に変換しながら対話していた姿が印象に残っています。プロトタイプが実際の避難訓練で使えそうだという声が地域から上がったことは、チームとしての誇りです。',
      },
    ],
    private_message:
      '田中さん、4ヶ月間本当にありがとうございました。技術だけでなく、人と向き合う誠実さがこのプロジェクトを前に進めた大きな力でした。どんな道を選んでも応援しています。',
    private_hint:
      '一言アドバイス：「自分がどう感じたか」を記録として残すと、キャリアを考えるときの羅針盤になります。プロジェクト後の振り返りメモを書く習慣をつけてみてください。',
    has_unread_private: true,
    has_microcredential: true,
    vc_status: 'valid',
  },
}

function mapEndorsements(vcs: VcRow[]): PortfolioEndorsement[] {
  return vcs
    .filter((vc) => vc.vc_type === 'endorsement')
    .map((vc) => {
      const data = (vc.data ?? {}) as Record<string, unknown>
      const endorserName = String(data.endorser_name ?? vc.issuer_name)
      const endorserOrg = String(data.endorser_org ?? vc.issuer_dept ?? '')
      const activityName = String(data.activity_name ?? getVcTitle(vc.vc_type, data))
      const activityPeriod = String(data.activity_period ?? formatIssuedAt(vc.issued_at))
      const publicFeedback = String(data.public_feedback ?? '')
      const enrich = ENDORSE_ENRICHMENT[vc.id] ?? {}

      const activityNameLower = activityName.toLowerCase()
      let activityType: PortfolioEndorsement['activity_type'] = 'other'
      if (activityName.includes('インターン') || activityNameLower.includes('intern')) {
        activityType = 'internship'
      } else if (activityName.includes('PBL') || activityName.includes('防災')) {
        activityType = 'pbl'
      } else if (
        activityName.includes('研究') ||
        activityName.includes('博士') ||
        activityName.includes('修士')
      ) {
        activityType = 'research'
      }

      const privateMsg =
        typeof data.private_message === 'string' && data.private_message.trim()
          ? data.private_message
          : enrich.private_message ?? null

      return {
        id: vc.id,
        title: activityName,
        meta: `${endorserName}${endorserOrg ? `（${endorserOrg}）` : ''}`,
        activity_period: activityPeriod,
        activity_type: enrich.activity_type ?? activityType,
        icon_type: enrich.icon_type ?? (activityType === 'pbl' ? 'globe' : 'building'),
        public_feedback: publicFeedback,
        public_feedbacks:
          enrich.public_feedbacks ??
          (publicFeedback
            ? [{ label: '公開フィードバック', text: publicFeedback }]
            : []),
        private_message: privateMsg,
        private_hint: enrich.private_hint ?? null,
        activity_facts: enrich.activity_facts ?? [],
        skill_tags:
          vc.vc_skill_tags
            ?.map((row) => row.skill_tags)
            .filter(
              (tag): tag is { id: string; label: string; category: string } => Boolean(tag)
            ) ?? [],
        free_tags: vc.vc_free_tags ?? [],
        has_vc: true,
        vc_status: enrich.vc_status ?? 'valid',
        has_microcredential: enrich.has_microcredential ?? false,
        has_unread_private: enrich.has_unread_private ?? Boolean(privateMsg),
      }
    })
}

export async function getPortfolioData(holderId: string): Promise<PortfolioData> {
  const supabase = createServiceClient()

  const [
    { data: affiliation },
    { data: enrollments },
    { data: scores },
    { data: vcs, error: vcError },
  ] = await Promise.all([
    supabase
      .from('affiliations')
      .select('org_name, department, position')
      .eq('holder_id', holderId)
      .eq('is_current', true)
      .maybeSingle(),
    supabase
      .from('academic_enrollments')
      .select(
        'id, program, org_name, faculty, department, cumulative_gpa, is_current, completed_at, required_credits_needed, required_credits_earned, elective_req_credits_needed, elective_req_credits_earned, elective_credits_needed, elective_credits_earned, total_credits_needed, total_credits_earned'
      )
      .eq('holder_id', holderId)
      .order('enrolled_at', { ascending: false }),
    supabase.from('candidate_scores').select('*').eq('holder_id', holderId).maybeSingle(),
    supabase
      .from('verifiable_credentials')
      .select(
        `
        *,
        vc_skill_tags (
          tag_id,
          skill_tags ( id, label, category )
        ),
        vc_free_tags ( label, input_by )
      `
      )
      .eq('holder_id', holderId)
      .eq('status', 'valid')
      .order('issued_at', { ascending: false }),
  ])

  if (vcError) {
    throw new Error('ポートフォリオデータの取得に失敗しました')
  }

  const study_records: PortfolioStudyRecord[] = []
  for (const en of enrollments ?? []) {
    const { data: terms } = await supabase
      .from('academic_terms')
      .select('*')
      .eq('enrollment_id', en.id)
      .order('sort_order', { ascending: true })

    const portfolioTerms: PortfolioTerm[] = []
    const allCourses: PortfolioTermCourse[] = []

    for (const term of terms ?? []) {
      const { data: termCourses } = await supabase
        .from('courses')
        .select('course_name, credits, grade, category, instructor, vc_id')
        .eq('term_id', term.id)
        .order('course_name', { ascending: true })

      const mappedCourses: PortfolioTermCourse[] = (termCourses ?? []).map((c) => ({
        course_name: c.course_name,
        credits: c.credits,
        grade: c.grade,
        category: c.category,
        instructor: c.instructor,
        has_vc: Boolean(c.vc_id),
      }))

      allCourses.push(...mappedCourses)

      const gpaLabel =
        en.program === 'doctor' && term.gpa == null ? '研究指導中心' : null

      portfolioTerms.push({
        id: term.id,
        label: formatTermLabel(term.academic_year, term.term, term.year_in_program),
        academic_year: term.academic_year,
        year_in_program: term.year_in_program,
        gpa: term.gpa,
        gpa_label: gpaLabel,
        credits_earned: term.credits_earned ?? 0,
        course_count: term.course_count ?? mappedCourses.length,
        courses: mappedCourses,
      })
    }

    const progress: CreditProgress[] = []
    let degreeBadgeTitle: string | null = null
    let degreeBadgeSubtitle: string | null = null

    if (en.program === 'doctor') {
      degreeBadgeTitle = '博士後期課程 D1 在籍中'
      degreeBadgeSubtitle =
        '研究指導認定：第1年次履行中（田中 誠 教授）/ 学位論文：執筆開始'
      progress.push({
        label: '博士課程 単位',
        earned: en.total_credits_earned ?? 0,
        needed: en.total_credits_needed ?? 4,
        note:
          (en.total_credits_earned ?? 0) >= (en.total_credits_needed ?? 4)
            ? '✓ 充足済み'
            : '履修中',
      })
      progress.push({
        label: '研究指導認定',
        earned: 1,
        needed: 3,
        note: '第1年次 履行中',
      })
      progress.push({
        label: '学位論文審査',
        earned: 0,
        needed: 1,
        note: 'D1 — 着手段階',
      })
    } else if (en.program === 'bachelor') {
      degreeBadgeTitle = '学士（工学）卒業要件 — 取得済み'
      degreeBadgeSubtitle = `教養科目 ${en.required_credits_earned ?? 0}単位 ✓ / 語学科目 ${en.elective_req_credits_earned ?? 0}単位 ✓ / 専門科目 ${en.elective_credits_earned ?? 0}単位 ✓ / 合計 ${en.total_credits_earned ?? 0}単位`
      if ((en.required_credits_needed ?? 0) > 0) {
        progress.push({
          label: '教養科目',
          earned: en.required_credits_earned ?? 0,
          needed: en.required_credits_needed ?? 0,
          note: creditNote(
            en.required_credits_earned ?? 0,
            en.required_credits_needed ?? 0
          ),
        })
      }
      if ((en.elective_req_credits_needed ?? 0) > 0) {
        progress.push({
          label: '語学科目',
          earned: en.elective_req_credits_earned ?? 0,
          needed: en.elective_req_credits_needed ?? 0,
          note: creditNote(
            en.elective_req_credits_earned ?? 0,
            en.elective_req_credits_needed ?? 0
          ),
        })
      }
      if ((en.elective_credits_needed ?? 0) > 0) {
        progress.push({
          label: '専門科目',
          earned: en.elective_credits_earned ?? 0,
          needed: en.elective_credits_needed ?? 0,
          note: creditNote(
            en.elective_credits_earned ?? 0,
            en.elective_credits_needed ?? 0
          ),
        })
      }
    } else {
      degreeBadgeTitle = '修士（情報理工学）修了要件単位 — 取得済み'
      degreeBadgeSubtitle = `必要単位 ${en.total_credits_needed ?? 30}単位 / 取得済み ${en.total_credits_earned ?? 0}単位 ✓　研究指導認定：認定済み（田中 誠 教授）`
      if ((en.required_credits_needed ?? 0) > 0) {
        progress.push({
          label: '必修科目',
          earned: en.required_credits_earned ?? 0,
          needed: en.required_credits_needed ?? 0,
          note: creditNote(
            en.required_credits_earned ?? 0,
            en.required_credits_needed ?? 0
          ),
        })
      }
      if ((en.elective_req_credits_needed ?? 0) > 0) {
        progress.push({
          label: '選択必修科目',
          earned: en.elective_req_credits_earned ?? 0,
          needed: en.elective_req_credits_needed ?? 0,
          note: creditNote(
            en.elective_req_credits_earned ?? 0,
            en.elective_req_credits_needed ?? 0
          ),
        })
      }
      if ((en.elective_credits_needed ?? 0) > 0) {
        progress.push({
          label: '自由選択科目',
          earned: en.elective_credits_earned ?? 0,
          needed: en.elective_credits_needed ?? 0,
          note: creditNote(
            en.elective_credits_earned ?? 0,
            en.elective_credits_needed ?? 0
          ),
        })
      }
    }

    study_records.push({
      id: en.id,
      program: PROGRAM_LABEL[en.program] ?? en.program,
      program_key: en.program,
      org_name: en.org_name,
      department: en.department,
      faculty: en.faculty,
      cumulative_gpa: en.cumulative_gpa,
      is_current: Boolean(en.is_current),
      completed_at: en.completed_at,
      completed_year: completedYear(en.completed_at),
      degree_badge_title: degreeBadgeTitle,
      degree_badge_subtitle: degreeBadgeSubtitle,
      credit_progress: progress,
      terms: portfolioTerms,
      courses: allCourses,
    })
  }

  const vcRows = (vcs ?? []) as VcRow[]
  const activities = mapActivityItems(vcRows)
  const research = mapResearchItems(vcRows)

  const phd_basis: { text: string; icon: 'file' | 'building' | 'globe' }[] = []
  phd_basis.push({ icon: 'file', text: '論文投稿中（NLP journal）— 学術貢献・研究独立性' })
  if (Number(scores?.paper_count ?? 0) > 0) {
    phd_basis.push({
      icon: 'file',
      text: `学会発表 ${scores?.paper_count}件 — 学術貢献`,
    })
  }
  for (const item of activities) {
    phd_basis.push({
      icon: item.icon,
      text: `${item.title} — 社会実装力`,
    })
  }
  phd_basis.push({
    icon: 'globe',
    text: scores?.has_international
      ? '国際学会発表あり — 国際性'
      : '国際学会発表なし → 国際性は今後の伸びしろ',
  })

  const endorsements = mapEndorsements(vcRows)
  const eval_items = endorsements.filter((e) => e.activity_type !== 'research')

  eval_items.push({
    id: 'eval-def-pending',
    title: 'データ分析インターンシップ — 株式会社DEF',
    meta: '山田 裕子（データサイエンス部 マネージャー）',
    activity_period: '2023年8月〜9月（2ヶ月）',
    activity_type: 'internship',
    icon_type: 'building',
    public_feedback:
      'データの読み方が丁寧で、数字の背景にある事業文脈まで意識した分析ができていたのが印象的でした。短期間ながら、データの前処理からモデル評価・プレゼンまで一気通貫で取り組む姿勢と、わからないことをすぐ確認する素直さの両立が、業務のスピードと質に直結していたと思います。',
    public_feedbacks: [
      {
        label: '公開フィードバック',
        text: 'データの読み方が丁寧で、数字の背景にある事業文脈まで意識した分析ができていたのが印象的でした。短期間ながら、データの前処理からモデル評価・プレゼンまで一気通貫で取り組む姿勢と、わからないことをすぐ確認する素直さの両立が、業務のスピードと質に直結していたと思います。',
      },
    ],
    private_message:
      '田中さんはデータの「意味」を問い続ける姿勢を持っている数少ない方の一人です。研究と実務の両方を経験できているこの時期は本当に貴重です。またご縁があれば一緒に仕事をしたいです。',
    private_hint:
      '一言アドバイス：分析結果を「事業への示唆」まで言い切る練習をしてみてください。「データではこう見える」から「だから次にこうするとよい」まで踏み込むと、さらに頼られる存在になります。',
    activity_facts: [
      {
        icon: 'users',
        bg: '#E6F1FB',
        color: '#185FA5',
        text: '打合せ参加 延べ18回（週次定例・クライアントヒアリング同席2回含む）',
      },
      {
        icon: 'file',
        bg: '#FAEEDA',
        color: '#BA7517',
        text: '分析レポート作成 3本（EDA報告書・モデル評価レポート・最終提案資料28スライド）',
      },
      {
        icon: 'code',
        bg: '#EEEDFE',
        color: '#534AB7',
        text: 'Pythonによる顧客購買データ分析パイプライン構築（pandas / scikit-learn / matplotlib）',
      },
    ],
    skill_tags: [],
    free_tags: [],
    has_vc: false,
    vc_status: 'pending',
    has_microcredential: false,
    has_unread_private: true,
  })

  eval_items.sort((a, b) => {
    const order = (item: PortfolioEndorsement) => {
      if (item.id === 'VC-006' || item.title.includes('ABC')) return 0
      if (item.id === 'eval-def-pending' || item.title.includes('DEF')) return 1
      if (item.activity_type === 'pbl') return 2
      return 3
    }
    return order(a) - order(b)
  })

  const eval_unread_count = eval_items.filter((e) => e.has_unread_private).length

  return {
    affiliation: affiliation
      ? {
          org_name: affiliation.org_name,
          department: affiliation.department,
          position: affiliation.position,
        }
      : null,
    study_records,
    phd_score: buildPhdScore(scores),
    phd_score_rationale: buildPhdScoreRationale(scores),
    phd_basis,
    research,
    activities,
    endorsements,
    eval_items,
    eval_unread_count,
  }
}
