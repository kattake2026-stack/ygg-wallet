import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { err } from '@/lib/utils/response'

export async function POST(request: Request) {
  const { email, password } = await request.json()
  const cookieStore = await cookies()

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    console.error('[login]', error.message)
    if (error.message.toLowerCase().includes('fetch failed')) {
      return err(
        '認証サーバーに接続できません。開発サーバーを再起動してください',
        503
      )
    }
    return err('メールアドレスまたはパスワードが違います', 401)
  }

  const { data: account } = await supabase
    .from('auth_accounts')
    .select('id, holder_id')
    .eq('email', email)
    .single()

  const { data: roles } = account?.id
    ? await supabase
        .from('account_roles')
        .select('role, org_id')
        .eq('account_id', account.id)
    : { data: null }

  const jsonResponse = NextResponse.json({
    data: {
      token: data.session?.access_token,
      holder_id: account?.holder_id,
      roles: roles?.map((r) => r.role) ?? [],
      org_id: roles?.[0]?.org_id,
    },
    error: null,
  })

  supabaseResponse.cookies.getAll().forEach((cookie) => {
    jsonResponse.cookies.set(cookie)
  })

  return jsonResponse
}
