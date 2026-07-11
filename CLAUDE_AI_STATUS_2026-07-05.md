# Ygg Wallet — Claude AI 状況報告（2026-07-05 差分）

> **プロジェクト:** `C:\Users\katta\Desktop\yggウォレット\Cursor`  
> **目的:** Cursor 側で実装・修正した内容を Claude AI へ引き継ぐための差分サマリー

---

## 1. 今回完了したデモフロー

### U003 田村美咲（アルムナイ）— 卒業証明書フルフロー ✅

```
1. misaki.tamura@ygg.example / demo1234 でログイン
2. /alumni/wallet/vcs → マイナンバー連携済み → 卒業証明書を申請
3. ichiro.yamada@ygg.example / demo1234 → /university/portal/vc?tab=alumni
   → 田村の申請を突合 → 発行
4. 田村に戻る
   → VC一覧: 修士（情報理工学）eシール付き「有効」
   → ポートフォリオ「大学時代の学び」: 修士課程が VC済み（緑バナー）
   → 修士研究・インターンは引き続き「申告」（別データ）
   → A大学ネットワーク: pending_vc → active
```

### 大学ポータル ✅

| 画面 | 状態 |
|------|------|
| `/university/portal` | ダッシュボード（SSR読込・統計 1247/834/3621/142） |
| `/university/portal/students` | 開設率67%、開設済4名/未開設3名、確認/案内送信 |
| `/university/portal/vc` | 一括発行UI + 卒業生発行（申請受信2件） |

---

## 2. 主要な修正・追加（ファイル別）

### アルムナイ / ポートフォリオ

| ファイル | 変更内容 |
|---------|---------|
| `src/lib/university/queries.ts` | U003 自己申告データ合成。VC申請中→`VC申請中`バッジ。発行後→`buildVerifiedEnrollmentFromDegreeVc()` で **VC済み** 表示 |
| `src/lib/vc/utils.ts` | `isUniversityAcademicVc()` / `shouldShowAlumniVc()` — A大学 eシール付き学歴VCのみ表示 |
| `src/lib/wallet/queries.ts` | 同一大学の学位VC重複を一覧から除外（最新1件） |
| `src/components/student/StudentPortfolioClient.tsx` | `alumni-university` variant。申告/VC申請中/VC済みバッジ。申告タグ重複表示バグ修正 |
| `src/components/alumni/AlumniPortfolioClient.tsx` | タブ「🎓 大学時代の学び（自己入力）」 |
| `src/components/alumni/AlumniVcsClient.tsx` | 卒業証明書申請モーダル・申請状態表示 |
| `src/lib/alumni/graduation-request-queries.ts` | POST 卒業証申請 → `university_vc_requests` |
| `src/lib/alumni/home-queries.ts` | U003 ヒーロー・所属タグ調整 |

### 大学ポータル

| ファイル | 変更内容 |
|---------|---------|
| `src/lib/university/students-queries.ts` | `DEMO_STUDENTS` 7名固定。`wallet_opened` はデモ定義が正。開設率 67% (834/1247) |
| `src/lib/university/dashboard-queries.ts` | 機関統計定数。卒業生申請件数 DB 参照 + フォールバック |
| `src/lib/university/alumni-request-queries.ts` | 申請受信（U003/U014）。突合・発行。重複発行ガード。発行時 `alumni_memberships` active 化 |
| `src/app/university/portal/page.tsx` | ダッシュボード SSR（`getUniversityDashboard` → client） |
| `src/components/university/UniversityStudentsClient.tsx` | 確認モーダル（公開情報）/ 案内送信 |
| `src/components/university/UniversityVcClient.tsx` | 一括発行 + 卒業生タブ UI |
| `scripts/seed-university-demo.ts` | U003 リセット、U014 追加、デモ学生 upsert、申請2件 |

### 開発環境（リブート後 CSS 404 対策）

| ファイル | 変更内容 |
|---------|---------|
| `npm run dev:clean` | ポート停止 → `.next` 削除 → dev 起動 |
| `npm run clean` | `.next` のみ削除 |
| `scripts/dev-clean.cjs` / `clean-next.cjs` / `kill-dev-ports.cjs` | 上記スクリプト |
| `next.config.mjs` | Windows dev 時 webpack キャッシュを memory に（`.next` 破損防止） |

---

## 3. U003 表示ルール（更新後）

| 状態 | ポートフォリオ「修士課程」 | 修士研究 | インターン | VC一覧（学歴） |
|------|--------------------------|---------|-----------|--------------|
| 申請前 | 申告 | 申告 | 申告 | 大学学歴VC非表示 |
| 申請中 | **VC申請中**（青） | 申告 | 申告 | 同上 |
| 発行後 | **VC済み**（緑バナー） | 申告 | 申告 | 修士（情報理工学）有効・eシール |

**3つの「申告」の意味（意図的）:** 学歴・研究・インターンは別カテゴリ。卒業証VCは学歴のみ証明。研究/インターンは別VCまたはエンドースが必要。

---

## 4. デモアカウント・コマンド

```bash
# リブート後は必ず
npm run dev:clean

# 大学デモデータ再投入
npm run seed:university-demo

# Auth（初回のみ）
npm run seed:auth
```

| ロール | Email | Password | URL |
|--------|-------|----------|-----|
| U003 田村 | misaki.tamura@ygg.example | demo1234 | /alumni/wallet |
| 大学教務 | ichiro.yamada@ygg.example | demo1234 | /university/portal |

---

## 5. DB テーブル（今回追加利用）

| テーブル | 用途 |
|---------|------|
| `university_vc_requests` | 卒業生証明書再発行申請（pending_match → matched → issued） |
| `mynumber_verifications` | U003/U014 マイナンバー突合用 |

---

## 6. 既知の制限・未着手

- `/alumni/wallet/endorse`, `/share`, `/settings` 等は ComingSoon
- 修士研究・インターンを「申告」→「VC済み」にするフローは未実装（卒業証VCとは別）
- DB に重複学位VCが残っていても **表示は1件に dedupe**（物理削除は未実施）
- `CLAUDE_HANDOFF.md` §16 の「大学ポータル未実装」は ** outdated ** — 実装済み

---

## 7. トラブルシューティング（追記）

| 症状 | 対処 |
|------|------|
| ログイン画面が unstyled（HTMLのみ） | `npm run dev:clean` + ブラウザ Ctrl+Shift+R |
| ダッシュボード読み込み失敗 | 同上。portal/page.tsx は SSR 化済み |
| 発行後もポートフォリオが申告のまま | 修正済み（`buildVerifiedEnrollmentFromDegreeVc`）。再読込 |

---

## 8. Claude AI への依頼例

> 上記差分を前提に、次は ○○ を実装・調整してください。  
> 参考 HTML: `v0作成/design-ygg-wallet-uiバージョンアップ版_CaludAI修正版（アルムナイ）.html`  
> 仕様: `Downloads/ygg_cursor_instructions.md`

---

*Generated: 2026-07-05 — Cursor session 差分*
