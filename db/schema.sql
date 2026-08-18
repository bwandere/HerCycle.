-- HerCycle database schema (Postgres / Neon)

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  fullName      VARCHAR(150) NOT NULL,  -- unquoted on purpose, see note at bottom of file
  username      VARCHAR(50)  NOT NULL UNIQUE,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password      VARCHAR(255) NOT NULL,   -- bcrypt hash, never plaintext
  role          VARCHAR(20)  NOT NULL DEFAULT 'user',  -- 'user' | 'admin'
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cycle_tracker (
  id                 SERIAL PRIMARY KEY,
  user_id            INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period_start_date  DATE NOT NULL,
  cycle_length       INTEGER NOT NULL DEFAULT 28,
  period_duration    INTEGER NOT NULL DEFAULT 5,
  period_end_date    DATE,
  next_period_date   DATE,
  ovulation_date     DATE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS one_time_donations (
  id                 SERIAL PRIMARY KEY,
  user_id            INTEGER REFERENCES users(id) ON DELETE SET NULL,  -- nullable: anonymous donations allowed
  amount             NUMERIC(10, 2) NOT NULL,
  phone              VARCHAR(20) NOT NULL,
  transaction_ref    VARCHAR(100),
  status             VARCHAR(20) NOT NULL DEFAULT 'pending',  -- 'pending' | 'completed' | 'failed'
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS monthly_subscriptions (
  id                 SERIAL PRIMARY KEY,
  user_id            INTEGER REFERENCES users(id) ON DELETE SET NULL,
  tier               VARCHAR(20) NOT NULL,  -- 'bronze' | 'silver' | 'gold'
  amount             NUMERIC(10, 2) NOT NULL,
  phone              VARCHAR(20) NOT NULL,
  transaction_ref    VARCHAR(100),
  status             VARCHAR(20) NOT NULL DEFAULT 'pending',  -- 'pending' | 'active' | 'failed' | 'cancelled'
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for the lookups 
CREATE INDEX IF NOT EXISTS idx_cycle_tracker_user_id ON cycle_tracker(user_id);
CREATE INDEX IF NOT EXISTS idx_donations_status ON one_time_donations(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON monthly_subscriptions(status);

--hardcoding admin details
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';