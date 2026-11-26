CREATE TYPE "public"."user_status" AS ENUM('active', 'inactive', 'suspended', 'deleted');--> statement-breakpoint
ALTER TABLE "chapter_contents" RENAME TO "chapter_content";--> statement-breakpoint
ALTER TABLE "chapter_pages" RENAME TO "chapter_page";--> statement-breakpoint
ALTER TABLE "chapters" RENAME TO "chapter";--> statement-breakpoint
ALTER TABLE "content_sources" RENAME TO "content_source";--> statement-breakpoint
ALTER TABLE "contributors" RENAME TO "contributor";--> statement-breakpoint
ALTER TABLE "editions" RENAME TO "edition";--> statement-breakpoint
ALTER TABLE "genres" RENAME TO "genre";--> statement-breakpoint
ALTER TABLE "novel_chapter_revisions" RENAME TO "novel_chapter_revision";--> statement-breakpoint
ALTER TABLE "novel_characters" RENAME TO "novel_character";--> statement-breakpoint
ALTER TABLE "novel_glossary_entries" RENAME TO "novel_glossary_entry";--> statement-breakpoint
ALTER TABLE "novel_manuscripts" RENAME TO "novel_manuscript";--> statement-breakpoint
ALTER TABLE "publishers" RENAME TO "publisher";--> statement-breakpoint
ALTER TABLE "reader_preferences" RENAME TO "reader_preference";--> statement-breakpoint
ALTER TABLE "reading_sessions" RENAME TO "reading_session";--> statement-breakpoint
ALTER TABLE "source_mappings" RENAME TO "source_mapping";--> statement-breakpoint
ALTER TABLE "stories" RENAME TO "story";--> statement-breakpoint
ALTER TABLE "story_contributors" RENAME TO "story_contributor";--> statement-breakpoint
ALTER TABLE "story_genres" RENAME TO "story_genre";--> statement-breakpoint
ALTER TABLE "story_localizations" RENAME TO "story_localization";--> statement-breakpoint
ALTER TABLE "story_relations" RENAME TO "story_relation";--> statement-breakpoint
ALTER TABLE "story_tags" RENAME TO "story_tag";--> statement-breakpoint
ALTER TABLE "tags" RENAME TO "tag";--> statement-breakpoint
ALTER TABLE "volumes" RENAME TO "volume";--> statement-breakpoint
ALTER TABLE "users" RENAME COLUMN "banned_until" TO "ban_expires";--> statement-breakpoint
ALTER TABLE "edition" DROP CONSTRAINT "editions_isbn_10_unique";--> statement-breakpoint
ALTER TABLE "edition" DROP CONSTRAINT "editions_isbn_13_unique";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_username_unique";--> statement-breakpoint
ALTER TABLE "chapter_content" DROP CONSTRAINT "chapter_contents_chapter_id_chapters_id_fk";
--> statement-breakpoint
ALTER TABLE "chapter_page" DROP CONSTRAINT "chapter_pages_chapter_id_chapters_id_fk";
--> statement-breakpoint
ALTER TABLE "chapter" DROP CONSTRAINT "chapters_edition_id_editions_id_fk";
--> statement-breakpoint
ALTER TABLE "chapter" DROP CONSTRAINT "chapters_volume_id_volumes_id_fk";
--> statement-breakpoint
ALTER TABLE "edition" DROP CONSTRAINT "editions_story_id_stories_id_fk";
--> statement-breakpoint
ALTER TABLE "edition" DROP CONSTRAINT "editions_publisher_id_publishers_id_fk";
--> statement-breakpoint
ALTER TABLE "novel_chapter_revision" DROP CONSTRAINT "novel_chapter_revisions_chapter_id_chapters_id_fk";
--> statement-breakpoint
ALTER TABLE "novel_chapter_revision" DROP CONSTRAINT "novel_chapter_revisions_created_by_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "novel_character" DROP CONSTRAINT "novel_characters_story_id_stories_id_fk";
--> statement-breakpoint
ALTER TABLE "novel_character" DROP CONSTRAINT "novel_characters_first_appearance_chapter_id_chapters_id_fk";
--> statement-breakpoint
ALTER TABLE "novel_glossary_entry" DROP CONSTRAINT "novel_glossary_entries_story_id_stories_id_fk";
--> statement-breakpoint
ALTER TABLE "novel_glossary_entry" DROP CONSTRAINT "novel_glossary_entries_spoiler_chapter_id_chapters_id_fk";
--> statement-breakpoint
ALTER TABLE "novel_manuscript" DROP CONSTRAINT "novel_manuscripts_edition_id_editions_id_fk";
--> statement-breakpoint
ALTER TABLE "reader_preference" DROP CONSTRAINT "reader_preferences_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "reading_progress" DROP CONSTRAINT "reading_progress_story_id_stories_id_fk";
--> statement-breakpoint
ALTER TABLE "reading_progress" DROP CONSTRAINT "reading_progress_chapter_id_chapters_id_fk";
--> statement-breakpoint
ALTER TABLE "reading_session" DROP CONSTRAINT "reading_sessions_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "reading_session" DROP CONSTRAINT "reading_sessions_story_id_stories_id_fk";
--> statement-breakpoint
ALTER TABLE "reading_session" DROP CONSTRAINT "reading_sessions_chapter_id_chapters_id_fk";
--> statement-breakpoint
ALTER TABLE "source_mapping" DROP CONSTRAINT "source_mappings_source_id_content_sources_id_fk";
--> statement-breakpoint
ALTER TABLE "story_contributor" DROP CONSTRAINT "story_contributors_story_id_stories_id_fk";
--> statement-breakpoint
ALTER TABLE "story_contributor" DROP CONSTRAINT "story_contributors_contributor_id_contributors_id_fk";
--> statement-breakpoint
ALTER TABLE "story_genre" DROP CONSTRAINT "story_genres_story_id_stories_id_fk";
--> statement-breakpoint
ALTER TABLE "story_genre" DROP CONSTRAINT "story_genres_genre_id_genres_id_fk";
--> statement-breakpoint
ALTER TABLE "story_localization" DROP CONSTRAINT "story_localizations_story_id_stories_id_fk";
--> statement-breakpoint
ALTER TABLE "story_relation" DROP CONSTRAINT "story_relations_source_story_id_stories_id_fk";
--> statement-breakpoint
ALTER TABLE "story_relation" DROP CONSTRAINT "story_relations_target_story_id_stories_id_fk";
--> statement-breakpoint
ALTER TABLE "story_tag" DROP CONSTRAINT "story_tags_story_id_stories_id_fk";
--> statement-breakpoint
ALTER TABLE "story_tag" DROP CONSTRAINT "story_tags_tag_id_tags_id_fk";
--> statement-breakpoint
ALTER TABLE "volume" DROP CONSTRAINT "volumes_edition_id_editions_id_fk";
--> statement-breakpoint
DROP INDEX "chapter_contents_chapter_id_key";--> statement-breakpoint
DROP INDEX "chapter_pages_chapter_page_key";--> statement-breakpoint
DROP INDEX "chapters_edition_slug_key";--> statement-breakpoint
DROP INDEX "chapters_edition_sort_order_key";--> statement-breakpoint
DROP INDEX "chapters_volume_id_idx";--> statement-breakpoint
DROP INDEX "chapters_status_available_at_idx";--> statement-breakpoint
DROP INDEX "content_sources_slug_key";--> statement-breakpoint
DROP INDEX "contributors_slug_key";--> statement-breakpoint
DROP INDEX "contributors_name_idx";--> statement-breakpoint
DROP INDEX "editions_slug_key";--> statement-breakpoint
DROP INDEX "editions_story_language_idx";--> statement-breakpoint
DROP INDEX "editions_publisher_id_idx";--> statement-breakpoint
DROP INDEX "genres_slug_key";--> statement-breakpoint
DROP INDEX "novel_chapter_revisions_chapter_revision_key";--> statement-breakpoint
DROP INDEX "novel_chapter_revisions_status_idx";--> statement-breakpoint
DROP INDEX "novel_chapter_revisions_created_by_user_id_idx";--> statement-breakpoint
DROP INDEX "novel_characters_story_slug_key";--> statement-breakpoint
DROP INDEX "novel_characters_first_appearance_chapter_id_idx";--> statement-breakpoint
DROP INDEX "novel_manuscripts_edition_id_key";--> statement-breakpoint
DROP INDEX "publishers_slug_key";--> statement-breakpoint
DROP INDEX "publishers_name_idx";--> statement-breakpoint
DROP INDEX "reader_preferences_user_id_key";--> statement-breakpoint
DROP INDEX "reading_sessions_user_started_at_idx";--> statement-breakpoint
DROP INDEX "reading_sessions_story_id_idx";--> statement-breakpoint
DROP INDEX "reading_sessions_chapter_id_idx";--> statement-breakpoint
DROP INDEX "source_mappings_source_external_key";--> statement-breakpoint
DROP INDEX "source_mappings_source_resource_key";--> statement-breakpoint
DROP INDEX "source_mappings_resource_idx";--> statement-breakpoint
DROP INDEX "stories_slug_key";--> statement-breakpoint
DROP INDEX "stories_type_status_idx";--> statement-breakpoint
DROP INDEX "stories_published_at_idx";--> statement-breakpoint
DROP INDEX "story_contributors_contributor_id_idx";--> statement-breakpoint
DROP INDEX "story_genres_genre_id_idx";--> statement-breakpoint
DROP INDEX "story_localizations_story_language_key";--> statement-breakpoint
DROP INDEX "story_localizations_language_idx";--> statement-breakpoint
DROP INDEX "story_relations_target_story_id_idx";--> statement-breakpoint
DROP INDEX "story_tags_tag_id_idx";--> statement-breakpoint
DROP INDEX "tags_slug_key";--> statement-breakpoint
DROP INDEX "users_last_seen_at_idx";--> statement-breakpoint
DROP INDEX "users_external_user_id_idx";--> statement-breakpoint
DROP INDEX "volumes_edition_number_key";--> statement-breakpoint
DROP INDEX "volumes_edition_sort_order_key";--> statement-breakpoint
ALTER TABLE "story_contributor" DROP CONSTRAINT "story_contributors_story_id_contributor_id_role_pk";--> statement-breakpoint
ALTER TABLE "story_genre" DROP CONSTRAINT "story_genres_story_id_genre_id_pk";--> statement-breakpoint
ALTER TABLE "story_relation" DROP CONSTRAINT "story_relations_source_story_id_target_story_id_type_pk";--> statement-breakpoint
ALTER TABLE "story_tag" DROP CONSTRAINT "story_tags_story_id_tag_id_pk";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "username" SET DATA TYPE varchar(64);--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "last_seen_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "synced_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "synced_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "updated_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "story_contributor" ADD CONSTRAINT "story_contributor_story_id_contributor_id_role_pk" PRIMARY KEY("story_id","contributor_id","role");--> statement-breakpoint
ALTER TABLE "story_genre" ADD CONSTRAINT "story_genre_story_id_genre_id_pk" PRIMARY KEY("story_id","genre_id");--> statement-breakpoint
ALTER TABLE "story_relation" ADD CONSTRAINT "story_relation_source_story_id_target_story_id_type_pk" PRIMARY KEY("source_story_id","target_story_id","type");--> statement-breakpoint
ALTER TABLE "story_tag" ADD CONSTRAINT "story_tag_story_id_tag_id_pk" PRIMARY KEY("story_id","tag_id");--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "status" "user_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "banned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "chapter_content" ADD CONSTRAINT "chapter_content_chapter_id_chapter_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapter"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter_page" ADD CONSTRAINT "chapter_page_chapter_id_chapter_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapter"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter" ADD CONSTRAINT "chapter_edition_id_edition_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."edition"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chapter" ADD CONSTRAINT "chapter_volume_id_volume_id_fk" FOREIGN KEY ("volume_id") REFERENCES "public"."volume"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "edition" ADD CONSTRAINT "edition_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "edition" ADD CONSTRAINT "edition_publisher_id_publisher_id_fk" FOREIGN KEY ("publisher_id") REFERENCES "public"."publisher"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_chapter_revision" ADD CONSTRAINT "novel_chapter_revision_chapter_id_chapter_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapter"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_chapter_revision" ADD CONSTRAINT "novel_chapter_revision_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_character" ADD CONSTRAINT "novel_character_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_character" ADD CONSTRAINT "novel_character_first_appearance_chapter_id_chapter_id_fk" FOREIGN KEY ("first_appearance_chapter_id") REFERENCES "public"."chapter"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_glossary_entry" ADD CONSTRAINT "novel_glossary_entry_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_glossary_entry" ADD CONSTRAINT "novel_glossary_entry_spoiler_chapter_id_chapter_id_fk" FOREIGN KEY ("spoiler_chapter_id") REFERENCES "public"."chapter"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novel_manuscript" ADD CONSTRAINT "novel_manuscript_edition_id_edition_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."edition"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reader_preference" ADD CONSTRAINT "reader_preference_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_chapter_id_chapter_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapter"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_session" ADD CONSTRAINT "reading_session_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_session" ADD CONSTRAINT "reading_session_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_session" ADD CONSTRAINT "reading_session_chapter_id_chapter_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapter"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_mapping" ADD CONSTRAINT "source_mapping_source_id_content_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."content_source"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_contributor" ADD CONSTRAINT "story_contributor_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_contributor" ADD CONSTRAINT "story_contributor_contributor_id_contributor_id_fk" FOREIGN KEY ("contributor_id") REFERENCES "public"."contributor"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_genre" ADD CONSTRAINT "story_genre_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_genre" ADD CONSTRAINT "story_genre_genre_id_genre_id_fk" FOREIGN KEY ("genre_id") REFERENCES "public"."genre"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_localization" ADD CONSTRAINT "story_localization_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_relation" ADD CONSTRAINT "story_relation_source_story_id_story_id_fk" FOREIGN KEY ("source_story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_relation" ADD CONSTRAINT "story_relation_target_story_id_story_id_fk" FOREIGN KEY ("target_story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_tag" ADD CONSTRAINT "story_tag_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_tag" ADD CONSTRAINT "story_tag_tag_id_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "volume" ADD CONSTRAINT "volume_edition_id_edition_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."edition"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "chapter_content_chapter_id_key" ON "chapter_content" USING btree ("chapter_id");--> statement-breakpoint
CREATE UNIQUE INDEX "chapter_page_chapter_page_key" ON "chapter_page" USING btree ("chapter_id","page_number");--> statement-breakpoint
CREATE UNIQUE INDEX "chapter_edition_slug_key" ON "chapter" USING btree ("edition_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "chapter_edition_sort_order_key" ON "chapter" USING btree ("edition_id","sort_order");--> statement-breakpoint
CREATE INDEX "chapter_volume_id_idx" ON "chapter" USING btree ("volume_id");--> statement-breakpoint
CREATE INDEX "chapter_status_available_at_idx" ON "chapter" USING btree ("status","available_at");--> statement-breakpoint
CREATE UNIQUE INDEX "content_source_slug_key" ON "content_source" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "contributor_slug_key" ON "contributor" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "contributor_name_idx" ON "contributor" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "edition_slug_key" ON "edition" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "edition_story_language_idx" ON "edition" USING btree ("story_id","language_code");--> statement-breakpoint
CREATE INDEX "edition_publisher_id_idx" ON "edition" USING btree ("publisher_id");--> statement-breakpoint
CREATE UNIQUE INDEX "genre_slug_key" ON "genre" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "novel_chapter_revision_chapter_revision_key" ON "novel_chapter_revision" USING btree ("chapter_id","revision_number");--> statement-breakpoint
CREATE INDEX "novel_chapter_revision_status_idx" ON "novel_chapter_revision" USING btree ("chapter_id","status");--> statement-breakpoint
CREATE INDEX "novel_chapter_revision_created_by_user_id_idx" ON "novel_chapter_revision" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "novel_character_story_slug_key" ON "novel_character" USING btree ("story_id","slug");--> statement-breakpoint
CREATE INDEX "novel_character_first_appearance_chapter_id_idx" ON "novel_character" USING btree ("first_appearance_chapter_id");--> statement-breakpoint
CREATE UNIQUE INDEX "novel_manuscript_edition_id_key" ON "novel_manuscript" USING btree ("edition_id");--> statement-breakpoint
CREATE UNIQUE INDEX "publisher_slug_key" ON "publisher" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "publisher_name_idx" ON "publisher" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "reader_preference_user_id_key" ON "reader_preference" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "reading_session_user_started_at_idx" ON "reading_session" USING btree ("user_id","started_at");--> statement-breakpoint
CREATE INDEX "reading_session_story_id_idx" ON "reading_session" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "reading_session_chapter_id_idx" ON "reading_session" USING btree ("chapter_id");--> statement-breakpoint
CREATE UNIQUE INDEX "source_mapping_source_external_key" ON "source_mapping" USING btree ("source_id","resource_type","external_id");--> statement-breakpoint
CREATE UNIQUE INDEX "source_mapping_source_resource_key" ON "source_mapping" USING btree ("source_id","resource_type","resource_id");--> statement-breakpoint
CREATE INDEX "source_mapping_resource_idx" ON "source_mapping" USING btree ("resource_type","resource_id");--> statement-breakpoint
CREATE UNIQUE INDEX "story_slug_key" ON "story" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "story_type_status_idx" ON "story" USING btree ("type","status");--> statement-breakpoint
CREATE INDEX "story_published_at_idx" ON "story" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "story_contributor_contributor_id_idx" ON "story_contributor" USING btree ("contributor_id");--> statement-breakpoint
CREATE INDEX "story_genre_genre_id_idx" ON "story_genre" USING btree ("genre_id");--> statement-breakpoint
CREATE UNIQUE INDEX "story_localization_story_language_key" ON "story_localization" USING btree ("story_id","language_code");--> statement-breakpoint
CREATE INDEX "story_localization_language_idx" ON "story_localization" USING btree ("language_code");--> statement-breakpoint
CREATE INDEX "story_relation_target_story_id_idx" ON "story_relation" USING btree ("target_story_id");--> statement-breakpoint
CREATE INDEX "story_tag_tag_id_idx" ON "story_tag" USING btree ("tag_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tag_slug_key" ON "tag" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "user_last_seen_at_idx" ON "users" USING btree ("last_seen_at");--> statement-breakpoint
CREATE INDEX "user_external_user_id_idx" ON "users" USING btree ("external_user_id");--> statement-breakpoint
CREATE INDEX "user_status_idx" ON "users" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "user_username_lower_key" ON "users" USING btree (lower("username"));--> statement-breakpoint
CREATE UNIQUE INDEX "volume_edition_number_key" ON "volume" USING btree ("edition_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "volume_edition_sort_order_key" ON "volume" USING btree ("edition_id","sort_order");--> statement-breakpoint
ALTER TABLE "edition" ADD CONSTRAINT "edition_isbn_10_unique" UNIQUE("isbn_10");--> statement-breakpoint
ALTER TABLE "edition" ADD CONSTRAINT "edition_isbn_13_unique" UNIQUE("isbn_13");