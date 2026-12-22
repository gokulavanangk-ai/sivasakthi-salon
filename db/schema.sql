CREATE TABLE IF NOT EXISTS salon_content (
  id integer PRIMARY KEY CHECK (id = 1),
  document jsonb NOT NULL,
  version integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS salon_sessions (
  token_hash text PRIMARY KEY,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS salon_rate_limits (
  key text PRIMARY KEY,
  attempts integer NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS salon_uploads (
  id uuid PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('hero', 'gallery', 'service', 'style')),
  stage_path text UNIQUE NOT NULL,
  claimed_mime text NOT NULL,
  original_size integer NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '20 minutes',
  status text NOT NULL DEFAULT 'pending',
  public_url text,
  public_path text,
  width integer,
  height integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS salon_upload_status ON salon_uploads (status, expires_at);
