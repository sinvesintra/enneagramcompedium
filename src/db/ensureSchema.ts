import { isTransientPgError, pool } from './index.js';

let schemaPromise: Promise<void> | null = null;

const SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS "admin_invites" (
    "email_hash" text PRIMARY KEY NOT NULL,
    "email" text NOT NULL,
    "added_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "admin_invites_email_unique" UNIQUE("email")
  )`,
  `CREATE TABLE IF NOT EXISTS "admins" (
    "uid" text PRIMARY KEY NOT NULL,
    "email" text NOT NULL,
    "display_name" text DEFAULT '' NOT NULL,
    "photo_url" text DEFAULT '' NOT NULL,
    "granted_by" text NOT NULL,
    "granted_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "custom_sections" (
    "id" text PRIMARY KEY NOT NULL,
    "slug" text NOT NULL,
    "title" text NOT NULL,
    "description" text DEFAULT '' NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "hidden" boolean DEFAULT false NOT NULL,
    "created_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "custom_sections_slug_unique" UNIQUE("slug")
  )`,
  `CREATE TABLE IF NOT EXISTS "entries" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "subtitle" text DEFAULT '' NOT NULL,
    "category" text DEFAULT 'Other' NOT NULL,
    "image_url" text DEFAULT '' NOT NULL,
    "core" text NOT NULL,
    "wing" text DEFAULT '' NOT NULL,
    "trifix" text NOT NULL,
    "trifix_wings" text DEFAULT '' NOT NULL,
    "instincts" text NOT NULL,
    "expanded_instincts" text DEFAULT '' NOT NULL,
    "wings_of_movement" text DEFAULT '' NOT NULL,
    "fixation_steps" text DEFAULT '' NOT NULL,
    "typing_video_url" text DEFAULT '' NOT NULL,
    "video_timestamps" text DEFAULT '[]' NOT NULL,
    "video_visibility" text DEFAULT 'public' NOT NULL,
    "core_evidence" text DEFAULT '' NOT NULL,
    "trifix_evidence" text DEFAULT '' NOT NULL,
    "subtype_notes" text DEFAULT '' NOT NULL,
    "source_credit" text DEFAULT '' NOT NULL,
    "notes" text DEFAULT '' NOT NULL,
    "visibility" text DEFAULT 'published' NOT NULL,
    "verification_status" text DEFAULT '' NOT NULL,
    "created_by" text NOT NULL,
    "updated_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "entry_video_notes" (
    "id" text PRIMARY KEY NOT NULL,
    "entry_id" text NOT NULL,
    "video_key" text NOT NULL,
    "video_url" text NOT NULL,
    "title" text DEFAULT '' NOT NULL,
    "triad_summary" text DEFAULT '' NOT NULL,
    "notes" text DEFAULT '' NOT NULL,
    "timestamps" text DEFAULT '[]' NOT NULL,
    "visibility" text DEFAULT 'public' NOT NULL,
    "created_by" text NOT NULL,
    "created_by_name" text DEFAULT 'Editor' NOT NULL,
    "updated_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "lineage_authors" (
    "id" text PRIMARY KEY NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "period" text NOT NULL,
    "author_name" text NOT NULL,
    "role_title" text NOT NULL,
    "summary" text DEFAULT '' NOT NULL,
    "era_focus" text DEFAULT 'Process & Cosmology' NOT NULL,
    "is_major_shift" boolean DEFAULT false NOT NULL,
    "portrait_url" text DEFAULT '' NOT NULL,
    "portrait_focal" text DEFAULT 'face' NOT NULL,
    "principal_sources" text DEFAULT '' NOT NULL,
    "definition" text DEFAULT '' NOT NULL,
    "foundational_concepts" text DEFAULT '' NOT NULL,
    "methodology" text DEFAULT '' NOT NULL,
    "process" text DEFAULT '' NOT NULL,
    "contribution_and_limitations" text DEFAULT '' NOT NULL,
    "created_by" text DEFAULT 'seed' NOT NULL,
    "updated_by" text DEFAULT 'seed' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "section_posts" (
    "id" text PRIMARY KEY NOT NULL,
    "section_id" text NOT NULL,
    "title" text NOT NULL,
    "subtitle" text DEFAULT '' NOT NULL,
    "cover_image_url" text DEFAULT '' NOT NULL,
    "content" text DEFAULT '' NOT NULL,
    "author_name" text DEFAULT '' NOT NULL,
    "tags" text DEFAULT '' NOT NULL,
    "visibility" text DEFAULT 'published' NOT NULL,
    "created_by" text NOT NULL,
    "updated_by" text NOT NULL,
    "published_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "site_settings" (
    "id" text PRIMARY KEY NOT NULL,
    "site_title" text DEFAULT 'The Enneagram Movement Compendium' NOT NULL,
    "page_labels" text DEFAULT '{}' NOT NULL,
    "edition_label" text DEFAULT 'Vol. I · Archival Edition' NOT NULL,
    "edition_banner" text DEFAULT 'Character, Trifix & Instinctive Record' NOT NULL,
    "announcement_enabled" boolean DEFAULT false NOT NULL,
    "announcement_text" text DEFAULT '' NOT NULL,
    "default_sort" text DEFAULT 'type' NOT NULL,
    "default_layout" text DEFAULT 'grid' NOT NULL,
    "default_group_by_core" boolean DEFAULT true NOT NULL,
    "default_visibility" text DEFAULT 'published' NOT NULL,
    "show_featured_spotlight" boolean DEFAULT true NOT NULL,
    "featured_entry_id" text DEFAULT '' NOT NULL,
    "show_typing_next" boolean DEFAULT true NOT NULL,
    "allow_public_card_download" boolean DEFAULT true NOT NULL,
    "submissions_open" boolean DEFAULT true NOT NULL,
    "require_auth_for_submissions" boolean DEFAULT false NOT NULL,
    "allow_public_image_uploads" boolean DEFAULT false NOT NULL,
    "about_alignment" text DEFAULT 'left' NOT NULL,
    "about_title" text DEFAULT 'About' NOT NULL,
    "about_subtitle" text DEFAULT '' NOT NULL,
    "about_content" text DEFAULT '' NOT NULL,
    "hidden_pages" text DEFAULT '[]' NOT NULL,
    "updated_by" text DEFAULT '' NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "library_content" (
    "id" text PRIMARY KEY NOT NULL,
    "data" text NOT NULL,
    "updated_by" text DEFAULT '' NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "site_icon_overrides" (
    "id" text PRIMARY KEY NOT NULL,
    "data" text DEFAULT '{}' NOT NULL,
    "updated_by" text DEFAULT '' NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "submissions" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "subtitle" text DEFAULT '' NOT NULL,
    "category" text DEFAULT 'Other' NOT NULL,
    "image_url" text DEFAULT '' NOT NULL,
    "core" text NOT NULL,
    "wing" text DEFAULT '' NOT NULL,
    "trifix" text NOT NULL,
    "trifix_wings" text DEFAULT '' NOT NULL,
    "instincts" text NOT NULL,
    "expanded_instincts" text DEFAULT '' NOT NULL,
    "wings_of_movement" text DEFAULT '' NOT NULL,
    "fixation_steps" text DEFAULT '' NOT NULL,
    "typing_video_url" text DEFAULT '' NOT NULL,
    "subtype_notes" text DEFAULT '' NOT NULL,
    "source_credit" text DEFAULT '' NOT NULL,
    "notes" text DEFAULT '' NOT NULL,
    "submitter_note" text DEFAULT '' NOT NULL,
    "status" text DEFAULT 'pending' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "writing_submissions" (
    "id" text PRIMARY KEY NOT NULL,
    "author_name" text NOT NULL,
    "email" text NOT NULL,
    "category" text NOT NULL,
    "title" text NOT NULL,
    "body" text DEFAULT '' NOT NULL,
    "document_url" text DEFAULT '' NOT NULL,
    "author_bio" text DEFAULT '' NOT NULL,
    "social_handle" text DEFAULT '' NOT NULL,
    "status" text DEFAULT 'pending' NOT NULL,
    "editor_notes" text DEFAULT '' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "typing_next" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "image_url" text DEFAULT '' NOT NULL,
    "created_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "uploaded_images" (
    "id" text PRIMARY KEY NOT NULL,
    "mime_type" text NOT NULL,
    "byte_size" integer NOT NULL,
    "data_base64" text NOT NULL,
    "created_by" text DEFAULT 'public' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "users" (
    "uid" text PRIMARY KEY NOT NULL,
    "email" text NOT NULL,
    "display_name" text DEFAULT '' NOT NULL,
    "photo_url" text DEFAULT '' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "last_login_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "studio_decks" (
    "id" text PRIMARY KEY NOT NULL,
    "title" text NOT NULL,
    "preset" text DEFAULT 'ig-carousel' NOT NULL,
    "aspect" text DEFAULT '4:5' NOT NULL,
    "theme" text DEFAULT 'light' NOT NULL,
    "slide_count" integer DEFAULT 1 NOT NULL,
    "deck_data" text NOT NULL,
    "created_by" text NOT NULL,
    "created_by_name" text DEFAULT 'Editor' NOT NULL,
    "updated_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "studio_templates" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "category" text DEFAULT 'single' NOT NULL,
    "description" text DEFAULT '' NOT NULL,
    "preset" text DEFAULT 'ig-carousel' NOT NULL,
    "theme" text DEFAULT 'light' NOT NULL,
    "slide_data" text NOT NULL,
    "created_by" text NOT NULL,
    "created_by_name" text DEFAULT 'Editor' NOT NULL,
    "updated_by" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "video_transcripts" (
    "video_key" text PRIMARY KEY NOT NULL,
    "video_url" text NOT NULL,
    "title" text DEFAULT '' NOT NULL,
    "source" text DEFAULT 'captions' NOT NULL,
    "language" text DEFAULT 'en' NOT NULL,
    "segments_json" text DEFAULT '[]' NOT NULL,
    "full_text" text DEFAULT '' NOT NULL,
    "created_by" text DEFAULT '' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "shared_typing_sessions" (
    "id" text PRIMARY KEY NOT NULL,
    "title" text DEFAULT 'Untitled Session' NOT NULL,
    "subject" text DEFAULT '' NOT NULL,
    "core_label" text DEFAULT '' NOT NULL,
    "trifix" text DEFAULT '' NOT NULL,
    "instincts" text DEFAULT '' NOT NULL,
    "wings_of_movement" text DEFAULT '' NOT NULL,
    "fixation_steps" text DEFAULT '' NOT NULL,
    "clip_count" integer DEFAULT 0 NOT NULL,
    "visibility" text DEFAULT 'admin_only' NOT NULL,
    "session_json" text NOT NULL,
    "created_by" text NOT NULL,
    "created_by_name" text DEFAULT 'Editor' NOT NULL,
    "expires_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `DO $$
  BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'entry_video_notes_entry_id_entries_id_fk'
    ) THEN
      ALTER TABLE "entry_video_notes"
        ADD CONSTRAINT "entry_video_notes_entry_id_entries_id_fk"
        FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'section_posts_section_id_custom_sections_id_fk'
    ) THEN
      ALTER TABLE "section_posts"
        ADD CONSTRAINT "section_posts_section_id_custom_sections_id_fk"
        FOREIGN KEY ("section_id") REFERENCES "public"."custom_sections"("id") ON DELETE cascade ON UPDATE no action;
    END IF;
  END $$`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "entry_video_notes_entry_video_user_idx"
    ON "entry_video_notes" USING btree ("entry_id", "video_key", "created_by")`,
];

async function getMissingMigrations(): Promise<string[]> {
  const { rows } = await pool.query<{ table_name: string; column_name: string }>(
    `SELECT table_name, column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name IN ('entries', 'submissions', 'entry_video_notes', 'site_settings', 'custom_sections', 'library_content', 'site_icon_overrides', 'studio_decks', 'studio_templates', 'writing_submissions', 'video_transcripts', 'shared_typing_sessions')`,
  );
  const colsByTable = new Map<string, Set<string>>();
  for (const row of rows) {
    let set = colsByTable.get(row.table_name);
    if (!set) {
      set = new Set();
      colsByTable.set(row.table_name, set);
    }
    set.add(row.column_name);
  }
  const missing: string[] = [];
  if (!colsByTable.get('entries')?.has('verification_status')) {
    missing.push(
      'ALTER TABLE "entries" ADD COLUMN IF NOT EXISTS "verification_status" text DEFAULT \'\' NOT NULL',
    );
  }
  if (!colsByTable.get('entries')?.has('wings_of_movement')) {
    missing.push(
      'ALTER TABLE "entries" ADD COLUMN IF NOT EXISTS "wings_of_movement" text DEFAULT \'\' NOT NULL',
    );
  }
  if (!colsByTable.get('entries')?.has('fixation_steps')) {
    missing.push(
      'ALTER TABLE "entries" ADD COLUMN IF NOT EXISTS "fixation_steps" text DEFAULT \'\' NOT NULL',
    );
  }
  if (!colsByTable.get('entries')?.has('video_visibility')) {
    missing.push(
      'ALTER TABLE "entries" ADD COLUMN IF NOT EXISTS "video_visibility" text DEFAULT \'public\' NOT NULL',
    );
  }
  if (colsByTable.has('submissions') && !colsByTable.get('submissions')?.has('wings_of_movement')) {
    missing.push(
      'ALTER TABLE "submissions" ADD COLUMN IF NOT EXISTS "wings_of_movement" text DEFAULT \'\' NOT NULL',
    );
  }
  if (colsByTable.has('submissions') && !colsByTable.get('submissions')?.has('fixation_steps')) {
    missing.push(
      'ALTER TABLE "submissions" ADD COLUMN IF NOT EXISTS "fixation_steps" text DEFAULT \'\' NOT NULL',
    );
  }
  if (!colsByTable.get('custom_sections')?.has('hidden')) {
    missing.push(
      'ALTER TABLE "custom_sections" ADD COLUMN IF NOT EXISTS "hidden" boolean DEFAULT false NOT NULL',
    );
  }
  if (!colsByTable.get('site_settings')?.has('about_alignment')) {
    missing.push(
      'ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "about_alignment" text DEFAULT \'left\' NOT NULL',
    );
  }
  if (!colsByTable.get('site_settings')?.has('hidden_pages')) {
    missing.push(
      'ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "hidden_pages" text DEFAULT \'[]\' NOT NULL',
    );
  }
  if (!colsByTable.get('site_settings')?.has('page_labels')) {
    missing.push(
      `ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "page_labels" text DEFAULT '{}' NOT NULL`,
    );
  }
  if (!colsByTable.has('library_content')) {
    missing.push(`CREATE TABLE IF NOT EXISTS "library_content" (
      "id" text PRIMARY KEY NOT NULL,
      "data" text NOT NULL,
      "updated_by" text DEFAULT '' NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  }
  if (!colsByTable.has('site_icon_overrides')) {
    missing.push(`CREATE TABLE IF NOT EXISTS "site_icon_overrides" (
      "id" text PRIMARY KEY NOT NULL,
      "data" text DEFAULT '{}' NOT NULL,
      "updated_by" text DEFAULT '' NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  }
  if (!colsByTable.has('studio_decks')) {
    missing.push(`CREATE TABLE IF NOT EXISTS "studio_decks" (
      "id" text PRIMARY KEY NOT NULL,
      "title" text NOT NULL,
      "preset" text DEFAULT 'ig-carousel' NOT NULL,
      "aspect" text DEFAULT '4:5' NOT NULL,
      "theme" text DEFAULT 'light' NOT NULL,
      "slide_count" integer DEFAULT 1 NOT NULL,
      "deck_data" text NOT NULL,
      "created_by" text NOT NULL,
      "created_by_name" text DEFAULT 'Editor' NOT NULL,
      "updated_by" text NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  }
  if (!colsByTable.has('studio_templates')) {
    missing.push(`CREATE TABLE IF NOT EXISTS "studio_templates" (
      "id" text PRIMARY KEY NOT NULL,
      "name" text NOT NULL,
      "category" text DEFAULT 'single' NOT NULL,
      "description" text DEFAULT '' NOT NULL,
      "preset" text DEFAULT 'ig-carousel' NOT NULL,
      "theme" text DEFAULT 'light' NOT NULL,
      "slide_data" text NOT NULL,
      "created_by" text NOT NULL,
      "created_by_name" text DEFAULT 'Editor' NOT NULL,
      "updated_by" text NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  }
  if (!colsByTable.has('writing_submissions')) {
    missing.push(`CREATE TABLE IF NOT EXISTS "writing_submissions" (
      "id" text PRIMARY KEY NOT NULL,
      "author_name" text NOT NULL,
      "email" text NOT NULL,
      "category" text NOT NULL,
      "title" text NOT NULL,
      "body" text DEFAULT '' NOT NULL,
      "document_url" text DEFAULT '' NOT NULL,
      "author_bio" text DEFAULT '' NOT NULL,
      "social_handle" text DEFAULT '' NOT NULL,
      "status" text DEFAULT 'pending' NOT NULL,
      "editor_notes" text DEFAULT '' NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  } else if (!colsByTable.get('writing_submissions')?.has('editor_notes')) {
    missing.push(
      `ALTER TABLE "writing_submissions" ADD COLUMN IF NOT EXISTS "editor_notes" text DEFAULT '' NOT NULL`,
    );
  }
  if (!colsByTable.has('video_transcripts')) {
    missing.push(`CREATE TABLE IF NOT EXISTS "video_transcripts" (
      "video_key" text PRIMARY KEY NOT NULL,
      "video_url" text NOT NULL,
      "title" text DEFAULT '' NOT NULL,
      "source" text DEFAULT 'captions' NOT NULL,
      "language" text DEFAULT 'en' NOT NULL,
      "segments_json" text DEFAULT '[]' NOT NULL,
      "full_text" text DEFAULT '' NOT NULL,
      "created_by" text DEFAULT '' NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  }
  if (!colsByTable.has('shared_typing_sessions')) {
    missing.push(`CREATE TABLE IF NOT EXISTS "shared_typing_sessions" (
      "id" text PRIMARY KEY NOT NULL,
      "title" text DEFAULT 'Untitled Session' NOT NULL,
      "subject" text DEFAULT '' NOT NULL,
      "core_label" text DEFAULT '' NOT NULL,
      "trifix" text DEFAULT '' NOT NULL,
      "instincts" text DEFAULT '' NOT NULL,
      "wings_of_movement" text DEFAULT '' NOT NULL,
      "fixation_steps" text DEFAULT '' NOT NULL,
      "clip_count" integer DEFAULT 0 NOT NULL,
      "visibility" text DEFAULT 'admin_only' NOT NULL,
      "session_json" text NOT NULL,
      "created_by" text NOT NULL,
      "created_by_name" text DEFAULT 'Editor' NOT NULL,
      "expires_at" timestamp with time zone,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )`);
  } else if (!colsByTable.get('shared_typing_sessions')?.has('visibility')) {
    missing.push(
      `ALTER TABLE "shared_typing_sessions" ADD COLUMN IF NOT EXISTS "visibility" text DEFAULT 'admin_only' NOT NULL`,
    );
  }
  if (
    colsByTable.has('entry_video_notes') &&
    !colsByTable.get('entry_video_notes')?.has('created_by_name')
  ) {
    missing.push(
      `ALTER TABLE "entry_video_notes" ADD COLUMN IF NOT EXISTS "created_by_name" text DEFAULT 'Editor' NOT NULL`,
    );
  }
  if (
    colsByTable.has('entry_video_notes') &&
    !colsByTable.get('entry_video_notes')?.has('visibility')
  ) {
    missing.push(
      `ALTER TABLE "entry_video_notes" ADD COLUMN IF NOT EXISTS "visibility" text DEFAULT 'public' NOT NULL`,
    );
  }
  if (colsByTable.has('entry_video_notes')) {
    const idxRes = await pool.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes
       WHERE schemaname = 'public' AND tablename = 'entry_video_notes'`,
    );
    const indexNames = new Set(idxRes.rows.map((r) => r.indexname));
    if (indexNames.has('entry_video_notes_entry_video_key_idx')) {
      missing.push(`DROP INDEX IF EXISTS "entry_video_notes_entry_video_key_idx"`);
    }
    if (!indexNames.has('entry_video_notes_entry_video_user_idx')) {
      missing.push(
        `CREATE UNIQUE INDEX IF NOT EXISTS "entry_video_notes_entry_video_user_idx"
         ON "entry_video_notes" USING btree ("entry_id", "video_key", "created_by")`,
      );
    }
  }
  return missing;
}

async function queryWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  const retryDelays = [150, 450];
  let lastError: unknown;
  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < retryDelays.length && isTransientPgError(error)) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

function isIgnorableMigrationError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  // 42501 = DML-only runtime user lacks DDL ownership; 42P07/42701/23505 = concurrent DDL race
  return code === '42501' || code === '42P07' || code === '42701' || code === '23505';
}

export async function ensureDatabaseSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      let tablesExist = false;
      try {
        await queryWithRetry(() => pool.query('SELECT 1 FROM site_settings LIMIT 1'));
        tablesExist = true;
      } catch (err) {
        const pgErr = err as { code?: unknown };
        if (pgErr?.code !== '42P01') {
          throw err;
        }
      }
      if (!tablesExist) {
        for (const stmt of SCHEMA_STATEMENTS) {
          await queryWithRetry(() => pool.query(stmt));
        }
        return;
      }

      // Skip DDL entirely when schema is already up to date (required for
      // DML-only Cloud SQL runtime users that do not own tables).
      const missingMigrations = await queryWithRetry(() => getMissingMigrations());
      for (const stmt of missingMigrations) {
        try {
          await queryWithRetry(() => pool.query(stmt));
        } catch (err) {
          if (isIgnorableMigrationError(err)) {
            console.warn(
              '[DB SCHEMA] Skipped DDL migration (likely DML-only role or concurrent race):',
              (err as { message?: string }).message ?? err,
            );
            continue;
          }
          throw err;
        }
      }
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}
