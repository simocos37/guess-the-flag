CREATE TABLE IF NOT EXISTS visits (
 visitor_id TEXT NOT NULL, day TEXT NOT NULL, country TEXT NOT NULL, device TEXT NOT NULL,
 PRIMARY KEY (visitor_id, day)
);
CREATE INDEX IF NOT EXISTS visits_day ON visits(day);
CREATE TABLE IF NOT EXISTS games (
 match_id TEXT PRIMARY KEY, started_at INTEGER NOT NULL, mode TEXT NOT NULL, format TEXT NOT NULL,
 length INTEGER NOT NULL, completed_at INTEGER, duration_ms INTEGER
);
CREATE INDEX IF NOT EXISTS games_started ON games(started_at);
CREATE TABLE IF NOT EXISTS page_opens (
 day TEXT NOT NULL, country TEXT NOT NULL, device TEXT NOT NULL, total INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY (day,country,device)
);
