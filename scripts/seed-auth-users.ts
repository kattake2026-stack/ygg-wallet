import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import ws from 'ws'

// Windows 環境で Supabase への TLS 接続が失敗する場合の回避
if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === undefined) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
}

const DEMO_USERS = [
  { email: 'aoi.tanaka@ygg.example', password: 'demo1234' },
  { email: 'shota.suzuki@ygg.example', password: 'demo1234' },
  { email: 'misaki.tamura@ygg.example', password: 'demo1234' },
  { email: 'riku.tanaka@ygg.example', password: 'demo1234' },
  { email: 'yusuke.sato@ygg.example', password: 'demo1234' },
  { email: 'megumi.sasaki@ygg.example', password: 'demo1234' },
  { email: 'makoto.tanaka@ygg.example', password: 'demo1234' },
  { email: 'kenichi.sato@ygg.example', password: 'demo1234' },
  { email: 'ichiro.yamada@ygg.example', password: 'demo1234' },
  { email: 'yuko.yamada@ygg.example', password: 'demo1234' },
  { email: 'ayane.suzuki@ygg.example', password: 'demo1234' },
  { email: 'sara.cross@ygg.example', password: 'demo1234' },
  { email: 'li.ming@ygg.example', password: 'demo1234' },
] as const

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

async function loadAuthUsersByEmail(
  supabase: ReturnType<typeof createClient>
): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  let page = 1

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 100,
    })

    if (error) throw new Error(`listUsers failed: ${error.message}`)

    for (const user of data.users) {
      if (user.email) {
        map.set(user.email.toLowerCase(), user.id)
      }
    }

    if (data.users.length < 100) break
    page += 1
  }

  return map
}

async function main() {
  const env = loadEnvLocal()
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY

  if (!url) {
    console.error('ERROR: NEXT_PUBLIC_SUPABASE_URL is not set in .env.local')
    process.exit(1)
  }

  if (!serviceRoleKey) {
    console.error('ERROR: SUPABASE_SERVICE_ROLE_KEY is not set in .env.local')
    console.error(
      'Supabase Dashboard → Project Settings → API → service_role key を追加してください'
    )
    process.exit(1)
  }

  const supabase = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { transport: ws },
  })

  console.log('Loading existing Supabase Auth users...')
  const authUsersByEmail = await loadAuthUsersByEmail(supabase)
  console.log(`Found ${authUsersByEmail.size} auth user(s)\n`)

  let created = 0
  let linked = 0
  let reset = 0
  let skipped = 0
  let failed = 0

  for (const { email, password } of DEMO_USERS) {
    const emailKey = email.toLowerCase()

    const { data: account, error: accountError } = await supabase
      .from('auth_accounts')
      .select('id, email, supabase_auth_id')
      .eq('email', email)
      .maybeSingle()

    if (accountError) {
      console.error(`FAIL ${email}: auth_accounts lookup — ${accountError.message}`)
      failed += 1
      continue
    }

    if (!account) {
      console.log(`SKIP ${email}: not found in auth_accounts`)
      skipped += 1
      continue
    }

    let authUserId = account.supabase_auth_id ?? authUsersByEmail.get(emailKey) ?? null

    if (!authUserId) {
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      })

      if (error) {
        const alreadyExists =
          error.message.toLowerCase().includes('already') ||
          error.message.toLowerCase().includes('registered')

        if (alreadyExists) {
          const refreshed = await loadAuthUsersByEmail(supabase)
          authUserId = refreshed.get(emailKey) ?? null
          if (!authUserId) {
            console.error(`FAIL ${email}: user exists but could not resolve ID`)
            failed += 1
            continue
          }
          console.log(`EXISTS ${email}: ${authUserId}`)
        } else {
          console.error(`FAIL ${email}: createUser — ${error.message}`)
          failed += 1
          continue
        }
      } else {
        authUserId = data.user.id
        authUsersByEmail.set(emailKey, authUserId)
        created += 1
        console.log(`CREATED ${email}: ${authUserId}`)
      }
    } else {
      console.log(`FOUND ${email}: ${authUserId}`)
    }

    const { error: pwdError } = await supabase.auth.admin.updateUserById(authUserId, {
      password,
      email_confirm: true,
    })

    if (pwdError) {
      console.error(`FAIL ${email}: reset password — ${pwdError.message}`)
      failed += 1
      continue
    }

    reset += 1
    console.log(`RESET ${email}: password → demo1234`)

    if (!account.supabase_auth_id) {
      const { error: updateError } = await supabase
        .from('auth_accounts')
        .update({ supabase_auth_id: authUserId })
        .eq('email', email)

      if (updateError) {
        console.error(`FAIL ${email}: update supabase_auth_id — ${updateError.message}`)
        failed += 1
        continue
      }

      linked += 1
      console.log(`LINKED ${email} → ${authUserId}`)
    }
  }

  console.log('\n--- Summary ---')
  console.log(`Created: ${created}`)
  console.log(`Linked:  ${linked}`)
  console.log(`Reset:   ${reset}`)
  console.log(`Skipped: ${skipped}`)
  console.log(`Failed:  ${failed}`)
}

main().catch((err) => {
  console.error('Unexpected error:', err)
  process.exit(1)
})
