CREATE TABLE IF NOT EXISTS subscriptions (
 id TEXT PRIMARY KEY, endpoint TEXT UNIQUE NOT NULL,
 data TEXT NOT NULL, expires INTEGER NOT NULL,
 last_slot TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS subscriptions_expiry ON subscriptions(expires);
