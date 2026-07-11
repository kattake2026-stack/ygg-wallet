# Public リポジトリ — セキュリティガイド

> https://github.com/kattake2026-stack/ygg-wallet

---

## Git に含めてよいもの ✅

- ソースコード（`src/`, `scripts/`）
- ドキュメント（`*.md`）
- `.env.example`（プレースホルダーのみ）
- `package.json`, `tsconfig.json`, `tailwind.config.ts` 等
- `scripts/sql/create-hr-link-requests.sql`

---

## Git に含めてはいけないもの ❌

| ファイル / 情報 | 理由 |
|----------------|------|
| `.env.local` | 実際の Supabase キー |
| `.env` | 同上 |
| `SUPABASE_SERVICE_ROLE_KEY` | **管理者権限** — 漏洩すると DB 全操作可能 |
| `node_modules/` | サイズ・再生成可能 |
| `.next/` | ビルド成果物（env が焼き込まれる場合あり） |
| `.demo/` | ローカル HR 依頼データ |
| `.cursor/` | ローカル IDE 設定 |
| `exports/` | エクスポート成果物 |

`.gitignore` で上記は除外済み。

---

## キーの扱い

| 変数 | 公開可否 | 説明 |
|------|---------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | △ | プロジェクト URL。ドキュメントではプレースホルダー推奨 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | △ | クライアント用。RLS で保護されるが、リポジトリには載せない |
| `SUPABASE_SERVICE_ROLE_KEY` | **絶対NG** | サーバー専用。seed もローカルのみ |

---

## デモ用アカウント

リポジトリに含まれる `demo1234` 等は **デモ専用の架空アカウント**（`@ygg.example`）。  
本番データ・実個人情報は含まれない。

---

## Claude AI 利用時

Claude にリポジトリ URL を渡す場合、**service_role キーは別途（口頭・社内 Wiki）で共有**し、  
コードリポジトリには置かないこと。
