import { createServiceClient } from '@/lib/supabase/service'
import { UNIVERSITY_ORG_ID } from '@/lib/university/types'

export type MynumberStatus = {
  linked: boolean
  level: number | null
  submitted_name: string | null
  submitted_former_name: string | null
  submitted_birth_date: string | null
  verified_at: string | null
}

export async function getMynumberStatus(holderId: string): Promise<MynumberStatus> {
  const db = createServiceClient()
  const { data } = await db
    .from('mynumber_verifications')
    .select(
      'submitted_name, submitted_former_name, submitted_birth_date, status, approved_at'
    )
    .eq('holder_id', holderId)
    .eq('status', 'approved')
    .order('approved_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!data) {
    return {
      linked: false,
      level: null,
      submitted_name: null,
      submitted_former_name: null,
      submitted_birth_date: null,
      verified_at: null,
    }
  }

  return {
    linked: true,
    level: 3,
    submitted_name: data.submitted_name,
    submitted_former_name: data.submitted_former_name,
    submitted_birth_date: data.submitted_birth_date,
    verified_at: data.approved_at,
  }
}

export async function linkMynumberMock(holderId: string) {
  const db = createServiceClient()
  const { data: holder } = await db
    .from('wallet_holders')
    .select('name, former_name, birth_date')
    .eq('id', holderId)
    .single()

  if (!holder) throw new Error('ユーザーが見つかりません')

  const now = new Date().toISOString()
  const formerName = holder.former_name ?? (holderId === 'U003' ? '田中 美咲' : null)
  const birthDate =
    holder.birth_date ?? (holderId === 'U003' ? '1996-08-14' : '1990-01-01')

  const { data: existing } = await db
    .from('mynumber_verifications')
    .select('id')
    .eq('holder_id', holderId)
    .eq('status', 'approved')
    .maybeSingle()

  if (existing) {
    return getMynumberStatus(holderId)
  }

  const { error } = await db.from('mynumber_verifications').insert({
    holder_id: holderId,
    request_type: 'alumni_reissue',
    target_org_id: UNIVERSITY_ORG_ID,
    submitted_name: holder.name,
    submitted_former_name: formerName,
    submitted_birth_date: birthDate,
    status: 'approved',
    matched_fields: ['name', 'birth_date', 'former_name'],
    match_score: 100,
    db_record_found: true,
    submitted_at: now,
    approved_at: now,
    processed_at: now,
  })

  if (error) throw new Error('マイナンバー連携に失敗しました')

  if (formerName && holderId === 'U003') {
    await db.from('wallet_holders').update({
      former_name: formerName,
      birth_date: birthDate,
    }).eq('id', holderId)

    const { data: existingHistory } = await db
      .from('name_change_history')
      .select('id')
      .eq('holder_id', holderId)
      .maybeSingle()

    if (!existingHistory) {
      await db.from('name_change_history').insert({
        holder_id: holderId,
        previous_name: formerName,
        new_name: holder.name,
        change_type: 'marriage',
        effective_date: '2020-04-01',
        verified_by: 'mynumber',
      })
    }
  }

  await db.from('audit_logs').insert({
    action: 'mynumber_linked',
    actor_type: 'alumni',
    target_holder_id: holderId,
    metadata: { level: 3, mock: true },
  })

  return getMynumberStatus(holderId)
}
