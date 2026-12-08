-- stajyer.app analytics (D1 "stajyer-analytics"). No cookies, no IPs: `vid` is a daily-rotating
-- salted hash (same visitor counts once per day, can't be followed across days).
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,          -- unix ms
  day TEXT NOT NULL,            -- YYYY-MM-DD (UTC)
  kind TEXT NOT NULL,           -- view | download | star | github | ...
  path TEXT,
  detail TEXT,                  -- where it happened (e.g. "menubar", "download")
  ref TEXT,                     -- referrer host, or utm_source / ?ref
  country TEXT,
  lang TEXT,
  device TEXT,                  -- desktop | mobile | tablet
  browser TEXT,
  os TEXT,
  vid TEXT
);
CREATE INDEX IF NOT EXISTS events_day_kind ON events (day, kind);
