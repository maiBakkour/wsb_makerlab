-- =============================================================================
-- SWB AI Maker Lab projects, database schema
-- Same conventions as the SWB AI website schema: UUID keys from pgcrypto,
-- every statement idempotent, applied by the API itself on every start
-- (src/db/schema.js), so there is no migration to remember.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- keep updated_at honest
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Key/value settings. The schema applier records when it last ran here.
CREATE TABLE IF NOT EXISTS settings (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  is_public  BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- users: staff accounts (review contributions, upload files). Same columns and
-- role ladder as the SWB AI website's `users`, so the two merge as one table.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  full_name     TEXT,
  role          TEXT NOT NULL DEFAULT 'viewer'
                CHECK (role IN ('super_admin', 'admin', 'editor', 'viewer')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_key ON users (lower(email));

DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =============================================================================
-- Maker Lab projects: the open project platform under /makerlab.
--
-- Every project is documented AND is a learning path: its stages, parts,
-- files, references, skills and errors are rows of `lab_project_items`, each
-- with a stable `key` (stage-1, part-3, file-2, skill-4, issue-1…). Those keys
-- are what a skill's "where you use it", an issue's stage and a thread's issue
-- point at, and what the site's `?focus=` links open, so a key never changes
-- once published. The item's own fields live in `data`, validated per kind by
-- the API (routes/labProjects.routes.js), which keeps one table instead of six
-- for content that is always read whole, per project.
--
-- The chain the platform is built around:
--   problem → proposed fix → contribution → review → new version → skill guide
-- `lab_contributions` is the middle of it: anyone submits, staff accept or
-- decline, and an accepted question, error or fix is published as a
-- `lab_threads` row in the project's community.
-- =============================================================================

-- People, defined once and referenced by `handle` from projects and threads.
-- `customer_id` is where a member's public profile will join a site account.
CREATE TABLE IF NOT EXISTS lab_members (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  handle      TEXT NOT NULL UNIQUE CHECK (handle ~ '^[a-z0-9][a-z0-9_-]{0,40}$'),
  name        TEXT NOT NULL,
  bio         TEXT NOT NULL DEFAULT '',
  skills      JSONB NOT NULL DEFAULT '[]',
  links       JSONB NOT NULL DEFAULT '[]',
  -- A site account, once members get profiles. A foreign key to `customers`
  -- when this merges into the SWB AI backend, which has that table.
  customer_id UUID,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lab_projects (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug         TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  name         TEXT NOT NULL,
  summary      TEXT NOT NULL DEFAULT '',
  status       TEXT NOT NULL DEFAULT 'idea'
               CHECK (status IN ('idea', 'researching', 'prototype', 'in-progress', 'completed', 'paused')),
  field        TEXT NOT NULL DEFAULT '',
  -- Built in the SWB AI lab (shows the company mark) or published by the community.
  is_lab       BOOLEAN NOT NULL DEFAULT TRUE,
  owner_name   TEXT,
  -- Inline SVG artwork until real photos exist; written by staff only.
  art          TEXT,
  -- The identity card (duration, tools, licence…) and the Specification tab.
  info         JSONB NOT NULL DEFAULT '{}',
  spec         JSONB NOT NULL DEFAULT '{}',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  position     INT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lab_projects_list_idx ON lab_projects (is_published, position, name);

CREATE TABLE IF NOT EXISTS lab_project_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID NOT NULL REFERENCES lab_projects(id) ON DELETE CASCADE,
  key         TEXT NOT NULL CHECK (key ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  kind        TEXT NOT NULL CHECK (kind IN ('stage', 'part', 'file', 'ref', 'skill', 'issue')),
  position    INT NOT NULL DEFAULT 0,
  data        JSONB NOT NULL DEFAULT '{}',
  -- The uploaded file of a `file` item, under UPLOAD_DIR/lab/<slug>/.
  file_path   TEXT,
  file_name   TEXT,
  file_bytes  BIGINT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, key)
);

CREATE INDEX IF NOT EXISTS lab_project_items_order_idx ON lab_project_items (project_id, kind, position);

CREATE TABLE IF NOT EXISTS lab_project_team (
  project_id  UUID NOT NULL REFERENCES lab_projects(id) ON DELETE CASCADE,
  member_id   UUID NOT NULL REFERENCES lab_members(id) ON DELETE CASCADE,
  role        TEXT NOT NULL DEFAULT '',
  gained      JSONB NOT NULL DEFAULT '[]',
  contrib     JSONB NOT NULL DEFAULT '[]',
  position    INT NOT NULL DEFAULT 0,
  PRIMARY KEY (project_id, member_id)
);

CREATE TABLE IF NOT EXISTS lab_threads (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES lab_projects(id) ON DELETE CASCADE,
  key             TEXT NOT NULL CHECK (key ~ '^[a-z0-9][a-z0-9-]{0,60}$'),
  type            TEXT NOT NULL CHECK (type IN ('question', 'issue', 'solution', 'consultation', 'tip')),
  title           TEXT NOT NULL,
  body            TEXT NOT NULL DEFAULT '',
  -- A member handle, or a visitor's display name.
  author          TEXT NOT NULL,
  status          TEXT CHECK (status IN ('open', 'solved')),
  issue_key       TEXT,
  replies         JSONB NOT NULL DEFAULT '[]',
  is_published    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, key)
);

CREATE TABLE IF NOT EXISTS lab_contributions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID NOT NULL REFERENCES lab_projects(id) ON DELETE CASCADE,
  kind          TEXT NOT NULL CHECK (kind IN ('question', 'issue', 'solution', 'edit', 'file')),
  -- The item it is about (stage-5, file-2…), or null for the whole project.
  item_key      TEXT,
  title         TEXT NOT NULL,
  body          TEXT NOT NULL,
  contact_name  TEXT,
  status        TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'accepted', 'declined')),
  admin_note    TEXT,
  -- Set when an accepted question / error / fix was published to the community.
  thread_id     UUID REFERENCES lab_threads(id) ON DELETE SET NULL,
  reviewed_by   UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at   TIMESTAMPTZ,
  viewed_at     TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lab_contributions_status_idx ON lab_contributions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS lab_contributions_project_idx ON lab_contributions (project_id, created_at DESC);

DROP TRIGGER IF EXISTS lab_members_set_updated_at ON lab_members;
CREATE TRIGGER lab_members_set_updated_at BEFORE UPDATE ON lab_members
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS lab_project_items_set_updated_at ON lab_project_items;
CREATE TRIGGER lab_project_items_set_updated_at BEFORE UPDATE ON lab_project_items
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS lab_threads_set_updated_at ON lab_threads;
CREATE TRIGGER lab_threads_set_updated_at BEFORE UPDATE ON lab_threads
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS lab_contributions_set_updated_at ON lab_contributions;
CREATE TRIGGER lab_contributions_set_updated_at BEFORE UPDATE ON lab_contributions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
-- `lab_projects.updated_at` is deliberately NOT a trigger: it is the date the
-- site shows as "last updated", so the API moves it when content changes
-- (an item, a file, an accepted contribution), not on every flag flip.

-- ===========================================================================
-- Site accounts and the Bassma card
-- ===========================================================================
-- The community is for members, and a member is an SWB AI site account: the
-- same `customers` table, the same columns, the same tokens as the SWB AI
-- backend. On that server this statement finds the table already there and
-- does nothing; standing alone, it creates the part of it this app uses.
CREATE TABLE IF NOT EXISTS customers (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email             TEXT NOT NULL,
  password_hash     TEXT NOT NULL,
  full_name         TEXT NOT NULL,
  whatsapp          TEXT NOT NULL,
  email_verified_at TIMESTAMPTZ,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  blocked_reason    TEXT,
  last_login_at     TIMESTAMPTZ,
  last_seen_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS customers_email_lower_key ON customers (lower(email));

-- One Bassma card per member, replaced when they take the survey again.
--   answers  the survey's raw answers, the data the card is drawn from
--   html/css the card exactly as the survey drew it, shown on the profile
CREATE TABLE IF NOT EXISTS lab_cards (
  customer_id  UUID PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
  arch         TEXT NOT NULL,
  answers      JSONB NOT NULL DEFAULT '{}'::jsonb,
  card_html    TEXT NOT NULL,
  card_css     TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS lab_cards_set_updated_at ON lab_cards;
CREATE TRIGGER lab_cards_set_updated_at BEFORE UPDATE ON lab_cards
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Who sent a contribution, now that sending one needs an account.
ALTER TABLE lab_contributions ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id) ON DELETE SET NULL;
