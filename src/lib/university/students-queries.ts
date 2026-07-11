import { createServiceClient } from '@/lib/supabase/service'
import { UNIVERSITY_ORG_ID } from '@/lib/university/types'

export type UniversityStudentRow = {
  holder_id: string
  name: string
  avatar_color: string | null
  avatar_initial: string | null
  program_label: string
  lab_label: string
  wallet_opened: boolean
  vc_count: number
  endorsement_count: number
  link_level: 1 | 2 | 3
  link_level_label: string
  student_id: string | null
}

export type UniversityStudentsData = {
  students: UniversityStudentRow[]
  total: number
  wallet_open_rate: number
  wallet_opened_count: number
}

/** Matches ygg-university-v3.html — institution-wide stats */
const INSTITUTION_TOTAL = 1247
const INSTITUTION_WALLET_OPENED = 834
const INSTITUTION_OPEN_RATE = 67

export const DEMO_STUDENTS: UniversityStudentRow[] = [
  {
    holder_id: 'U001',
    name: '田中 葵',
    avatar_color: '#2a7a9b',
    avatar_initial: '田',
    program_label: '情報理工学系研究科 博士後期課程 D1',
    lab_label: '田中研究室',
    wallet_opened: true,
    vc_count: 11,
    endorsement_count: 3,
    link_level: 2,
    link_level_label: 'Lv.2 学認連携',
    student_id: 'A2023001',
  },
  {
    holder_id: 'U010',
    name: '山田 太一',
    avatar_color: '#534AB7',
    avatar_initial: '山',
    program_label: '情報理工学系研究科 修士課程 M2',
    lab_label: '田中研究室',
    wallet_opened: true,
    vc_count: 6,
    endorsement_count: 0,
    link_level: 2,
    link_level_label: 'Lv.2 学認連携',
    student_id: 'A2024023',
  },
  {
    holder_id: 'U011',
    name: '鈴木 彩音',
    avatar_color: '#c0392b',
    avatar_initial: '鈴',
    program_label: '工学部 電子情報工学科 B4',
    lab_label: '佐々木研究室',
    wallet_opened: true,
    vc_count: 4,
    endorsement_count: 0,
    link_level: 3,
    link_level_label: 'Lv.3 マイナンバー連携済み',
    student_id: 'A2023045',
  },
  {
    holder_id: 'U012',
    name: '中川 誠',
    avatar_color: '#085041',
    avatar_initial: '中',
    program_label: '情報理工学系研究科 修士課程 M1',
    lab_label: '鈴木研究室',
    wallet_opened: false,
    vc_count: 0,
    endorsement_count: 0,
    link_level: 1,
    link_level_label: '未開設',
    student_id: 'A2025012',
  },
  {
    holder_id: 'U013',
    name: '林 美奈',
    avatar_color: '#BA7517',
    avatar_initial: '林',
    program_label: '工学部 電子情報工学科 B3',
    lab_label: '——',
    wallet_opened: true,
    vc_count: 2,
    endorsement_count: 0,
    link_level: 1,
    link_level_label: 'Lv.1 メールのみ',
    student_id: 'A2024018',
  },
  {
    holder_id: 'U015',
    name: '佐藤 健太',
    avatar_color: '#1d4e87',
    avatar_initial: '佐',
    program_label: '情報理工学系研究科 修士課程 M2',
    lab_label: '伊藤研究室',
    wallet_opened: false,
    vc_count: 0,
    endorsement_count: 0,
    link_level: 1,
    link_level_label: '未開設',
    student_id: 'A2024088',
  },
  {
    holder_id: 'U016',
    name: '渡辺 さくら',
    avatar_color: '#534AB7',
    avatar_initial: '渡',
    program_label: '工学部 機械工学科 B4',
    lab_label: '——',
    wallet_opened: false,
    vc_count: 0,
    endorsement_count: 0,
    link_level: 1,
    link_level_label: '未開設',
    student_id: 'A2023067',
  },
]

function linkLevelFromMynumber(hasMynumber: boolean, walletOpened: boolean): {
  level: 1 | 2 | 3
  label: string
} {
  if (hasMynumber) return { level: 3, label: 'Lv.3 マイナンバー連携済み' }
  if (walletOpened) return { level: 2, label: 'Lv.2 学認連携' }
  return { level: 1, label: 'Lv.1 メールのみ' }
}

export async function getUniversityStudents(
  orgId: string = UNIVERSITY_ORG_ID,
  filters?: { q?: string; grade?: string; wallet?: string }
): Promise<UniversityStudentsData> {
  const db = createServiceClient()
  const holderIds = DEMO_STUDENTS.map((s) => s.holder_id)

  const [{ data: mynumbers }] = await Promise.all([
    db
      .from('mynumber_verifications')
      .select('holder_id')
      .in('holder_id', holderIds)
      .eq('status', 'approved'),
  ])

  const mynumberSet = new Set((mynumbers ?? []).map((m) => m.holder_id))

  let students: UniversityStudentRow[] = await Promise.all(
    DEMO_STUDENTS.map(async (demo) => {
      // Demo roster is source of truth for 開設済み / 未開設 (matches ygg-university-v3.html)
      const walletOpened = demo.wallet_opened

      const { count: vcCount } = await db
        .from('verifiable_credentials')
        .select('*', { count: 'exact', head: true })
        .eq('holder_id', demo.holder_id)
        .eq('status', 'valid')

      const { data: scores } = await db
        .from('candidate_scores')
        .select('endorsement_count')
        .eq('holder_id', demo.holder_id)
        .maybeSingle()

      const link = linkLevelFromMynumber(mynumberSet.has(demo.holder_id), walletOpened)

      return {
        ...demo,
        wallet_opened: walletOpened,
        vc_count: walletOpened ? (vcCount ?? demo.vc_count) : 0,
        endorsement_count: scores?.endorsement_count ?? demo.endorsement_count,
        link_level: walletOpened ? link.level : 1,
        link_level_label: walletOpened ? link.label : '未開設',
      }
    })
  )

  if (filters?.q) {
    const q = filters.q.toLowerCase()
    students = students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.student_id?.toLowerCase().includes(q) ?? false)
    )
  }

  if (filters?.wallet === 'opened') {
    students = students.filter((s) => s.wallet_opened)
  } else if (filters?.wallet === 'not_opened') {
    students = students.filter((s) => !s.wallet_opened)
  }

  if (filters?.grade && filters.grade !== 'all') {
    students = students.filter((s) => s.program_label.includes(filters.grade!))
  }

  return {
    students,
    total: INSTITUTION_TOTAL,
    wallet_open_rate: INSTITUTION_OPEN_RATE,
    wallet_opened_count: INSTITUTION_WALLET_OPENED,
  }
}

export async function sendWalletInvite(
  holderId: string,
  orgId: string = UNIVERSITY_ORG_ID
) {
  const db = createServiceClient()
  const demo = DEMO_STUDENTS.find((s) => s.holder_id === holderId)
  const { data: holder } = await db
    .from('wallet_holders')
    .select('name')
    .eq('id', holderId)
    .maybeSingle()

  const name = holder?.name ?? demo?.name ?? holderId

  if (holder) {
    await db.from('notifications').insert({
      holder_id: holderId,
      type: 'wallet_invite',
      title: 'ウォレット開設のご案内',
      body: 'A大学より Ygg Wallet 開設案内が届いています。',
      action_url: '/',
      is_read: false,
    })
  }

  await db.from('audit_logs').insert({
    action: 'wallet_invite_sent',
    actor_type: 'university_staff',
    target_holder_id: holderId,
    org_id: orgId,
    metadata: { holder_name: name },
  })

  return { sent: true, holder_name: name }
}
