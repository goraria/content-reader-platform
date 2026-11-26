CREATE TYPE "public"."chapter_content_type_enum" AS ENUM('images', 'text', 'mixed');--> statement-breakpoint
CREATE TYPE "public"."chapter_status_enum" AS ENUM('draft', 'scheduled', 'published', 'hidden', 'removed');--> statement-breakpoint
CREATE TYPE "public"."content_format_enum" AS ENUM('plain_text', 'markdown', 'html', 'json');--> statement-breakpoint
CREATE TYPE "public"."content_rating_enum" AS ENUM('everyone', 'teen', 'mature', 'adult');--> statement-breakpoint
CREATE TYPE "public"."contributor_kind_enum" AS ENUM('person', 'group');--> statement-breakpoint
CREATE TYPE "public"."contributor_role_enum" AS ENUM('author', 'artist', 'writer', 'translator', 'editor', 'letterer');--> statement-breakpoint
CREATE TYPE "public"."edition_type_enum" AS ENUM('original', 'official', 'fan_translation');--> statement-breakpoint
CREATE TYPE "public"."publication_status_enum" AS ENUM('draft', 'ongoing', 'completed', 'hiatus', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."reading_direction_enum" AS ENUM('left_to_right', 'right_to_left', 'vertical');--> statement-breakpoint
CREATE TYPE "public"."reading_mode_enum" AS ENUM('paged', 'continuous');--> statement-breakpoint
CREATE TYPE "public"."reading_status_enum" AS ENUM('planned', 'reading', 'completed', 'on_hold', 'dropped', 'rereading');--> statement-breakpoint
CREATE TYPE "public"."source_resource_type_enum" AS ENUM('story', 'edition', 'volume', 'chapter', 'contributor', 'publisher');--> statement-breakpoint
CREATE TYPE "public"."story_relation_type_enum" AS ENUM('prequel', 'sequel', 'spin_off', 'side_story', 'adaptation', 'alternative', 'shared_universe');--> statement-breakpoint
CREATE TYPE "public"."story_type_enum" AS ENUM('manga', 'manhwa', 'manhua', 'comic', 'webtoon', 'novel', 'light_novel', 'one_shot');--> statement-breakpoint
CREATE TABLE "chapter_contents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chapter_id" uuid NOT NULL,
	"format" "content_format_enum" NOT NULL,
	"text" text,
	"structured_content" jsonb,
	"checksum" varchar(128),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chapter_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chapter_id" uuid NOT NULL,
	"page_number" integer NOT NULL,
	"image_url" text NOT NULL,
	"fallback_image_url" text,
	"alt_text" text,
	"mime_type" varchar(100),
	"width" integer,
	"height" integer,
	"file_size" integer,
	"checksum" varchar(128),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chapters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"edition_id" uuid NOT NULL,
	"volume_id" uuid,
	"slug" varchar(255) NOT NULL,
	"number" varchar(32) NOT NULL,
	"sort_order" integer NOT NULL,
	"title" varchar(512),
	"description" text,
	"content_type" "chapter_content_type_enum" NOT NULL,
	"status" "chapter_status_enum" DEFAULT 'draft' NOT NULL,
	"is_premium" boolean DEFAULT false NOT NULL,
	"page_count" integer,
	"word_count" integer,
	"published_at" timestamp,
	"available_at" timestamp,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "content_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"base_url" text,
	"image" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contributors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"kind" "contributor_kind_enum" DEFAULT 'person' NOT NULL,
	"biography" text,
	"image" text,
	"country_code" varchar(2),
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "editions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"publisher_id" uuid,
	"slug" varchar(255) NOT NULL,
	"title" varchar(512),
	"language_code" varchar(16) NOT NULL,
	"type" "edition_type_enum" DEFAULT 'official' NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"cover_image" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "genres" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "publishers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"description" text,
	"website_url" text,
	"image" text,
	"country_code" varchar(2),
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "reader_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"preferred_language_code" varchar(16),
	"fallback_language_codes" text[] DEFAULT '{}'::text[] NOT NULL,
	"mode" "reading_mode_enum" DEFAULT 'paged' NOT NULL,
	"direction" "reading_direction_enum" DEFAULT 'left_to_right' NOT NULL,
	"data_saver" boolean DEFAULT false NOT NULL,
	"auto_advance" boolean DEFAULT false NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reading_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"story_id" uuid NOT NULL,
	"chapter_id" uuid,
	"status" "reading_status_enum" DEFAULT 'planned' NOT NULL,
	"page_number" integer,
	"progress_percent" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp,
	"completed_at" timestamp,
	"last_read_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reading_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"story_id" uuid NOT NULL,
	"chapter_id" uuid NOT NULL,
	"start_page" integer,
	"end_page" integer,
	"duration_seconds" integer DEFAULT 0 NOT NULL,
	"device_id" varchar(255),
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"ended_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "source_mappings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"resource_type" "source_resource_type_enum" NOT NULL,
	"resource_id" uuid NOT NULL,
	"external_id" text NOT NULL,
	"external_url" text,
	"source_payload" jsonb,
	"last_synced_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(255) NOT NULL,
	"title" varchar(512) NOT NULL,
	"description" text,
	"type" "story_type_enum" NOT NULL,
	"status" "publication_status_enum" DEFAULT 'draft' NOT NULL,
	"rating" "content_rating_enum" DEFAULT 'everyone' NOT NULL,
	"direction" "reading_direction_enum" DEFAULT 'left_to_right' NOT NULL,
	"original_language_code" varchar(16),
	"country_code" varchar(2),
	"release_year" integer,
	"cover_image" text,
	"banner_image" text,
	"is_licensed" boolean DEFAULT false NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "story_contributors" (
	"story_id" uuid NOT NULL,
	"contributor_id" uuid NOT NULL,
	"role" "contributor_role_enum" NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "story_contributors_story_id_contributor_id_role_pk" PRIMARY KEY("story_id","contributor_id","role")
);
--> statement-breakpoint
CREATE TABLE "story_genres" (
	"story_id" uuid NOT NULL,
	"genre_id" uuid NOT NULL,
	CONSTRAINT "story_genres_story_id_genre_id_pk" PRIMARY KEY("story_id","genre_id")
);
--> statement-breakpoint
CREATE TABLE "story_localizations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"language_code" varchar(16) NOT NULL,
	"title" varchar(512) NOT NULL,
	"alternative_titles" text[] DEFAULT '{}'::text[] NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "story_relations" (
	"source_story_id" uuid NOT NULL,
	"target_story_id" uuid NOT NULL,
	"type" "story_relation_type_enum" NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "story_relations_source_story_id_target_story_id_type_pk" PRIMARY KEY("source_story_id","target_story_id","type")
);
--> statement-breakpoint
CREATE TABLE "story_tags" (
	"story_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	CONSTRAINT "story_tags_story_id_tag_id_pk" PRIMARY KEY("story_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "volumes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"edition_id" uuid NOT NULL,
	"number" varchar(32) NOT NULL,
	"sort_order" integer NOT NULL,
	"title" varchar(512),
	"description" text,
	"cover_image" text,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "banned_until" timestamp;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "synced_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "chapter_contents" ADD CONSTRAINT "chapter_contents_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter_pages" ADD CONSTRAINT "chapter_pages_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapters" ADD CONSTRAINT "chapters_edition_id_editions_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."editions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapters" ADD CONSTRAINT "chapters_volume_id_volumes_id_fk" FOREIGN KEY ("volume_id") REFERENCES "public"."volumes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "editions" ADD CONSTRAINT "editions_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "editions" ADD CONSTRAINT "editions_publisher_id_publishers_id_fk" FOREIGN KEY ("publisher_id") REFERENCES "public"."publishers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reader_preferences" ADD CONSTRAINT "reader_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_sessions" ADD CONSTRAINT "reading_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_sessions" ADD CONSTRAINT "reading_sessions_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_sessions" ADD CONSTRAINT "reading_sessions_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_mappings" ADD CONSTRAINT "source_mappings_source_id_content_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_contributors" ADD CONSTRAINT "story_contributors_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_contributors" ADD CONSTRAINT "story_contributors_contributor_id_contributors_id_fk" FOREIGN KEY ("contributor_id") REFERENCES "public"."contributors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_genres" ADD CONSTRAINT "story_genres_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_genres" ADD CONSTRAINT "story_genres_genre_id_genres_id_fk" FOREIGN KEY ("genre_id") REFERENCES "public"."genres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_localizations" ADD CONSTRAINT "story_localizations_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_relations" ADD CONSTRAINT "story_relations_source_story_id_stories_id_fk" FOREIGN KEY ("source_story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_relations" ADD CONSTRAINT "story_relations_target_story_id_stories_id_fk" FOREIGN KEY ("target_story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_tags" ADD CONSTRAINT "story_tags_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_tags" ADD CONSTRAINT "story_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "volumes" ADD CONSTRAINT "volumes_edition_id_editions_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."editions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "chapter_contents_chapter_id_key" ON "chapter_contents" USING btree ("chapter_id");--> statement-breakpoint
CREATE UNIQUE INDEX "chapter_pages_chapter_page_key" ON "chapter_pages" USING btree ("chapter_id","page_number");--> statement-breakpoint
CREATE UNIQUE INDEX "chapters_edition_slug_key" ON "chapters" USING btree ("edition_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "chapters_edition_sort_order_key" ON "chapters" USING btree ("edition_id","sort_order");--> statement-breakpoint
CREATE INDEX "chapters_volume_id_idx" ON "chapters" USING btree ("volume_id");--> statement-breakpoint
CREATE INDEX "chapters_status_available_at_idx" ON "chapters" USING btree ("status","available_at");--> statement-breakpoint
CREATE UNIQUE INDEX "content_sources_slug_key" ON "content_sources" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "contributors_slug_key" ON "contributors" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "contributors_name_idx" ON "contributors" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "editions_slug_key" ON "editions" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "editions_story_language_idx" ON "editions" USING btree ("story_id","language_code");--> statement-breakpoint
CREATE INDEX "editions_publisher_id_idx" ON "editions" USING btree ("publisher_id");--> statement-breakpoint
CREATE UNIQUE INDEX "genres_slug_key" ON "genres" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "publishers_slug_key" ON "publishers" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "publishers_name_idx" ON "publishers" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "reader_preferences_user_id_key" ON "reader_preferences" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reading_progress_user_story_key" ON "reading_progress" USING btree ("user_id","story_id");--> statement-breakpoint
CREATE INDEX "reading_progress_user_status_idx" ON "reading_progress" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "reading_progress_story_id_idx" ON "reading_progress" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "reading_progress_last_read_at_idx" ON "reading_progress" USING btree ("last_read_at");--> statement-breakpoint
CREATE INDEX "reading_sessions_user_started_at_idx" ON "reading_sessions" USING btree ("user_id","started_at");--> statement-breakpoint
CREATE INDEX "reading_sessions_story_id_idx" ON "reading_sessions" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "reading_sessions_chapter_id_idx" ON "reading_sessions" USING btree ("chapter_id");--> statement-breakpoint
CREATE UNIQUE INDEX "source_mappings_source_external_key" ON "source_mappings" USING btree ("source_id","resource_type","external_id");--> statement-breakpoint
CREATE UNIQUE INDEX "source_mappings_source_resource_key" ON "source_mappings" USING btree ("source_id","resource_type","resource_id");--> statement-breakpoint
CREATE INDEX "source_mappings_resource_idx" ON "source_mappings" USING btree ("resource_type","resource_id");--> statement-breakpoint
CREATE UNIQUE INDEX "stories_slug_key" ON "stories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "stories_type_status_idx" ON "stories" USING btree ("type","status");--> statement-breakpoint
CREATE INDEX "stories_published_at_idx" ON "stories" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "story_contributors_contributor_id_idx" ON "story_contributors" USING btree ("contributor_id");--> statement-breakpoint
CREATE INDEX "story_genres_genre_id_idx" ON "story_genres" USING btree ("genre_id");--> statement-breakpoint
CREATE UNIQUE INDEX "story_localizations_story_language_key" ON "story_localizations" USING btree ("story_id","language_code");--> statement-breakpoint
CREATE INDEX "story_localizations_language_idx" ON "story_localizations" USING btree ("language_code");--> statement-breakpoint
CREATE INDEX "story_relations_target_story_id_idx" ON "story_relations" USING btree ("target_story_id");--> statement-breakpoint
CREATE INDEX "story_tags_tag_id_idx" ON "story_tags" USING btree ("tag_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tags_slug_key" ON "tags" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "volumes_edition_number_key" ON "volumes" USING btree ("edition_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "volumes_edition_sort_order_key" ON "volumes" USING btree ("edition_id","sort_order");--> statement-breakpoint
CREATE INDEX "users_external_user_id_idx" ON "users" USING btree ("external_user_id");