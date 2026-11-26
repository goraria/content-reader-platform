-- Additive Reader domain migration. Auth tables and existing rows are preserved.
ALTER TABLE story ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES "user"(id) ON DELETE SET NULL;
ALTER TABLE story ADD COLUMN IF NOT EXISTS publishing_state text NOT NULL DEFAULT 'draft' CHECK(publishing_state IN ('draft','published','hidden','removed'));
ALTER TABLE story ADD COLUMN IF NOT EXISTS rights_status text NOT NULL DEFAULT 'unknown' CHECK(rights_status IN ('unknown','owned','licensed','permission','public_domain'));
ALTER TABLE story ADD COLUMN IF NOT EXISTS rights_statement text NOT NULL DEFAULT '';
ALTER TABLE story ADD COLUMN IF NOT EXISTS source_url text;
ALTER TABLE story ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;
ALTER TABLE story ADD COLUMN IF NOT EXISTS cover_asset_id uuid;
ALTER TABLE contributor ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES "user"(id) ON DELETE SET NULL;
ALTER TABLE edition ADD COLUMN IF NOT EXISTS translation_group_id uuid REFERENCES contributor(id) ON DELETE SET NULL;
ALTER TABLE chapter ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;
ALTER TABLE chapter ADD COLUMN IF NOT EXISTS created_by_user_id uuid REFERENCES "user"(id) ON DELETE SET NULL;
ALTER TABLE chapter ADD COLUMN IF NOT EXISTS reviewed_by_user_id uuid REFERENCES "user"(id) ON DELETE SET NULL;
ALTER TABLE chapter ADD COLUMN IF NOT EXISTS review_requested boolean NOT NULL DEFAULT false;
ALTER TABLE chapter ADD COLUMN IF NOT EXISTS source_note text NOT NULL DEFAULT '';
ALTER TABLE chapter_page ADD COLUMN IF NOT EXISTS media_asset_id uuid;
ALTER TABLE reading_progress ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;
ALTER TABLE reading_progress ADD COLUMN IF NOT EXISTS in_library boolean NOT NULL DEFAULT false;
ALTER TABLE reading_progress ADD COLUMN IF NOT EXISTS position_anchor text;
ALTER TABLE reader_preference ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;
CREATE UNIQUE INDEX IF NOT EXISTS reader_chapter_number_key ON chapter(edition_id,number);
CREATE INDEX IF NOT EXISTS reader_story_public_idx ON story(publishing_state,published_at,id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS reader_page_asset_idx ON chapter_page(media_asset_id);
CREATE TABLE IF NOT EXISTS reader_editor(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),story_id uuid NOT NULL REFERENCES story(id) ON DELETE CASCADE,
 user_id uuid REFERENCES "user"(id) ON DELETE CASCADE,group_id uuid REFERENCES contributor(id) ON DELETE CASCADE,
 role text NOT NULL CHECK(role IN ('editor','reviewer')),language_code text NOT NULL DEFAULT '*',
 created_at timestamptz NOT NULL DEFAULT now(),CHECK((user_id IS NULL)<>(group_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS reader_editor_user_key ON reader_editor(story_id,user_id,language_code) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS reader_editor_group_key ON reader_editor(story_id,group_id,language_code) WHERE group_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS reader_group_member(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),group_id uuid NOT NULL REFERENCES contributor(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,role text NOT NULL CHECK(role IN ('owner','manager','translator','reviewer')),
 created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(group_id,user_id)
);
CREATE TABLE IF NOT EXISTS reader_outbox(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),resource_type text NOT NULL CHECK(resource_type IN ('story','chapter')),
 resource_id uuid NOT NULL,actor_id uuid REFERENCES "user"(id) ON DELETE SET NULL,event_type text NOT NULL,
 revision integer NOT NULL,stage text NOT NULL DEFAULT 'insight',notification_cursor uuid,
 status text NOT NULL DEFAULT 'pending',attempts integer NOT NULL DEFAULT 0,
 available_at timestamptz NOT NULL DEFAULT now(),lease_token uuid,lease_until timestamptz,
 last_error text,created_at timestamptz NOT NULL DEFAULT now(),completed_at timestamptz,
 UNIQUE(resource_type,resource_id,revision,event_type)
);
CREATE INDEX IF NOT EXISTS reader_outbox_ready_idx ON reader_outbox(status,available_at);
