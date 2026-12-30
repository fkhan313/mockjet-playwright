CREATE TABLE users (
  email TEXT PRIMARY KEY NOT NULL CHECK (email = lower(email)),
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'locked')),
  tier TEXT NOT NULL CHECK (tier IN ('basic', 'silver', 'gold')),
  phone TEXT NOT NULL DEFAULT '',
  dob TEXT NOT NULL DEFAULT '',
  passport TEXT NOT NULL DEFAULT '',
  payment TEXT CHECK (payment IS NULL OR json_valid(payment)),
  test_run TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX users_test_run_idx ON users (test_run) WHERE test_run IS NOT NULL;

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL REFERENCES users(email) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_email_idx ON sessions (email);
CREATE INDEX sessions_expiry_idx ON sessions (expires_at);

CREATE TABLE bookings (
  code TEXT PRIMARY KEY NOT NULL CHECK (length(code) = 6 AND code NOT GLOB '*[^A-Z0-9]*'),
  email TEXT REFERENCES users(email) ON DELETE CASCADE,
  test_run TEXT,
  booked_at TEXT NOT NULL,
  data TEXT NOT NULL CHECK (json_valid(data)),
  version INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX bookings_email_idx ON bookings (email, booked_at DESC);
CREATE INDEX bookings_test_run_idx ON bookings (test_run) WHERE test_run IS NOT NULL;
