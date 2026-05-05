-- THE WATCHER — Local Postgres schema
-- Run with: psql -U postgres -d the_watcher -f db/schema.sql
-- Create the database first if needed: createdb the_watcher

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS reviewers (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email            TEXT UNIQUE NOT NULL,
  name             TEXT NOT NULL,
  openalex_id      TEXT,
  orcid            TEXT,
  institution      TEXT,
  primary_field    TEXT,
  public_key       TEXT,
  wallet_address   TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS credentials (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credential_id     TEXT UNIQUE NOT NULL,
  reviewer_id       UUID REFERENCES reviewers(id) ON DELETE CASCADE,
  publisher_id      TEXT NOT NULL,
  journal_id        TEXT NOT NULL,
  field             TEXT NOT NULL,
  quality           TEXT CHECK (quality IN ('high', 'acceptable', 'poor')) NOT NULL,
  turnaround_days   INTEGER,
  issued_at         TIMESTAMPTZ NOT NULL,
  signature         TEXT NOT NULL,
  content_hash      TEXT NOT NULL,
  tx_hash           TEXT,
  is_revoked        BOOLEAN DEFAULT FALSE,
  revocation_reason TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS verifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_email  TEXT NOT NULL,
  reviewer_name   TEXT,
  author_name     TEXT,
  journal_id      TEXT,
  paper_title     TEXT,
  risk_score      INTEGER,
  risk_level      TEXT,
  recommendation  TEXT,
  flags           JSONB,
  claude_analysis JSONB,
  data_sources    JSONB,
  processing_ms   INTEGER,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fraud_flags (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_email  TEXT NOT NULL,
  flag_type       TEXT NOT NULL,
  description     TEXT,
  publisher_id    TEXT,
  is_confirmed    BOOLEAN DEFAULT FALSE,
  flagged_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_credentials_reviewer  ON credentials(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_credentials_publisher ON credentials(publisher_id);
CREATE INDEX IF NOT EXISTS idx_credentials_hash      ON credentials(content_hash);
CREATE INDEX IF NOT EXISTS idx_verifications_email   ON verifications(reviewer_email);
CREATE INDEX IF NOT EXISTS idx_verifications_created ON verifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fraud_flags_email     ON fraud_flags(reviewer_email);
