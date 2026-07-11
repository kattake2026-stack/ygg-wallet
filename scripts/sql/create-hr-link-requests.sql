-- HR連携依頼テーブル（Supabase SQL Editor で実行）
CREATE TABLE IF NOT EXISTS hr_link_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  holder_id TEXT NOT NULL REFERENCES wallet_holders(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL,
  requester_holder_id TEXT NOT NULL REFERENCES wallet_holders(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'masked', 'completed', 'rejected')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  masked_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  processed_by_holder_id TEXT REFERENCES wallet_holders(id) ON DELETE SET NULL,
  badge_vc_id TEXT,
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_hr_link_requests_org_status
  ON hr_link_requests (org_id, status);

CREATE INDEX IF NOT EXISTS idx_hr_link_requests_holder
  ON hr_link_requests (holder_id, status);
