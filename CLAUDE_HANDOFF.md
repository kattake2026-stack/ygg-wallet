# Ygg Wallet — Claude AI 引き継ぎドキュメント

> **Public リポジトリ:** https://github.com/kattake2026-stack/ygg-wallet  
> **プロジェクトパス（ローカル）:** `C:\Users\katta\Desktop\yggウォレット\Cursor`

---

## 1. 技術スタック

| 項目 | 内容 |
|------|------|
| Framework | [Next.js 14.2 App Router](https://nextjs.org/docs/14/app) |
| Language | TypeScript |
| Styling | Tailwind CSS 3.4 |
| DB / Auth | [Supabase (PostgreSQL + Auth)](https://supabase.com/docs) |
| SSR Auth | [@supabase/ssr](https://supabase.com/docs/guides/auth/server-side/nextjs) |
| その他 | date-fns, zod, jose, bcryptjs |

**外部ドキュメント（参照推奨）**

- Next.js 14 App Router: https://nextjs.org/docs/14/app
- Supabase SSR (Next.js): https://supabase.com/docs/guides/auth/server-side/nextjs
- Supabase Troubleshooting: https://supabase.com/docs/guides/troubleshooting/how-do-you-troubleshoot-nextjs---supabase-auth-issues-riMCZV
- Supabase クイックスタート: `npx create-next-app -e with-supabase`

---

## 2. 環境変数 (`.env.local`)

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service_role key>  # サーバー書き込み・seed用（Gitに含めない）
```

**開発コマンド**

```bash
npm run dev          # scripts/set-tls-dev.cjs で Windows TLS 回避
npm run build
npm run seed:auth    # Supabase Auth デモユーザー作成・紐付け
```

**注意:** 複数 `npm run dev` を同時起動しない。`.next` 破損時はプロセス停止 → `.next` 削除 → 再起動。

---

## 3. デモアカウント

| Email | Password | holder_id | リダイレクト |
|-------|----------|-----------|-------------|
| aoi.tanaka@ygg.example | demo1234 | U001 | /student/wallet |
| shota.suzuki@ygg.example | demo1234 | U002 | /alumni/wallet |
| misaki.tamura@ygg.example | demo1234 | U003 | /alumni/wallet |
| yusuke.sato@ygg.example | demo1234 | — | /enterprise/portal |
| ichiro.yamada@ygg.example | demo1234 | — | /university/portal |

全11+デモユーザー: `scripts/seed-auth-users.ts` 参照。

---

## 4. 認証フロー

```
[Browser] POST /api/auth/login { email, password }
    → Supabase signInWithPassword (Cookie 設定)
    → auth_accounts から holder_id 取得
    → account_roles から roles 取得
    → { token, holder_id, roles } を JSON 返却

[Browser] router.push('/alumni/wallet' 等)

[Server Layout] getAuthContext()
    → supabase.auth.getUser()
    → auth_accounts.supabase_auth_id = user.id で holder_id 解決
    → 未認証 → redirect('/')
```

**主要ファイル**

| ファイル | 役割 |
|---------|------|
| `src/middleware.ts` | セッション Cookie 更新 |
| `src/app/api/auth/login/route.ts` | ログイン API |
| `src/lib/auth/get-auth-context.ts` | サーバー側認可 |
| `src/lib/supabase/server.ts` | RLS 付き Server Client |
| `src/lib/supabase/service.ts` | service_role（API 内のみ） |
| `src/lib/supabase/client.ts` | Browser Client |

---

## 5. ディレクトリ構成

```
src/
├── app/
│   ├── page.tsx                          # ログイン画面
│   ├── layout.tsx                        # Root (Noto Sans JP CDN)
│   ├── middleware.ts → src/middleware.ts
│   ├── student/wallet/                   # 学生ウォレット
│   ├── alumni/wallet/                    # アルムナイウォレット
│   ├── enterprise/portal/                # 企業ポータル
│   ├── verify/[token]/                   # 共有リンク検証
│   └── api/                              # REST API
├── components/
│   ├── student/                          # StudentShell, Portfolio, VCs...
│   └── alumni/                           # AlumniShell, Network, Event...
└── lib/
    ├── auth/          career/       university/
    ├── alumni/        portfolio/    wallet/
    ├── share/         endorse/       candidates/
    ├── ai/            notifications/ enterprise/
    └── supabase/      utils/
```

---

## 6. ページ一覧

### 学生 (`/student/wallet`)
| Path | 状態 |
|------|------|
| /student/wallet | ホーム |
| /student/wallet/portfolio | ポートフォリオ |
| /student/wallet/vcs | VC 一覧 |
| /student/wallet/share | 共有設定 |
| /student/wallet/endorse | 推薦依頼 |
| /student/wallet/endorsements/received | 受信推薦 |
| /student/wallet/settings, ai, research, external | プレビュー/準備中 |

### アルムナイ (`/alumni/wallet`)
| Path | 状態 |
|------|------|
| /alumni/wallet | ホーム |
| /alumni/wallet/portfolio | キャリア + 大学タブ |
| /alumni/wallet/vcs | VC（StudentVcsClient 再利用） |
| /alumni/wallet/alumni | ネットワーク・AI タブ |
| /alumni/wallet/alumni/events/[eventId] | イベント詳細・受講申請 |
| /alumni/wallet/endorse, share, external, settings | 準備中 (AlumniComingSoon) |

### 企業 (`/enterprise/portal`)
| Path | 状態 |
|------|------|
| /enterprise/portal | ダッシュボード |
| /enterprise/portal/candidates | 候補者一覧 |
| /enterprise/portal/candidates/[holderId] | 候補者詳細 |

---

## 7. API 一覧

**レスポンス形式** (`src/lib/utils/response.ts`)

```json
{ "data": T | null, "error": string | null }
```

### Auth
| Method | Path | 説明 |
|--------|------|------|
| POST | /api/auth/login | ログイン |

### Wallet
| Method | Path | 説明 |
|--------|------|------|
| GET | /api/wallet/[holderId] | ウォレットサマリー |
| GET | /api/wallet/[holderId]/portfolio | 学生ポートフォリオ |
| GET | /api/wallet/[holderId]/career | キャリア記録 |
| GET | /api/wallet/[holderId]/university | 大学記録 |
| GET | /api/wallet/[holderId]/vcs | VC 一覧 |
| GET/POST | /api/wallet/[holderId]/endorsements | 推薦 VC |

### Alumni
| Method | Path | 説明 |
|--------|------|------|
| GET | /api/alumni/networks | ネットワーク一覧 |
| GET | /api/alumni/reskill-ai | AI リスキル提案（モック） |
| GET | /api/alumni/events/[eventId] | イベント詳細 |
| POST | /api/alumni/events/[eventId]/register | 受講申請 UPSERT |

### Share / Enterprise / その他
| Method | Path | 説明 |
|--------|------|------|
| GET/PUT | /api/share/config | 共有設定 |
| GET | /api/share/access-logs | アクセスログ |
| GET | /api/share/verify/[token] | トークン検証 |
| POST | /api/share/verify/[token]/verify-vc | VC 検証 |
| GET/POST | /api/share/disclosure/* | 開示リクエスト |
| GET | /api/candidates | 候補者一覧 |
| GET | /api/candidates/[holderId] | 候補者詳細 |
| POST | /api/candidates/[holderId]/bookmark | ブックマーク |
| POST | /api/candidates/[holderId]/endorse | 推薦 VC 発行 |
| GET/POST | /api/endorse/requests | 推薦依頼 |
| GET | /api/notifications | 通知 |
| GET | /api/skill-tags | スキルタグ |
| GET | /api/enterprise/dashboard | 企業ダッシュボード |

**認可パターン:** ほぼ全 API で `getAuthContext()` → `auth.holderId === params.holderId` チェック。DB アクセスは `createServiceClient()`（RLS バイパス、API 層で認可）。

---

## 8. DB テーブル（Supabase PostgreSQL）

スキーマ DDL は Supabase 側に存在。コードから参照される主要テーブル:

### 認証・ユーザー
| テーブル | 主要カラム | 用途 |
|---------|-----------|------|
| auth_accounts | email, holder_id, supabase_auth_id, password_hash | アカウント ↔ holder 紐付け |
| account_roles | account_id, role, org_id | ロール（学生/アルムナイ/HR 等） |
| wallet_holders | id (U001…), name, metadata | 人物マスタ |
| organizations | id (ORG-GHI 等), name | 組織 |

### 学歴・VC
| テーブル | 用途 |
|---------|------|
| affiliations | 所属（現職・インターン等） |
| academic_enrollments | 学籍・履修 |
| academic_terms | 学期 |
| courses | 科目 |
| verifiable_credentials | VC（degree, skill, endorse 等） |
| vc_skill_tags, vc_free_tags | VC タグ |
| vc_verification_log | 検証ログ |

### キャリア（アルムナイ）
| テーブル | 用途 |
|---------|------|
| career_records | 職歴 |
| career_projects | プロジェクト |
| career_evaluations | 評価 |
| career_awards | 表彰 |

### アルムナイネットワーク
| テーブル | 主要カラム | 用途 |
|---------|-----------|------|
| alumni_networks | name, org_id, org_type | ネットワーク定義 |
| alumni_memberships | holder_id, network_id, status, reskill_interests | メンバーシップ |
| alumni_events | network_id, name, event_date, event_type | イベント |
| alumni_event_registrations | event_id, holder_id, status, registered_at | 受講申請 |
| alumni_contacts | membership_id, direction, message | 接触履歴 |

**alumni_event_registrations カラム（現状）:** id, event_id, holder_id, status, registered_at のみ。motivation / preferred_start は UI 収集するが DB 未保存。

### 共有・企業・通知
| テーブル | 用途 |
|---------|------|
| share_configs | 共有 URL・開示項目 |
| share_access_logs | アクセスログ |
| share_config_history | 設定履歴 |
| disclosure_requests | 追加開示リクエスト |
| candidate_scores | 候補者スコア |
| candidate_bookmarks | ブックマーク |
| candidate_contacts | 接触 |
| endorse_requests | 推薦依頼 |
| notifications | 通知 |
| skill_tags | スキルタグマスタ |
| audit_logs | 監査ログ |

---

## 9. 主要クエリ（lib 層）

### キャリア — `src/lib/career/queries.ts`

```typescript
getCareerPortfolioData(holderId)
// career_records → career_projects / career_evaluations / career_awards
// 返却: { records[], hr_linked }
```

### 大学 — `src/lib/university/queries.ts`

```typescript
getUniversityPortfolioData(holderId)
// getPortfolioData() ベース + verified/self_claimed フラグ
// U003: academic_enrollments なし → verifiable_credentials(self_claimed) から合成
// ⚠️ private_message は API から除外（stripPrivateFromEndorsement）
```

### アルムナイ — `src/lib/alumni/queries.ts`

```typescript
getAlumniNetworks(holderId)
// alumni_memberships JOIN alumni_networks
//   + alumni_events + alumni_contacts + event_registrations
// status: active | pending_vc | pending
```

### イベント — `src/lib/alumni/event-queries.ts`

```typescript
getAlumniEventDetail(eventId, holderId)
registerForAlumniEvent(eventId, holderId, payload)
// UPSERT alumni_event_registrations ON CONFLICT (event_id, holder_id)
```

### リスキル AI（モック）— `src/lib/ai/reskill-suggestion.ts`

```typescript
generateReskillSuggestions(holderId)
// U002 のみ固定モック返却（U002_RESKILL_AI_MOCK）
```

### 学生ポートフォリオ — `src/lib/portfolio/queries.ts`

```typescript
getPortfolioData(holderId)
// affiliations, academic_enrollments, academic_terms, courses, VCs, endorsements
```

### ウォレット — `src/lib/wallet/queries.ts`

```typescript
getWalletSummary(holderId)
// wallet_holders + affiliations + VC counts + notifications
```

---

## 10. デモ用固定 ID

```typescript
// src/lib/alumni/events.ts
export const RESKILL_EVENT_ID = '430996e9-0f3a-4d36-8167-953238c267cc'
// DB: "AI・データサイエンス リカレント講座 2026秋"

// holder IDs
U001 = 田中葵（学生）
U002 = 鈴木翔太（アルムナイ・デモフロー主役）
U003 = 田村美咲（アルムナイ・自己申告データ）

ORG-GHI = 株式会社GHI
```

---

## 11. U002 デモフロー（リスキル）

1. `/alumni/wallet/alumni?tab=ai` → GET `/api/alumni/reskill-ai`
2. AI タブ → Info タブ
3. イベント「AI・データサイエンス リカレント講座 2026秋」→ `/alumni/wallet/alumni/events/430996e9-...`
4. 受講申請 → POST `/api/alumni/events/430996e9-.../register`
5. `alumni_event_registrations.status = 'registered'` → ラベル「申請中」

---

## 12. U002 / U003 検証ポイント

| 項目 | U002 鈴木翔太 | U003 田村美咲 |
|------|-------------|-------------|
| ホーム | A大学 + GHI ネットワーク | GHI キャリア + A大学 pending→active |
| ポートフォリオ | キャリア + 大学タブ | 大学タブ: 申請前=申告 / 申請中=VC申請中 / 発行後=VC済み |
| アルムナイ | Info + AI タブ | A大学 network（発行後 active） |
| 学歴VC | verified | 自己申告→大学発行後 verified |

---

## 13. 必須ルール（変更禁止）

1. **`private_message` を API レスポンスに含めない**
2. **`verified=false` → UI で orange「申告」バッジ**
3. **StudentPortfolioClient / CareerPortfolioClient を再利用**（alumni-university variant）
4. **ナビ項目は 404 にしない**（未実装は AlumniComingSoon / StudentComingSoon）
5. **API 認可:** holderId 一致チェック必須
6. **service_role は API route 内のみ**（クライアント不可）

---

## 14. コンポーネント再利用

| コンポーネント | 使用箇所 |
|--------------|---------|
| StudentPortfolioClient | student + alumni (variant="alumni-university") |
| CareerPortfolioClient | alumni portfolio キャリアタブ |
| StudentVcsClient | student + alumni VCs |
| AlumniShell | alumni layout ナビ |
| StudentShell | student layout ナビ |
| StudentDelightProvider | アニメーション・演出 |

---

## 15. Seed スクリプト

| Script | 用途 |
|--------|------|
| `scripts/seed-auth-users.ts` | Supabase Auth ユーザー作成 + auth_accounts.supabase_auth_id 紐付け |
| `scripts/seed-received-endorse.ts` | 受信推薦データ |
| `scripts/seed-enterprise-candidates.ts` | 企業候補者データ |
| `scripts/seed-university-demo.ts` | U003/U014 卒業申請、デモ学生7名、U003 学歴VCリセット |

**開発（リブート後）:** `npm run dev:clean` を推奨（`npm run clean` は `.next` のみ削除）

---

## 16. 未実装 / 準備中

- `/alumni/wallet/endorse`, `/share`, `/external`, `/settings`
- `/enterprise/portal/alumni`（disabled）
- motivation / preferred_start の DB 永続化
- 実 AI API（現状モックのみ）

**実装済み（2026-07-05 更新）:** `/university/portal` 一式（ダッシュボード・学生・VC発行）

---

## 20. 最新差分サマリー（2026-07-05）

詳細は **`CLAUDE_AI_STATUS_2026-07-05.md`** を Claude AI へそのまま送付可能。

**要点:**
- U003 卒業証申請 → 大学発行 → ポートフォリオ VC済み化 まで通過
- 大学ポータル: 学生ウォレット開設率67%、確認/案内送信、卒業生申請受信
- リブート後 CSS 404 → `npm run dev:clean` + `next.config.mjs` memory cache
- Seed: `npm run seed:university-demo`

---

## 17. トラブルシューティング

| 症状 | 対処 |
|------|------|
| ログイン画面が unstyled | `npm run dev:clean` → Ctrl+Shift+R（`.next` 破損 + 古いプロセス） |
| ログイン成功→即ログアウト | middleware.ts + login route Cookie 修正済み |
| TLS / fetch failed (Windows) | `scripts/set-tls-dev.cjs` 経由で dev 起動 |
| invalid_credentials | `npm run seed:auth` 実行 |

---

## 18. 参考: ログイン API 実装

```typescript
// src/app/api/auth/login/route.ts — 要点
const supabase = createServerClient(url, anonKey, {
  cookies: { getAll, setAll } // setAll で Response に Cookie 反映
})
await supabase.auth.signInWithPassword({ email, password })
// auth_accounts → holder_id, account_roles → roles
return NextResponse.json({ data: { token, holder_id, roles }, error: null })
```

## 19. 参考: 認可チェック

```typescript
// 典型パターン (API routes)
const auth = await getAuthContext()
if (!auth) return err('認証が必要です', 401)
if (auth.holderId !== params.holderId) return err('アクセス権限がありません', 403)
const data = await getXxxData(params.holderId) // createServiceClient()
return ok(data)
```

---

*Last updated: 2026-07-05*
