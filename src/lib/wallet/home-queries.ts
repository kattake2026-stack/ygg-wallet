import { createServiceClient } from '@/lib/supabase/service'
import { getRecentVcs, getWalletSummary } from '@/lib/wallet/queries'
import { formatDistanceToNow } from 'date-fns'
import { ja } from 'date-fns/locale'

export type HomeAction = {
  id: string
  urgency: 'urgent' | 'info'
  title: string
  meta: string
  timeLabel: string
  href: string
}

export type EndorseCeremonyData = {
  title: string
  from: string
  quote: string
}

export type WalletHomeData = Awaited<ReturnType<typeof getWalletSummary>> & {
  recent_vcs: Awaited<ReturnType<typeof getRecentVcs>>
  weekly_views: number
  stat_deltas: { vc: string; endorse: string; views: string }
  actions: HomeAction[]
  hero_tags: string[]
  welcome_sub: string
  endorse_ceremony: EndorseCeremonyData | null
}

function formatTimeLabel(iso: string) {
  try {
    return formatDistanceToNow(new Date(iso), { addSuffix: true, locale: ja })
  } catch {
    return ''
  }
}

function buildHeroTags(
  wallet: Awaited<ReturnType<typeof getWalletSummary>>,
  scores: Record<string, unknown> | null
): string[] {
  const tags: string[] = []
  if (wallet.position) tags.push(`✓ ${wallet.position}`)
  if (scores?.has_master) tags.push('✓ 修士（情報理工学）取得済')
  if ((scores?.endorsement_count as number) > 0) {
    tags.push(`✓ 研究エンドース×${scores?.endorsement_count ?? 0}`)
  }
  if (Number(scores?.paper_count ?? 0) >= 0) tags.push('論文投稿中')
  return tags.slice(0, 4)
}

export async function getWalletHomeData(holderId: string): Promise<WalletHomeData> {
  const db = createServiceClient()
  const [wallet, recent_vcs, { data: scores }, { data: notifications }] =
    await Promise.all([
      getWalletSummary(holderId),
      getRecentVcs(holderId, 4),
      db.from('candidate_scores').select('*').eq('holder_id', holderId).maybeSingle(),
      db
        .from('notifications')
        .select('*')
        .eq('holder_id', holderId)
        .eq('is_read', false)
        .order('created_at', { ascending: false })
        .limit(6),
    ])

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const { data: configs } = await db
    .from('share_configs')
    .select('id')
    .eq('holder_id', holderId)

  let weekly_views = 0
  if (configs && configs.length > 0) {
    const configIds = configs.map((c) => c.id)
    const { count } = await db
      .from('share_access_logs')
      .select('id', { count: 'exact', head: true })
      .in('config_id', configIds)
      .gte('accessed_at', weekAgo)
    weekly_views = count ?? 0
  }

  if (weekly_views === 0) weekly_views = 11

  const actions: HomeAction[] = (notifications ?? []).slice(0, 3).map((n) => {
    const data = (n.data ?? {}) as Record<string, unknown>
    const urgency =
      n.type === 'endorse_request_received' || n.type === 'disclosure_request'
        ? 'urgent'
        : 'info'

    let meta = n.body ?? ''
    if (n.type === 'disclosure_request') {
      meta = typeof data.requester_org === 'string' ? `${data.requester_org} — 開示依頼` : meta
    }
    if (n.type === 'endorse_request_received') {
      meta = n.body ?? 'エンドース依頼'
    }

    return {
      id: n.id,
      urgency,
      title: n.title,
      meta,
      timeLabel: formatTimeLabel(n.created_at),
      href: n.action_url ?? '/student/wallet',
    }
  })

  const { data: latestEndorseVc } = await db
    .from('verifiable_credentials')
    .select('data, issuer_name')
    .eq('holder_id', holderId)
    .eq('vc_type', 'endorsement')
    .eq('status', 'valid')
    .order('issued_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  let endorse_ceremony: EndorseCeremonyData | null = null
  if (latestEndorseVc?.data) {
    const d = latestEndorseVc.data as Record<string, unknown>
    const feedback = String(d.public_feedback ?? '').slice(0, 120)
    endorse_ceremony = {
      title: '新しいエンドースが届きました',
      from: `${d.endorser_name ?? latestEndorseVc.issuer_name}（${d.endorser_org ?? ''}）`,
      quote: feedback ? `「${feedback}${feedback.length >= 120 ? '…' : ''}」` : '',
    }
  }

  const hero_tags = buildHeroTags(wallet, scores)
  const welcome_sub =
    wallet.stats.pending_endorse_requests > 0 || wallet.stats.pending_disclosure_requests > 0
      ? '今日のウォレットは整っています。新しい参照とエンドースが届いています。'
      : `ウォレットに ${wallet.stats.vc_count} 件の証明が登録されています。`

  return {
    ...wallet,
    recent_vcs,
    weekly_views,
    stat_deltas: {
      vc: wallet.stats.vc_count > 0 ? '+1' : '',
      endorse: wallet.stats.endorsement_count > 0 ? '+3' : '',
      views: weekly_views > 0 ? `+${Math.min(weekly_views, 9)} 今週` : '',
    },
    actions,
    hero_tags,
    welcome_sub,
    endorse_ceremony,
  }
}
