import { createServiceClient } from '@/lib/supabase/service'
import { getAlumniHomeNetworks } from '@/lib/alumni/queries'
import { getWalletSummary } from '@/lib/wallet/queries'
import { isUniversityAcademicVc } from '@/lib/vc/utils'
import { formatDistanceToNow } from 'date-fns'
import { ja } from 'date-fns/locale'

export type AlumniHomeAction = {
  id: string
  urgency: 'urgent' | 'info'
  title: string
  meta: string
  timeLabel: string
  href: string
}

export type AlumniHomeData = Awaited<ReturnType<typeof getWalletSummary>> & {
  hero_label: string
  hero_affiliation: string
  hero_tags: string[]
  actions: AlumniHomeAction[]
  networks: Awaited<ReturnType<typeof getAlumniHomeNetworks>>
  stat_deltas: { vc: string; actions: string; views: string }
  weekly_views: number
}

function formatTimeLabel(iso: string) {
  try {
    return formatDistanceToNow(new Date(iso), { addSuffix: true, locale: ja })
  } catch {
    return ''
  }
}

function buildHeroLabel(
  holderId: string,
  holder: { metadata: Record<string, unknown> | null },
  scores: Record<string, unknown> | null,
  hasVerifiedUnivVc: boolean
) {
  if (holderId === 'U003' && !hasVerifiedUnivVc) {
    return 'A大学 OG — 2019年 修士（経営情報学）卒業'
  }

  const meta = holder.metadata ?? {}
  const year = meta.graduation_year as number | undefined
  const degree = meta.degree === 'master' ? '修士（情報理工学）' : '学士'
  if (year) return `A大学 OB — ${year}年 ${degree}卒業`
  if (scores?.has_master) return 'A大学 OB — 修士卒業'
  return 'A大学 OB'
}

function buildHeroTags(
  holderId: string,
  networks: Awaited<ReturnType<typeof getAlumniHomeNetworks>>,
  hasVerifiedUnivVc: boolean
) {
  const tags: string[] = []

  if (holderId === 'U003') {
    tags.push('プロダクトマネジメント', '新規事業企画')
  } else {
    tags.push('データエンジニアリング', 'フィンテック×AI')
  }

  if (networks.some((n) => n.status === 'active')) {
    tags.push('アルムナイ参加中')
  }

  if (hasVerifiedUnivVc && networks.some((n) => n.network.org_type === 'university')) {
    tags.push('後輩支援可')
  }

  return tags.slice(0, 4)
}

export async function getAlumniHomeData(holderId: string): Promise<AlumniHomeData> {
  const db = createServiceClient()
  const [wallet, networks, { data: holder }, { data: scores }, { data: notifications }, { data: academicVcs }] =
    await Promise.all([
      getWalletSummary(holderId),
      getAlumniHomeNetworks(holderId),
      db
        .from('wallet_holders')
        .select('metadata, name')
        .eq('id', holderId)
        .single(),
      db.from('candidate_scores').select('*').eq('holder_id', holderId).maybeSingle(),
      db
        .from('notifications')
        .select('*')
        .eq('holder_id', holderId)
        .eq('is_read', false)
        .order('created_at', { ascending: false })
        .limit(4),
      db
        .from('verifiable_credentials')
        .select('vc_type, status, verified, e_sealed, issuer_name, issuer_org_id')
        .eq('holder_id', holderId)
        .in('vc_type', ['degree', 'graduation', 'enrollment']),
    ])

  const hasVerifiedUnivVc = (academicVcs ?? []).some((vc) => isUniversityAcademicVc(vc))

  const hero_affiliation =
    holderId === 'U003'
      ? 'プロダクトマネージャー / 在籍時：株式会社GHI 新規事業部 プランナー（2019〜2024）'
      : wallet.current_affiliation
        ? `${wallet.current_affiliation.org_name} ${wallet.current_affiliation.position ?? ''} / ${wallet.department ?? ''}`.trim()
        : `${wallet.department ?? ''} ${wallet.position ?? ''}`.trim()

  const hero_tags = buildHeroTags(holderId, networks, hasVerifiedUnivVc)

  const actions: AlumniHomeAction[] = (notifications ?? []).slice(0, 3).map((n) => {
    const urgency =
      n.type === 'endorse_request_received' || n.type === 'network_contact'
        ? 'urgent'
        : 'info'
    return {
      id: n.id,
      urgency,
      title: n.title ?? n.body ?? '新着通知',
      meta: n.body ?? '',
      timeLabel: formatTimeLabel(n.created_at),
      href: n.action_url ?? '/alumni/wallet/alumni',
    }
  })

  if (actions.length === 0 && holderId === 'U003') {
    actions.push(
      {
        id: 'action-ghi',
        urgency: 'urgent',
        title: 'GHI社 HR担当から非公式面談の返答が届いています',
        meta: 'カムバック管理 — 2026年6月26日 受信',
        timeLabel: '本日',
        href: '/alumni/wallet/alumni?tab=info',
      },
      {
        id: 'action-network',
        urgency: 'info',
        title: '林 美奈さん（A大学 B3）からネットワーク接触依頼が届いています',
        meta: 'キャリアセンター経由 — 2026年6月25日',
        timeLabel: '昨日',
        href: '/alumni/wallet/alumni?tab=info',
      }
    )
  } else if (actions.length === 0) {
    actions.push(
      {
        id: 'action-network',
        urgency: 'urgent',
        title: '田中 葵さん（D1）からネットワーク接触依頼が届いています',
        meta: 'AIアシスト経由のレコメンド — 2026年6月24日',
        timeLabel: '2日前',
        href: '/alumni/wallet/alumni?tab=info',
      },
      {
        id: 'action-collab',
        urgency: 'info',
        title: '株式会社GHI（元職場）から協業打診が届いています',
        meta: '共同データ分析プロジェクトのご相談 — 2026年6月23日',
        timeLabel: '3日前',
        href: '/alumni/wallet/alumni?tab=info',
      }
    )
  }

  return {
    ...wallet,
    hero_label: buildHeroLabel(holderId, holder ?? { metadata: null }, scores, hasVerifiedUnivVc),
    hero_affiliation,
    hero_tags,
    actions,
    networks,
    weekly_views: holderId === 'U003' ? 0 : 18,
    stat_deltas:
      holderId === 'U003'
        ? { vc: '±0', actions: '要対応', views: '打診中' }
        : {
            vc: '+1',
            actions: '要対応',
            views: '+6 今週',
          },
  }
}
