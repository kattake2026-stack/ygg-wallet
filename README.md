# Ygg Wallet / Career Trust OS

Next.js 14 + TypeScript + Tailwind CSS + Supabase のデモアプリ（学生 / アルムナイ / 企業 / 大学ポータル）。

**Public リポジトリ:** https://github.com/kattake2026-stack/ygg-wallet

> **Claude AI 向け:** このリポジトリを参照する場合は、まず下記ドキュメントを読んでください。

| 優先度 | ファイル | 内容 |
|--------|---------|------|
| 1 | [CLAUDE_HANDOFF.md](./CLAUDE_HANDOFF.md) | 全体仕様・API・DB・認証・デモアカウント |
| 2 | [CLAUDE_AI_STATUS_2026-07-11.md](./CLAUDE_AI_STATUS_2026-07-11.md) | **最新**の実装状況・HR連携・デモフロー |
| 3 | [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) | DBテーブル一覧 |
| 4 | [PUBLIC_REPO_SECURITY.md](./PUBLIC_REPO_SECURITY.md) | 公開リポジトリのセキュリティ注意 |
| 5 | [src/components/](./src/components/) | UI コンポーネント |
| 6 | [src/app/](./src/app/) | App Router ページ |

---

## クイックスタート

```bash
git clone https://github.com/kattake2026-stack/ygg-wallet.git
cd ygg-wallet
npm install
cp .env.example .env.local   # Supabase キーを設定（各自の環境）
npm run seed:auth            # 初回のみ
npm run dev:clean            # 開発起動（リブート後はこちら推奨）
```

---

## デモアカウント（パスワード共通: `demo1234`）

| ロール | Email | URL |
|--------|-------|-----|
| 学生 | aoi.tanaka@ygg.example | /student/wallet |
| アルムナイ | misaki.tamura@ygg.example | /alumni/wallet |
| 従業員（田中陸） | riku.tanaka@ygg.example | /enterprise/portal |
| 人事（佐々木） | megumi.sasaki@ygg.example | /enterprise/portal/hr-requests |
| 採用HR | yusuke.sato@ygg.example | /enterprise/portal |
| 大学 | ichiro.yamada@ygg.example | /university/portal |

---

## Seed スクリプト

```bash
npm run seed:auth
npm run seed:university-demo
npm run seed:enterprise-candidates
npm run seed:hr-link-demo      # HR連携デモ（田中陸 U004）
```

---

## セキュリティ

- **`.env.local` は Git に含めない**（`.gitignore` 済み）
- `SUPABASE_SERVICE_ROLE_KEY` はサーバー・seed のみ。公開リポジトリに絶対コミットしない
- 詳細: [PUBLIC_REPO_SECURITY.md](./PUBLIC_REPO_SECURITY.md)

---

## Claude AI への URL 指定例

```
# リポジトリ
https://github.com/kattake2026-stack/ygg-wallet

# ドキュメント（raw・推奨）
https://raw.githubusercontent.com/kattake2026-stack/ygg-wallet/main/CLAUDE_HANDOFF.md
https://raw.githubusercontent.com/kattake2026-stack/ygg-wallet/main/CLAUDE_AI_STATUS_2026-07-11.md
https://raw.githubusercontent.com/kattake2026-stack/ygg-wallet/main/DATABASE_SCHEMA.md
```

**プロンプト例:**

```
https://github.com/kattake2026-stack/ygg-wallet のコードを参照してください。
まず CLAUDE_HANDOFF.md と CLAUDE_AI_STATUS_2026-07-11.md を読み、
UI 変更時は src/components/ の既存コンポーネントを再利用してください。
```

---

## ライセンス

Public demo repository — デモ・評価用途
