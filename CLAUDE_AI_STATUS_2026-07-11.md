# Ygg Wallet — Claude AI 状況報告（2026-07-11 最新）

> **Public リポジトリ:** https://github.com/kattake2026-stack/ygg-wallet  
> **目的:** Cursor / ローカル開発の現状を Claude AI と共有するためのスナップショット

---

## 0. Claude AI が最初に読むべきファイル

| 順序 | ファイル | URL（raw） |
|------|---------|-----------|
| 1 | README.md | https://raw.githubusercontent.com/kattake2026-stack/ygg-wallet/main/README.md |
| 2 | CLAUDE_HANDOFF.md | https://raw.githubusercontent.com/kattake2026-stack/ygg-wallet/main/CLAUDE_HANDOFF.md |
| 3 | **本ファイル** | https://raw.githubusercontent.com/kattake2026-stack/ygg-wallet/main/CLAUDE_AI_STATUS_2026-07-11.md |
| 4 | DATABASE_SCHEMA.md | https://raw.githubusercontent.com/kattake2026-stack/ygg-wallet/main/DATABASE_SCHEMA.md |
| 5 | PUBLIC_REPO_SECURITY.md | https://raw.githubusercontent.com/kattake2026-stack/ygg-wallet/main/PUBLIC_REPO_SECURITY.md |

**Claude へのプロンプト例:**

```
https://github.com/kattake2026-stack/ygg-wallet を参照してください。
まず README.md → CLAUDE_HANDOFF.md → CLAUDE_AI_STATUS_2026-07-11.md を読み、
UI 変更時は src/components/ の既存コンポーネントを再利用してください。
秘密鍵（.env.local）はリポジトリに含まれていません。
```

---

## 1. プロジェクト概要

| 項目 | 内容 |
|------|------|
| 名称 | Ygg Wallet / Career Trust OS |
| スタック | Next.js 14.2 + TypeScript + Tailwind + Supabase |
| ポータル | 学生 / アルムナイ / 企業 / 大学（4系統） |
| DB | Supabase PostgreSQL（クラウド） |
| 認証 | Supabase Auth + `auth_accounts` 紐付け |

---

## 2. デモアカウント（全員パスワード `demo1234`）

| 名前 | Email | holder_id | 遷移先 | 主なデモ |
|------|-------|-----------|--------|---------|
| 田中葵 | aoi.tanaka@ygg.example | U001 | /student/wallet | 学生ウォレット |
| 鈴木翔太 | shota.suzuki@ygg.example | U002 | /alumni/wallet | アルムナイ |
| 田村美咲 | misaki.tamura@ygg.example | U003 | /alumni/wallet | 卒業証VC申請→大学発行 |
| **田中陸** | **riku.tanaka@ygg.example** | **U004** | /enterprise/portal | **社員ウォレット・HR連携** |
| 佐藤雄介 | yusuke.sato@ygg.example | U005 | /enterprise/portal | 採用HR・候補者検索 |
| **佐々木恵** | **megumi.sasaki@ygg.example** | U006 | /enterprise/portal/hr-requests | **HRデータ還元** |
| 山田一郎 | ichiro.yamada@ygg.example | — | /university/portal | 大学ダッシュボード |

⚠️ 田中陸は **U004**（U017 ではない）

---

## 3. 実装済みデモシナリオ

### 3-1. U003 田村美咲 — 卒業証明書フロー ✅

```
misaki → /alumni/wallet/vcs → 卒業証申請
ichiro → /university/portal/vc → 突合・発行
misaki → VC済み・ネットワーク active
```

### 3-2. U004 田中陸 — HR連携5ステップ ✅（2026-07 実装）

| ステップ | 操作者 | 内容 |
|---------|--------|------|
| ① | 田中陸 | 25年度上期までのベースラインキャリアを表示 |
| ② | 田中陸 | 「HR最新データ還元を依頼する」→ `pending` |
| ③ | 佐々木 | HRデータ還元 →「HRシステム連携・AIマスク」→ `masked` |
| ④ | 佐々木 | プレビュー確認 →「連携許諾・ウォレット還元」→ `completed` |
| ⑤ | 田中陸 | 最新キャリア（異動歴・プロジェクト・評価・表彰）が反映 |

**従業員UI:** `/enterprise/portal` = 大学ダッシュボード風の「社員ウォレット」  
（統計カード + HRステータス + キャリアウォレットセクション）

**Seed リセット:**

```bash
npm run seed:hr-link-demo
```

### 3-3. 大学ポータル ✅

- ダッシュボード / 学生管理 / VC発行 / 卒業生申請受信

### 3-4. 企業採用 ✅

- 候補者検索・ブックマーク・推薦依頼

### 3-5. 学生 ✅

- ポートフォリオ / VC / 推薦 / 共有 / 開示依頼

---

## 4. HR連携アーキテクチャ（最新）

### ステータス遷移

```
pending → masked → completed
```

### 主要ファイル

| ファイル | 役割 |
|---------|------|
| `src/lib/career/hr-link-store.ts` | DB + `.demo/hr-link-requests.json` フォールバック |
| `src/lib/career/hr-link-queries.ts` | 依頼作成・マスク・許諾・バッジ発行 |
| `src/lib/career/demo-career-payload.ts` | U004 ベースライン / フルキャリア定義 |
| `src/lib/career/queries.ts` | 表示ロジック（baseline / latest） |
| `src/components/enterprise/EnterpriseEmployeeDashboardClient.tsx` | 社員ウォレット |
| `src/components/enterprise/EnterpriseHrRequestsClient.tsx` | HRワークフローUI |
| `scripts/sql/create-hr-link-requests.sql` | テーブルDDL |
| `scripts/seed-hr-link-demo.ts` | デモ初期化 |

### API

| Method | Path | 用途 |
|--------|------|------|
| POST | `/api/wallet/[holderId]/hr-link-request` | 従業員が依頼 |
| GET | `/api/enterprise/hr-link-requests` | HR一覧 |
| POST | `/api/enterprise/hr-link-requests/[id]` | `mask` / `complete` / `issue_badge` |
| GET | `/api/enterprise/employee-dashboard` | 社員ダッシュボード |

### キャリア sync_state

| 値 | 意味 |
|----|------|
| `baseline` | 25上期末まで保有、依頼可能 |
| `update_pending` | 依頼送信済み |
| `update_processing` | AIマスク済み、許諾待ち |
| `latest` | HR連携完了・最新データ |

---

## 5. ディレクトリ構成（2026-07-11）

```
src/
├── app/
│   ├── page.tsx                    # ログイン（デモユーザー切替）
│   ├── student/wallet/             # 学生
│   ├── alumni/wallet/              # アルムナイ
│   ├── enterprise/portal/          # 企業（社員ウォレット含む）
│   ├── university/portal/          # 大学
│   ├── verify/[token]/             # 共有検証
│   └── api/                        # 49 API routes
├── components/
│   ├── student/                    # StudentShell, CareerPortfolioClient...
│   ├── alumni/
│   ├── university/
│   └── enterprise/                 # EnterpriseEmployeeDashboardClient 等
└── lib/
    ├── career/                     # HR連携・キャリア
    ├── auth/ supabase/ wallet/
    ├── university/ alumni/ enterprise/
    └── share/ endorse/ candidates/
scripts/
├── seed-auth-users.ts
├── seed-university-demo.ts
├── seed-enterprise-candidates.ts
├── seed-hr-link-demo.ts
└── sql/create-hr-link-requests.sql
```

---

## 6. 環境変数（リポジトリには含めない）

`.env.example` を `.env.local` にコピーして各自設定:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

**Git に含めないもの:** `.env.local`, `.env`, `SUPABASE_SERVICE_ROLE_KEY` の実値

---

## 7. 開発コマンド

```bash
npm install
cp .env.example .env.local    # キーを設定
npm run seed:auth             # 認証リセット
npm run seed:hr-link-demo     # HRデモ初期化
npm run dev:clean             # 開発起動（推奨）
npm run build                 # 本番ビルド
```

Windows PowerShell では `npm.cmd` を使用。

---

## 8. 既知の注意点

1. `hr_link_requests` テーブルが無い場合 → `.demo/hr-link-requests.json` にフォールバック（ローカルのみ、gitignore）
2. 複数 `npm run dev` 同時起動禁止 → `dev:clean` 使用
3. `private_message`（推薦の非公開メッセージ）は API から除外すること
4. 公開リポジトリに Supabase キーを絶対コミットしない

---

## 9. 未実装 / 準備中

- 一部ナビ項目（アルムナイ・プレミアムバッジ発行等）は `disabled: true`
- リスキル AI はモック
- 静的エクスポート不可（API Routes 依存）

---

## 10. 変更履歴（要約）

| 日付 | 内容 |
|------|------|
| 2026-07-05 | 大学ポータル・U003卒業証フロー・dev:clean |
| 2026-07-07〜11 | HR連携5ステップ・社員ウォレット・hr-link-store・seed-hr-link-demo |
| 2026-07-11 | Public GitHub リポジトリ公開・本ドキュメント作成 |
