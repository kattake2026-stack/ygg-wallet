import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import ws from 'ws'

if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === undefined) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
}

const REQUEST_ID = 'b2c3d4e5-0002-0001-0001-000000000011'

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

  const message =
    '先日の研究業際イベントでは貴重なご意見をいただきありがとうございました。' +
    '僭越ですが、私の発表内容についても先輩からのフィードバックをいただけますか？'

  const { data: existing } = await db
    .from('endorse_requests')
    .select('id, status, result_vc_id')
    .eq('id', REQUEST_ID)
    .maybeSingle()

  if (existing) {
    if (existing.result_vc_id) {
      await db.from('vc_skill_tags').delete().eq('vc_id', existing.result_vc_id)
      await db.from('vc_free_tags').delete().eq('vc_id', existing.result_vc_id)
      await db.from('verifiable_credentials').delete().eq('id', existing.result_vc_id)
    }
    await db.from('endorse_requests').delete().eq('id', REQUEST_ID)
    console.log('RESET: removed existing demo request (and VC if any)')
  }

  const { error: insertError } = await db.from('endorse_requests').insert({
    id: REQUEST_ID,
    requester_id: 'U011',
    endorser_id: 'U001',
    endorser_name: null,
    endorser_org: null,
    activity_name: '研究業際イベント発表活動（鈴木彩音の発表）',
    activity_period: '2026年5月',
    message,
    status: 'pending',
    deadline: '2026-07-10',
    requested_at: '2026-06-23T10:00:00+09:00',
  })

  if (insertError) {
    console.error('INSERT failed:', insertError.message)
    process.exit(1)
  }

  const { error: notifError } = await db.from('notifications').insert({
    holder_id: 'U001',
    type: 'endorse_request_received',
    title: '鈴木 彩音さんからエンドースの依頼が届いています',
    body: '研究業際イベント発表活動（鈴木彩音の発表）',
    data: { request_id: REQUEST_ID, requester: '鈴木 彩音' },
    is_read: false,
    action_url: '/student/wallet/endorse',
  })

  if (notifError) {
    console.warn('Notification insert failed:', notifError.message)
  }

  console.log('OK: inserted received endorse request for U001 from U011')
  console.log(`     request_id: ${REQUEST_ID}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
