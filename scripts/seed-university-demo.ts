/**
 * Prepares university portal demo data:
 * - U003 (田村美咲) alumni graduation request visible in 申請受信
 * - U014 (中川誠一) second pending request
 * - Demo student wallet states (not 100% open)
 *
 * Run: npm run seed:university-demo
 */
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import ws from 'ws'
import { DEMO_STUDENTS } from '../src/lib/university/students-queries'

if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === undefined) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
}

const ORG_A = 'ORG-A-UNIV'

function loadEnvLocal(): Record<string, string> {
  const envPath = resolve(process.cwd(), '.env.local')
  const content = readFileSync(envPath, 'utf8')
  const env: Record<string, string> = {}
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    env[trimmed.slice(0, idx)] = trimmed.slice(idx + 1)
  }
  return env
}

async function main() {
  const env = loadEnvLocal()
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error('Missing Supabase env vars')
    process.exit(1)
  }

  const db = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { transport: ws },
  })

  console.log('Updating U003 holder (田村美咲)...')
  await db
    .from('wallet_holders')
    .update({
      name: '田村 美咲',
      former_name: '田中 美咲',
      birth_date: '1996-08-14',
      department: 'IT企業',
      position: 'プロダクトマネージャー',
      avatar_color: '#534AB7',
      avatar_initial: '田',
    })
    .eq('id', 'U003')

  console.log('Upserting U014 holder (中川誠一)...')
  const { error: u014Error } = await db.from('wallet_holders').upsert(
    {
      id: 'U014',
      name: '中川 誠一',
      birth_date: '1994-03-02',
      wallet_stage: 'stage1',
      wallet_opened_at: new Date().toISOString(),
      primary_org_id: null,
      department: '——',
      position: 'OB',
      avatar_color: '#BA7517',
      avatar_initial: '中',
      roles: ['alumni'],
    },
    { onConflict: 'id' }
  )
  if (u014Error) {
    console.warn('U014 upsert warning:', u014Error.message)
  }

  const { data: holders } = await db
    .from('wallet_holders')
    .select('id')
    .in('id', ['U003', 'U014'])
  const holderSet = new Set((holders ?? []).map((h) => h.id))
  if (!holderSet.has('U003')) {
    console.error('U003 not found in wallet_holders — cannot seed requests')
    process.exit(1)
  }

  console.log('Removing academic VCs for U003...')
  await db
    .from('verifiable_credentials')
    .delete()
    .eq('holder_id', 'U003')
    .in('vc_type', ['degree', 'graduation', 'enrollment'])

  console.log('Upserting university demo students (開設者4名 / 未開設3名)...')
  const demoHolders = DEMO_STUDENTS.map((s) => ({
    id: s.holder_id,
    name: s.name,
    birth_date: '2000-04-01',
    wallet_stage: 'stage1' as const,
    wallet_opened_at: s.wallet_opened ? '2022-04-01T00:00:00.000Z' : null,
    primary_org_id: ORG_A,
    department: s.lab_label,
    position: s.program_label.split(' ').slice(-1)[0] ?? '学生',
    avatar_color: s.avatar_color,
    avatar_initial: s.avatar_initial,
    roles: ['student'],
    metadata: { student_id: s.student_id },
  }))
  const { error: demoHolderError } = await db.from('wallet_holders').upsert(demoHolders, {
    onConflict: 'id',
  })
  if (demoHolderError) {
    console.warn('Demo students upsert warning:', demoHolderError.message)
  }

  console.log('Setting A大学 alumni membership to pending_vc for U003...')
  const { data: univNet } = await db
    .from('alumni_networks')
    .select('id')
    .eq('org_id', ORG_A)
    .maybeSingle()

  if (univNet) {
    await db
      .from('alumni_memberships')
      .update({
        status: 'pending_vc',
        pending_reason: '在学VC未取得 — 卒業証明書発行手続き中（突合処理済み）',
      })
      .eq('holder_id', 'U003')
      .eq('network_id', univNet.id)
  }

  console.log('Seeding mynumber verifications for U003, U014...')
  await db.from('mynumber_verifications').delete().in('holder_id', ['U003', 'U014'])

  const now = new Date().toISOString()
  const mynumberRows = [
    {
      holder_id: 'U003',
      request_type: 'alumni_reissue',
      target_org_id: ORG_A,
      submitted_name: '田村 美咲',
      submitted_former_name: '田中 美咲',
      submitted_birth_date: '1996-08-14',
      status: 'approved',
      matched_fields: ['name', 'birth_date', 'former_name'],
      match_score: 100,
      db_record_found: true,
      submitted_at: now,
      approved_at: now,
      processed_at: now,
    },
  ]
  if (holderSet.has('U014')) {
    mynumberRows.push({
      holder_id: 'U014',
      request_type: 'alumni_reissue',
      target_org_id: ORG_A,
      submitted_name: '中川 誠一',
      submitted_former_name: null,
      submitted_birth_date: '1994-03-02',
      status: 'approved',
      matched_fields: ['name', 'birth_date'],
      match_score: 100,
      db_record_found: true,
      submitted_at: now,
      approved_at: now,
      processed_at: now,
    })
  }
  await db.from('mynumber_verifications').insert(mynumberRows)

  console.log('Seeding graduation certificate requests (申請受信)...')
  await db.from('university_vc_requests').delete().in('requester_id', ['U003', 'U014'])

  const requestRows = [
    {
      requester_id: 'U003',
      university_id: ORG_A,
      vc_type: 'degree',
      mynumber_verified: true,
      status: 'pending_match',
      requested_at: '2026-06-25T09:00:00.000Z',
      match_details: {
        declared: {
          student_id: 'A2019042',
          graduated_at: '2019-03',
          faculty: '情報理工学系研究科 修士課程',
          degree_name: '修士（情報理工学）',
        },
      },
    },
  ]

  if (holderSet.has('U014')) {
    requestRows.push({
      requester_id: 'U014',
      university_id: ORG_A,
      vc_type: 'degree',
      mynumber_verified: true,
      status: 'pending_match',
      requested_at: '2026-06-24T10:30:00.000Z',
      match_details: {
        declared: {
          student_id: 'A2017???',
          graduated_at: '2017-03',
          faculty: '工学研究科 修士課程',
          degree_name: '修士（工学）',
        },
      },
    })
  } else {
    console.warn('U014 not in wallet_holders — seeding Tamura request only')
  }

  const { data: inserted, error: insertError } = await db
    .from('university_vc_requests')
    .insert(requestRows)
    .select('id, requester_id')

  if (insertError) {
    console.error('Failed to insert university_vc_requests:', insertError.message)
    process.exit(1)
  }
  console.log(`Inserted ${inserted?.length ?? 0} alumni requests`)

  console.log('Done.')
  console.log('  - 大学ポータル → VC発行 → 卒業生発行 に田村・中川の申請が2件表示されます')
  console.log('  - 学生ウォレット状況: 開設済み4名 / 未開設3名（開設率67% = 834/1,247名）')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
