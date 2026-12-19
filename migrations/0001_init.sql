CREATE TABLE IF NOT EXISTS slides (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'uploaded',
  hidden INTEGER NOT NULL DEFAULT 0,
  url TEXT,
  storage_path TEXT,
  data_url TEXT
);
