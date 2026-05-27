
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ASHA Workers (healthcare community workers)
CREATE TABLE asha_workers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  village TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Mothers (patients)
CREATE TABLE mothers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'Unknown',
  phone TEXT UNIQUE NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  pregnancy_week INTEGER,
  due_date DATE,
  risk_level TEXT NOT NULL DEFAULT 'LOW' CHECK (risk_level IN ('LOW', 'WATCH', 'HIGH', 'CRITICAL')),
  latest_summary TEXT,
  latest_ppd_score INTEGER DEFAULT 0,
  asha_worker_id UUID REFERENCES asha_workers(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- PPD scores over time
CREATE TABLE ppd_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mother_id UUID NOT NULL REFERENCES mothers(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 10),
  risk_level TEXT NOT NULL DEFAULT 'LOW' CHECK (risk_level IN ('LOW', 'WATCH', 'HIGH', 'CRITICAL')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Conversation history
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mother_id UUID NOT NULL REFERENCES mothers(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Alerts for ASHA workers
CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mother_id UUID NOT NULL REFERENCES mothers(id) ON DELETE CASCADE,
  asha_worker_id UUID REFERENCES asha_workers(id),
  risk_level TEXT NOT NULL DEFAULT 'HIGH' CHECK (risk_level IN ('HIGH', 'CRITICAL')),
  summary TEXT NOT NULL,
  is_reviewed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_mothers_asha_worker ON mothers(asha_worker_id);
CREATE INDEX idx_mothers_risk_level ON mothers(risk_level);
CREATE INDEX idx_ppd_scores_mother_id ON ppd_scores(mother_id);
CREATE INDEX idx_conversations_mother_id ON conversations(mother_id);
CREATE INDEX idx_alerts_asha_worker_id ON alerts(asha_worker_id);
CREATE INDEX idx_alerts_created_at ON alerts(created_at DESC);
CREATE INDEX idx_conversations_created_at ON conversations(created_at DESC);

-- Auto-update updated_at for mothers
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER mothers_updated_at
  BEFORE UPDATE ON mothers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Enable Realtime for alerts
ALTER PUBLICATION supabase_realtime ADD TABLE alerts;

-- RLS Policies
ALTER TABLE asha_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE mothers ENABLE ROW LEVEL SECURITY;
ALTER TABLE ppd_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;

-- All tables open for authenticated reads (Edge Functions handle writes with service key)
CREATE POLICY "asha_workers_select" ON asha_workers FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "mothers_select" ON mothers FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "ppd_scores_select" ON ppd_scores FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "conversations_select" ON conversations FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "alerts_select" ON alerts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "alerts_update" ON alerts FOR UPDATE TO anon, authenticated USING (true);
