-- Every website form entry. notify_status says what happened to the email:
-- sent, not_configured, failed_<reason>, held_hourly_cap, or spam (saved, never emailed).
CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  received_at TEXT NOT NULL,
  form TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  member TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '{}',
  notify_status TEXT NOT NULL DEFAULT 'pending'
);
CREATE INDEX IF NOT EXISTS inquiries_received ON inquiries (received_at);
