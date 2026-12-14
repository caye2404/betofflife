-- expires is a UTC timestamp in milliseconds or -1 for explicit ongoing consent.
CREATE TABLE IF NOT EXISTS subscriptions (
 id TEXT PRIMARY KEY, endpoint TEXT UNIQUE NOT NULL,
 data TEXT NOT NULL, expires INTEGER NOT NULL,
 last_slot TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS subscriptions_expiry ON subscriptions(expires);

CREATE TABLE IF NOT EXISTS push_limits (
 bucket TEXT PRIMARY KEY, until_ms INTEGER NOT NULL, attempts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS push_limits_expiry ON push_limits(until_ms);
