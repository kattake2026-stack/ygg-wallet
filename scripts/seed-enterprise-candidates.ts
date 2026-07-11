import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import ws from 'ws'

if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === undefined) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
}

const YUSUKE_ACCOUNT_ID = 'a0000001-0000-0000-0000-000000000005'
const ORG_GHI = 'ORG-GHI'

function loadEnvLocal(): Record<string, string> {
  const content = readFileSync(resolve(process.cwd(), '.env.local'), 'utf8')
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

async function countTable(
  db: ReturnType<typeof createClient>,
  table: string
): Promise<number> {
  const { count, error } = await db
    .from(table)
    .select('*', { count: 'exact', head: true })
  if (error) throw new Error(`${table} count failed: ${error.message}`)
  return count ?? 0
}

async function main() {
  const env = loadEnvLocal()
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error('Missing Supabase env vars in .env.local')
    process.exit(1)
  }

  const db = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { transport: ws },
  })

  console.log('=== 1. organizations ===')
  const { error: orgError } = await db.from('organizations').upsert(
    [
      { id: 'ORG-C-UNIV', name: 'C大学', short_name: 'C大', type: 'university' },
      { id: 'ORG-D-UNIV', name: 'D大学', short_name: 'D大', type: 'university' },
    ],
    { onConflict: 'id' }
  )
  if (orgError) throw new Error(`organizations: ${orgError.message}`)
  console.log('OK: ORG-C-UNIV, ORG-D-UNIV')

  console.log('\n=== 2. wallet_holders ===')
  const { error: holderError } = await db.from('wallet_holders').upsert(
    [
      {
        id: 'U012',
        name: 'サラ・クロス',
        name_reading: 'サラ クロス',
        former_name: null,
        birth_date: '2001-03-12',
        wallet_stage: 'stage1',
        wallet_opened_at: '2022-04-01',
        primary_org_id: 'ORG-C-UNIV',
        department: '国際関係学部 統計学副専攻',
        position: 'B4',
        avatar_color: '#c0392b',
        avatar_initial: 'サ',
        roles: ['student'],
        metadata: { student_id: 'C2022018', login_streak: 3 },
      },
      {
        id: 'U013',
        name: '李明',
        name_reading: 'リ メイ',
        former_name: null,
        birth_date: '1999-11-08',
        wallet_stage: 'stage1',
        wallet_opened_at: '2023-04-01',
        primary_org_id: 'ORG-D-UNIV',
        department: '経済学研究科 データサイエンス副専攻',
        position: 'M2',
        avatar_color: '#534AB7',
        avatar_initial: '李',
        roles: ['student'],
        metadata: { student_id: 'D2023012', login_streak: 5 },
      },
    ],
    { onConflict: 'id' }
  )
  if (holderError) throw new Error(`wallet_holders: ${holderError.message}`)
  console.log('OK: U012, U013')

  console.log('\n=== 3. candidate_scores ===')
  const { error: scoreError } = await db.from('candidate_scores').upsert(
    [
      {
        holder_id: 'U012',
        has_bachelor: true,
        has_international: true,
        endorsement_count: 4,
        vc_count: 5,
        vc_verified_count: 5,
        internship_count: 1,
        free_tag_count: 3,
      },
      {
        holder_id: 'U013',
        has_master: true,
        has_international: true,
        endorsement_count: 2,
        vc_count: 4,
        vc_verified_count: 4,
        internship_count: 1,
        free_tag_count: 2,
      },
    ],
    { onConflict: 'holder_id' }
  )
  if (scoreError) throw new Error(`candidate_scores: ${scoreError.message}`)
  console.log('OK: U012, U013 scores')

  console.log('\n=== 4. auth_accounts ===')
  const demoHash = '$2b$12$demoHashForSeed000000000000000000000000000000'
  const { error: authError } = await db.from('auth_accounts').upsert(
    [
      {
        id: 'a0000001-0000-0000-0000-000000000012',
        holder_id: 'U012',
        email: 'sara.cross@ygg.example',
        email_verified: true,
        email_verified_at: '2022-04-01T09:00:00+09:00',
        password_hash: demoHash,
        status: 'active',
        login_count: 0,
      },
      {
        id: 'a0000001-0000-0000-0000-000000000013',
        holder_id: 'U013',
        email: 'li.ming@ygg.example',
        email_verified: true,
        email_verified_at: '2023-04-01T09:00:00+09:00',
        password_hash: demoHash,
        status: 'active',
        login_count: 0,
      },
    ],
    { onConflict: 'id' }
  )
  if (authError) throw new Error(`auth_accounts: ${authError.message}`)
  console.log('OK: sara.cross@ygg.example, li.ming@ygg.example')

  console.log('\n=== account_roles / affiliations / notification_settings ===')
  await db.from('account_roles').upsert(
    [
      {
        account_id: 'a0000001-0000-0000-0000-000000000012',
        org_id: 'ORG-C-UNIV',
        role: 'student',
        granted_at: '2022-04-01',
      },
      {
        account_id: 'a0000001-0000-0000-0000-000000000013',
        org_id: 'ORG-D-UNIV',
        role: 'student',
        granted_at: '2023-04-01',
      },
    ],
    { onConflict: 'account_id,org_id,role' }
  )

  await db.from('affiliations').insert([
    {
      holder_id: 'U012',
      org_id: 'ORG-C-UNIV',
      org_name: 'C大学',
      department: '国際関係学部 統計学副専攻',
      position: 'B4',
      start_date: '2022-04-01',
      end_date: null,
    },
    {
      holder_id: 'U013',
      org_id: 'ORG-D-UNIV',
      org_name: 'D大学',
      department: '経済学研究科 データサイエンス副専攻',
      position: 'M2',
      start_date: '2023-04-01',
      end_date: null,
    },
  ])

  await db.from('notification_settings').upsert(
    [
      { holder_id: 'U012', in_app: true, email: true, push: false },
      { holder_id: 'U013', in_app: true, email: true, push: false },
    ],
    { onConflict: 'holder_id' }
  )

  console.log('\n=== 5. candidate_contacts (佐藤雄介 → view) ===')
  const contactRows = [
    { account_id: YUSUKE_ACCOUNT_ID, org_id: ORG_GHI, holder_id: 'U001', contact_type: 'view', note: '候補者ウォレット閲覧' },
    { account_id: YUSUKE_ACCOUNT_ID, org_id: ORG_GHI, holder_id: 'U012', contact_type: 'view', note: '自社インターン修了・候補者プール閲覧' },
    { account_id: YUSUKE_ACCOUNT_ID, org_id: ORG_GHI, holder_id: 'U013', contact_type: 'view', note: '候補者プール閲覧' },
  ]

  for (const row of contactRows) {
    const { data: existing } = await db
      .from('candidate_contacts')
      .select('id')
      .eq('account_id', row.account_id)
      .eq('org_id', row.org_id)
      .eq('holder_id', row.holder_id)
      .eq('contact_type', row.contact_type)
      .maybeSingle()

    if (existing) {
      console.log(`SKIP contact view: ${row.holder_id} (already exists)`)
      continue
    }

    const { error } = await db.from('candidate_contacts').insert(row)
    if (error) throw new Error(`candidate_contacts ${row.holder_id}: ${error.message}`)
    console.log(`INSERT contact view: ${row.holder_id}`)
  }

  console.log('\n=== 6. candidate_bookmarks (佐藤雄介) ===')
  const bookmarkRows = [
    {
      account_id: YUSUKE_ACCOUNT_ID,
      org_id: ORG_GHI,
      holder_id: 'U001',
      note: '博士D1・NLP/RAG専攻・インターン経験あり・VC検証済み',
      tags: ['NLP', '博士課程', 'インターン経験'],
    },
    {
      account_id: YUSUKE_ACCOUNT_ID,
      org_id: ORG_GHI,
      holder_id: 'U012',
      note: 'B4・C大学・自社インターン修了・Platinum Badge候補',
      tags: ['国際', '統計学', 'インターン経験', 'Platinum'],
    },
  ]

  for (const row of bookmarkRows) {
    const { error } = await db.from('candidate_bookmarks').upsert(row, {
      onConflict: 'account_id,holder_id',
    })
    if (error) throw new Error(`candidate_bookmarks ${row.holder_id}: ${error.message}`)
    console.log(`UPSERT bookmark: ${row.holder_id}`)
  }

  console.log('\n=== Record counts ===')
  const tables = [
    'organizations',
    'wallet_holders',
    'candidate_scores',
    'auth_accounts',
    'candidate_contacts',
    'candidate_bookmarks',
  ]
  for (const table of tables) {
    const count = await countTable(db, table)
    console.log(`${table}: ${count}`)
  }

  console.log('\nDone. Run `npm run seed:auth` to link Supabase Auth for new users.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
