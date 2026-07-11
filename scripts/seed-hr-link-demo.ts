/**
 * HR連携デモの初期状態リセット + 田中陸（riku.tanaka）認証修復
 * - U003 / U004 のキャリア記録を削除
 * - riku.tanaka → holder U004（田中陸）に紐付け
 * - Supabase Auth パスワードを demo1234 にリセット
 */
import { createClient } from '@supabase/supabase-js'
import { existsSync, unlinkSync } from 'fs'
import { readFileSync } from 'fs'
import { join, resolve } from 'path'
import ws from 'ws'

if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === undefined) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
}

const ORG_GHI = 'ORG-GHI'
const RIKU_EMAIL = 'riku.tanaka@ygg.example'
const RIKU_ACCOUNT_ID = 'a0000001-0000-0000-0000-000000000004'
const RIKU_HOLDER_ID = 'U004'
const DEMO_HOLDERS = ['U003', RIKU_HOLDER_ID] as const
const DEMO_PASSWORD = 'demo1234'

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

async function clearCareerForHolder(
  db: ReturnType<typeof createClient>,
  holderId: string
) {
  const { data: records } = await db
    .from('career_records')
    .select('id')
    .eq('holder_id', holderId)

  const ids = (records ?? []).map((r) => r.id as string)
  if (ids.length > 0) {
    await db.from('career_awards').delete().in('career_id', ids)
    await db.from('career_evaluations').delete().in('career_id', ids)
    await db.from('career_projects').delete().in('career_id', ids)
    await db.from('career_records').delete().eq('holder_id', holderId)
  }

  await db
    .from('verifiable_credentials')
    .delete()
    .eq('holder_id', holderId)
    .eq('vc_type', 'badge')
}

async function seedBaselineCareer(
  db: ReturnType<typeof createClient>,
  holderId: string
) {
  const baseline = {
    records: [
      {
        id: 'career-u004-current',
        org_id: 'ORG-GHI',
        org_name: '株式会社GHI',
        department: '営業DX部',
        position: 'DXソリューション推進グループ',
        start_date: '2024-04-01',
        end_date: null,
        projects: [
          {
            id: 'proj-u004-1',
            name: '顧客向け営業DXシステム導入支援プロジェクト',
            period: '2024年6月〜2025年3月',
            role: 'PM補佐',
            team_size: 8,
            skill_tags: ['PM補佐', '顧客折衝', 'Salesforce'],
            sort_order: 1,
          },
        ],
        evaluations: [
          {
            id: 'eval-u004-1',
            period: '2025年度 上期',
            rating: 'A',
            summary:
              '顧客折衝において自律的な提案力が向上。複数顧客の要件を構造化して整理し、提案精度が前期比で向上した点が評価された。',
            sort_order: 1,
          },
        ],
        awards: [] as Array<{ id: string; name: string; issued_at: string; issuer_dept: string }>,
      },
    ],
  }

  for (const rec of baseline.records) {
    await db.from('career_records').insert({
      id: rec.id,
      holder_id: holderId,
      org_id: rec.org_id,
      org_name: rec.org_name,
      department: rec.department,
      position: rec.position,
      start_date: rec.start_date,
      end_date: rec.end_date,
      hr_link_status: 'baseline',
    })

    for (const p of rec.projects) {
      await db.from('career_projects').insert({
        id: p.id,
        career_id: rec.id,
        name: p.name,
        period: p.period,
        role: p.role,
        team_size: p.team_size,
        skill_tags: p.skill_tags,
        sort_order: p.sort_order,
      })
    }

    for (const e of rec.evaluations) {
      await db.from('career_evaluations').insert({
        id: e.id,
        career_id: rec.id,
        period: e.period,
        rating: e.rating,
        summary: e.summary,
        ai_masked: true,
        sort_order: e.sort_order,
      })
    }
  }
}

function clearLocalHrStore() {
  const file = join(process.cwd(), '.demo', 'hr-link-requests.json')
  if (existsSync(file)) {
    unlinkSync(file)
    console.log('OK: cleared .demo/hr-link-requests.json')
  }
}

async function ensureRikuAuth(db: ReturnType<typeof createClient>) {
  const demoHash = '$2b$12$demoHashForRiku0000000000000000000000000000'

  console.log('=== 1. auth_accounts（田中陸 U004）===')
  const { error: accountError } = await db.from('auth_accounts').upsert(
    {
      id: RIKU_ACCOUNT_ID,
      holder_id: RIKU_HOLDER_ID,
      email: RIKU_EMAIL,
      email_verified: true,
      email_verified_at: '2025-10-01T00:00:00+09:00',
      password_hash: demoHash,
      status: 'active',
      login_count: 0,
    },
    { onConflict: 'id' }
  )
  if (accountError) throw new Error(`auth_accounts: ${accountError.message}`)
  console.log(`OK: ${RIKU_EMAIL} → ${RIKU_HOLDER_ID}`)

  console.log('\n=== 2. account_roles ===')
  const { error: roleError } = await db.from('account_roles').upsert(
    {
      account_id: RIKU_ACCOUNT_ID,
      org_id: ORG_GHI,
      role: 'company_employee',
      granted_at: '2025-10-01',
    },
    { onConflict: 'account_id,org_id,role' }
  )
  if (roleError) throw new Error(`account_roles: ${roleError.message}`)
  console.log('OK: company_employee @ ORG-GHI')

  console.log('\n=== 3. Supabase Auth ユーザー ===')
  let authUserId: string | null = null

  const { data: listed } = await db.auth.admin.listUsers({ page: 1, perPage: 200 })
  const existing = listed.users.find(
    (u) => u.email?.toLowerCase() === RIKU_EMAIL.toLowerCase()
  )

  if (existing) {
    authUserId = existing.id
    console.log(`FOUND: ${authUserId}`)
  } else {
    const { data, error } = await db.auth.admin.createUser({
      email: RIKU_EMAIL,
      password: DEMO_PASSWORD,
      email_confirm: true,
    })
    if (error) throw new Error(`createUser: ${error.message}`)
    authUserId = data.user.id
    console.log(`CREATED: ${authUserId}`)
  }

  const { error: pwdError } = await db.auth.admin.updateUserById(authUserId, {
    password: DEMO_PASSWORD,
    email_confirm: true,
  })
  if (pwdError) throw new Error(`reset password: ${pwdError.message}`)
  console.log(`RESET: password → ${DEMO_PASSWORD}`)

  const { error: linkError } = await db
    .from('auth_accounts')
    .update({ supabase_auth_id: authUserId })
    .eq('id', RIKU_ACCOUNT_ID)

  if (linkError) throw new Error(`link supabase_auth_id: ${linkError.message}`)
  console.log('LINKED: supabase_auth_id')

  const { error: signInTest } = await db.auth.signInWithPassword({
    email: RIKU_EMAIL,
    password: DEMO_PASSWORD,
  })
  if (signInTest) {
    throw new Error(`signIn test failed: ${signInTest.message}`)
  }
  console.log('VERIFY: signInWithPassword OK')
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

  await ensureRikuAuth(db)

  console.log('\n=== 4. U004 田中陸 holder 確認 ===')
  const { data: holder, error: holderError } = await db
    .from('wallet_holders')
    .select('id, name')
    .eq('id', RIKU_HOLDER_ID)
    .maybeSingle()

  if (holderError) throw new Error(holderError.message)
  if (!holder) {
    throw new Error(`${RIKU_HOLDER_ID} が wallet_holders に存在しません`)
  }
  console.log(`OK: ${holder.id} ${holder.name}`)

  console.log('\n=== 5. キャリア記録リセット ===')
  for (const holderId of DEMO_HOLDERS) {
    await clearCareerForHolder(db, holderId)
    console.log(`OK: cleared career for ${holderId}`)
  }

  console.log('\n=== 6. U004 ベースラインキャリア投入（25年度上期まで） ===')
  await seedBaselineCareer(db, RIKU_HOLDER_ID)
  console.log('OK: baseline career seeded for U004')

  console.log('\n=== 7. hr_link_requests リセット ===')
  const { error: hrDeleteError } = await db
    .from('hr_link_requests')
    .delete()
    .in('holder_id', [...DEMO_HOLDERS])

  if (hrDeleteError) {
    if (
      hrDeleteError.message.includes('does not exist') ||
      hrDeleteError.message.includes('Could not find')
    ) {
      console.warn('\n⚠️  hr_link_requests テーブルがありません')
      console.warn('    Supabase SQL Editor で scripts/sql/create-hr-link-requests.sql を実行してください\n')
    } else {
      throw new Error(hrDeleteError.message)
    }
  } else {
    console.log('OK: hr_link_requests cleared')
  }

  clearLocalHrStore()

  console.log('\n--- デモ手順 ---')
  console.log('【① 田中陸】riku.tanaka → 社員ウォレット（25上期末まで表示）')
  console.log('【②】HR最新データ還元を依頼')
  console.log('【③④ 佐々木】megumi.sasaki → HRデータ還元 → 連携・マスク → 許諾')
  console.log('【⑤】田中陸に戻り最新データ確認')
  console.log('\n--- ログイン ---')
  console.log(`  Email:    ${RIKU_EMAIL}`)
  console.log(`  Password: ${DEMO_PASSWORD}`)
  console.log('  → /enterprise/portal')
}

main().catch((err) => {
  console.error('Unexpected error:', err)
  process.exit(1)
})
