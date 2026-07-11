# Ygg Wallet — データベーススキーマ概要

> Supabase PostgreSQL。完全な DDL は Supabase プロジェクト側に存在。  
> リポジトリ内 DDL: `scripts/sql/create-hr-link-requests.sql` のみ

---

## ER 図（概念）

```
wallet_holders（中心）
  ├── auth_accounts → account_roles → organizations
  ├── affiliations / academic_enrollments → academic_terms → courses
  ├── verifiable_credentials → vc_skill_tags / vc_free_tags
  ├── career_records → career_projects / career_evaluations / career_awards
  ├── hr_link_requests
  ├── share_configs → share_access_logs / disclosure_requests
  ├── endorse_requests
  ├── notifications
  ├── candidate_scores / candidate_bookmarks / candidate_contacts
  ├── university_vc_requests / mynumber_verifications
  └── alumni_memberships → alumni_networks / alumni_events
```

---

## テーブル一覧（38 + Supabase Auth）

### 認証・ユーザー

| テーブル | 主要カラム | 用途 |
|---------|-----------|------|
| `wallet_holders` | id(U001…), name, department, position, metadata | 人物マスタ |
| `auth_accounts` | email, holder_id, supabase_auth_id, password_hash | ログイン紐付け |
| `account_roles` | account_id, org_id, role | ロール |
| `organizations` | id(ORG-GHI等), name, type | 組織 |

### 学歴

| テーブル | 用途 |
|---------|------|
| `affiliations` | 所属履歴 |
| `academic_enrollments` | 学籍・履修プログラム |
| `academic_terms` | 学期 |
| `courses` | 科目 |

### VC

| テーブル | 用途 |
|---------|------|
| `verifiable_credentials` | VC本体（degree/skill/endorsement/badge） |
| `vc_skill_tags` | VC×スキルタグ |
| `vc_free_tags` | 自由タグ |
| `skill_tags` | タグマスタ |
| `vc_verification_log` | 共有URL検証ログ |
| `vc_revocation_log` | 失効ログ |

### キャリア・HR連携

| テーブル | 用途 |
|---------|------|
| `career_records` | 職歴（hr_link_status: baseline/linked） |
| `career_projects` | プロジェクト |
| `career_evaluations` | 期末評価（ai_masked） |
| `career_awards` | 表彰（vc_issued, vc_id） |
| `hr_link_requests` | HR還元依頼（pending/masked/completed） |

### 共有

| テーブル | 用途 |
|---------|------|
| `share_configs` | 共有URL・開示項目 |
| `share_access_logs` | 閲覧ログ |
| `share_config_history` | 設定履歴 |
| `disclosure_requests` | 追加開示依頼 |

### 推薦・企業

| テーブル | 用途 |
|---------|------|
| `endorse_requests` | 推薦依頼 |
| `candidate_scores` | 候補者スコア集計 |
| `candidate_bookmarks` | ブックマーク |
| `candidate_contacts` | 接触履歴 |

### 大学

| テーブル | 用途 |
|---------|------|
| `university_vc_requests` | VC発行依頼 |
| `mynumber_verifications` | マイナンバー突合 |
| `name_change_history` | 氏名変更履歴 |

### アルムナイ

| テーブル | 用途 |
|---------|------|
| `alumni_networks` | ネットワーク定義 |
| `alumni_memberships` | メンバーシップ |
| `alumni_events` | イベント |
| `alumni_event_registrations` | 申込 |
| `alumni_contacts` | コンタクト履歴 |

### 共通

| テーブル | 用途 |
|---------|------|
| `notifications` | 通知 |
| `notification_settings` | 通知設定 |
| `audit_logs` | 監査ログ |

---

## hr_link_requests DDL

```sql
-- scripts/sql/create-hr-link-requests.sql
CREATE TABLE hr_link_requests (
  id UUID PRIMARY KEY,
  holder_id TEXT REFERENCES wallet_holders(id),
  org_id TEXT NOT NULL,
  requester_holder_id TEXT REFERENCES wallet_holders(id),
  status TEXT CHECK (status IN ('pending','masked','completed','rejected')),
  requested_at TIMESTAMPTZ,
  masked_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  processed_by_holder_id TEXT,
  badge_vc_id TEXT,
  notes TEXT
);
```

テーブル未作成時: `src/lib/career/hr-link-store.ts` が `.demo/hr-link-requests.json` にフォールバック（gitignore）

---

## デモ用固定 ID

| ID | 名前 / 組織 |
|----|------------|
| U003 | 田村美咲（アルムナイ） |
| U004 | 田中陸（従業員） |
| U006 | 佐々木恵（人事） |
| ORG-GHI | 株式会社GHI |
| ORG-A-UNIV | A大学（大学ポータル） |
