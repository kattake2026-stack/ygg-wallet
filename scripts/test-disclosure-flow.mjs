const base = 'http://localhost:3000'
const cookieJar = []

async function req(path, opts = {}) {
  const headers = { ...(opts.headers || {}) }
  if (cookieJar.length) headers.Cookie = cookieJar.join('; ')
  const res = await fetch(base + path, { ...opts, headers })
  const setCookie = res.headers.getSetCookie?.() || []
  for (const c of setCookie) {
    const part = c.split(';')[0]
    const name = part.split('=')[0]
    const idx = cookieJar.findIndex((x) => x.startsWith(`${name}=`))
    if (idx >= 0) cookieJar[idx] = part
    else cookieJar.push(part)
  }
  const text = await res.text()
  let json
  try {
    json = JSON.parse(text)
  } catch {
    json = text
  }
  return { status: res.status, json }
}

const disclose = await req(
  '/api/share/verify/tanaka-aoi-hy7k3d1/request-disclosure',
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requester_name: '山田 検証',
      requester_org: 'B株式会社 人事部',
      requester_email: 'verify.demo@example.com',
      requested_items: ['study_records'],
      message: '採用選考のため、学修記録の詳細開示をお願いします。',
    }),
  }
)
console.log('1. disclosure request:', disclose.status, JSON.stringify(disclose.json))

const login = await req('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'aoi.tanaka@ygg.example',
    password: 'demo1234',
  }),
})
console.log('2. login:', login.status, JSON.stringify(login.json))

const list = await req('/api/share/disclosure/requests')
console.log('3. list:', list.status, 'count=', list.json?.data?.length)
const pending = (list.json?.data || []).filter((r) => r.status === 'pending')
console.log('   pending:', pending.length, pending[0]?.id)

if (!pending[0]) {
  console.log('No pending request')
  process.exit(0)
}

const requestId = pending[0].id

const approve = await req(`/api/share/disclosure/${requestId}/approve`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ approved_items: ['study_records'] }),
})
console.log('4. approve:', approve.status, JSON.stringify(approve.json))

const verify = await req('/api/share/verify/tanaka-aoi-hy7k3d1')
const records = verify.json?.data?.study_records || []
console.log('5. verify study_records:', records.length, 'programs')
if (records[0]) {
  console.log('   first program courses:', records[0].courses?.length)
}
console.log(
  '   allowed_items includes study_records:',
  (verify.json?.data?.allowed_items || []).includes('study_records')
)
