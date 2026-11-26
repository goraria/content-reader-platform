CREATE TYPE "public"."novel_format_enum" AS ENUM('web_serial', 'ebook', 'print');--> statement-breakpoint
CREATE TYPE "public"."novel_revision_status_enum" AS ENUM('draft', 'review', 'published', 'archived');--> statement-breakpoint
ALTER TYPE "public"."story_type_enum" ADD VALUE 'web_novel' BEFORE 'light_novel';--> statement-breakpoint
CREATE TABLE "novel_chapter_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chapter_id" uuid NOT NULL,
	"revision_number" integer NOT NULL,
	"status" "novel_revision_status_enum" DEFAULT 'draft' NOT NULL,
	"format" "content_format_enum" NOT NULL,
	"text" text,
	"structured_content" jsonb,
	"word_count" integer DEFAULT 0 NOT NULL,
	"change_summary" text,
	"created_by_user_id" uuid,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "novel_characters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"slug" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"aliases" text[] DEFAULT '{}'::text[] NOT NULL,
	"description" text,
	"image" text,
	"first_appearance_chapter_id" uuid,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "novel_glossary_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"term" varchar(255) NOT NULL,
	"normalized_term" varchar(255) NOT NULL,
	"language_code" varchar(16) NOT NULL,
	"definition" text NOT NULL,
	"aliases" text[] DEFAULT '{}'::text[] NOT NULL,
	"spoiler_chapter_id" uuid,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "novel_manuscripts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"edition_id" uuid NOT NULL,
	"format" "novel_format_enum" NOT NULL,
	"synopsis" text,
	"copyright" text,
	"total_word_count" integer DEFAULT 0 NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "editions" ADD COLUMN "isbn_10" varchar(10);--> statement-breakpoint
ALTER TABLE "editions" ADD COLUMN "isbn_13" varchar(13);--> statement-breakpoint
ALTER TABLE "novel_chapter_revisions" ADD CONSTRAINT "novel_chapter_revisions_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_chapter_revisions" ADD CONSTRAINT "novel_chapter_revisions_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_characters" ADD CONSTRAINT "novel_characters_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_characters" ADD CONSTRAINT "novel_characters_first_appearance_chapter_id_chapters_id_fk" FOREIGN KEY ("first_appearance_chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_glossary_entries" ADD CONSTRAINT "novel_glossary_entries_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_glossary_entries" ADD CONSTRAINT "novel_glossary_entries_spoiler_chapter_id_chapters_id_fk" FOREIGN KEY ("spoiler_chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_manuscripts" ADD CONSTRAINT "novel_manuscripts_edition_id_editions_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."editions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "novel_chapter_revisions_chapter_revision_key" ON "novel_chapter_revisions" USING btree ("chapter_id","revision_number");--> statement-breakpoint
CREATE INDEX "novel_chapter_revisions_status_idx" ON "novel_chapter_revisions" USING btree ("chapter_id","status");--> statement-breakpoint
CREATE INDEX "novel_chapter_revisions_created_by_user_id_idx" ON "novel_chapter_revisions" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "novel_characters_story_slug_key" ON "novel_characters" USING btree ("story_id","slug");--> statement-breakpoint
CREATE INDEX "novel_characters_first_appearance_chapter_id_idx" ON "novel_characters" USING btree ("first_appearance_chapter_id");--> statement-breakpoint
CREATE UNIQUE INDEX "novel_glossary_story_language_term_key" ON "novel_glossary_entries" USING btree ("story_id","language_code","normalized_term");--> statement-breakpoint
CREATE INDEX "novel_glossary_spoiler_chapter_id_idx" ON "novel_glossary_entries" USING btree ("spoiler_chapter_id");--> statement-breakpoint
CREATE UNIQUE INDEX "novel_manuscripts_edition_id_key" ON "novel_manuscripts" USING btree ("edition_id");--> statement-breakpoint
ALTER TABLE "editions" ADD CONSTRAINT "editions_isbn_10_unique" UNIQUE("isbn_10");--> statement-breakpoint
ALTER TABLE "editions" ADD CONSTRAINT "editions_isbn_13_unique" UNIQUE("isbn_13");