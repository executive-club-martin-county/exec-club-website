-- Every website form entry. notify_status says what happened to the email:
-- sent, not_configured, failed_<reason>, held (over the hourly limit), or spam (saved, never emailed).
-- client is a short fingerprint used only for the hourly limit; it is erased after about an hour.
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
  notify_status TEXT NOT NULL DEFAULT 'pending',
  client TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS inquiries_received ON inquiries (received_at);
