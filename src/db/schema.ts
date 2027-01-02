import { boolean, integer, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  uid: text('uid').primaryKey(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  photoURL: text('photo_url').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const admins = pgTable('admins', {
  uid: text('uid').primaryKey(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  photoURL: text('photo_url').notNull().default(''),
  grantedBy: text('granted_by').notNull(),
  grantedAt: timestamp('granted_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const adminInvites = pgTable('admin_invites', {
  emailHash: text('email_hash').primaryKey(),
  email: text('email').notNull().unique(),
  addedBy: text('added_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const entries = pgTable('entries', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  category: text('category').notNull().default('Other'),
  imageUrl: text('image_url').notNull().default(''),
  core: text('core').notNull(),
  wing: text('wing').notNull().default(''),
  trifix: text('trifix').notNull(),
  trifixWings: text('trifix_wings').notNull().default(''),
  instincts: text('instincts').notNull(),
  expandedInstincts: text('expanded_instincts').notNull().default(''),
  wingsOfMovement: text('wings_of_movement').notNull().default(''),
  fixationSteps: text('fixation_steps').notNull().default(''),
  typingVideoUrl: text('typing_video_url').notNull().default(''),
  videoTimestamps: text('video_timestamps').notNull().default('[]'),
  videoVisibility: text('video_visibility').notNull().default('public'),
  coreEvidence: text('core_evidence').notNull().default(''),
  trifixEvidence: text('trifix_evidence').notNull().default(''),
  subtypeNotes: text('subtype_notes').notNull().default(''),
  sourceCredit: text('source_credit').notNull().default(''),
  notes: text('notes').notNull().default(''),
  visibility: text('visibility').notNull().default('published'),
  verificationStatus: text('verification_status').notNull().default(''),
  createdBy: text('created_by').notNull(),
  updatedBy: text('updated_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const entryVideoNotes = pgTable(
  'entry_video_notes',
  {
    id: text('id').primaryKey(),
    entryId: text('entry_id')
      .notNull()
      .references(() => entries.id, { onDelete: 'cascade' }),
    videoKey: text('video_key').notNull(),
    videoUrl: text('video_url').notNull(),
    title: text('title').notNull().default(''),
    triadSummary: text('triad_summary').notNull().default(''),
    notes: text('notes').notNull().default(''),
    timestamps: text('timestamps').notNull().default('[]'),
    visibility: text('visibility').notNull().default('public'),
    createdBy: text('created_by').notNull(),
    createdByName: text('created_by_name').notNull().default('Editor'),
    updatedBy: text('updated_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('entry_video_notes_entry_video_user_idx').on(
      table.entryId,
      table.videoKey,
      table.createdBy,
    ),
  ],
);

export const submissions = pgTable('submissions', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  category: text('category').notNull().default('Other'),
  imageUrl: text('image_url').notNull().default(''),
  core: text('core').notNull(),
  wing: text('wing').notNull().default(''),
  trifix: text('trifix').notNull(),
  trifixWings: text('trifix_wings').notNull().default(''),
  instincts: text('instincts').notNull(),
  expandedInstincts: text('expanded_instincts').notNull().default(''),
  wingsOfMovement: text('wings_of_movement').notNull().default(''),
  fixationSteps: text('fixation_steps').notNull().default(''),
  typingVideoUrl: text('typing_video_url').notNull().default(''),
  subtypeNotes: text('subtype_notes').notNull().default(''),
  sourceCredit: text('source_credit').notNull().default(''),
  notes: text('notes').notNull().default(''),
  submitterNote: text('submitter_note').notNull().default(''),
  status: text('status').notNull().default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const writingSubmissions = pgTable('writing_submissions', {
  id: text('id').primaryKey(),
  authorName: text('author_name').notNull(),
  email: text('email').notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull().default(''),
  documentUrl: text('document_url').notNull().default(''),
  authorBio: text('author_bio').notNull().default(''),
  socialHandle: text('social_handle').notNull().default(''),
  status: text('status').notNull().default('pending'),
  editorNotes: text('editor_notes').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const typingNext = pgTable('typing_next', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  createdBy: text('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const uploadedImages = pgTable('uploaded_images', {
  id: text('id').primaryKey(),
  mimeType: text('mime_type').notNull(),
  byteSize: integer('byte_size').notNull(),
  dataBase64: text('data_base64').notNull(),
  createdBy: text('created_by').notNull().default('public'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const customSections = pgTable('custom_sections', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  hidden: boolean('hidden').notNull().default(false),
  createdBy: text('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const sectionPosts = pgTable('section_posts', {
  id: text('id').primaryKey(),
  sectionId: text('section_id')
    .notNull()
    .references(() => customSections.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  coverImageUrl: text('cover_image_url').notNull().default(''),
  content: text('content').notNull().default(''),
  authorName: text('author_name').notNull().default(''),
  tags: text('tags').notNull().default(''),
  visibility: text('visibility').notNull().default('published'),
  createdBy: text('created_by').notNull(),
  updatedBy: text('updated_by').notNull(),
  publishedAt: timestamp('published_at', { withTimezone: true, mode: 'string' }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const siteSettings = pgTable('site_settings', {
  id: text('id').primaryKey(),
  siteTitle: text('site_title').notNull().default('The Enneagram Movement Compendium'),
  pageLabels: text('page_labels').notNull().default('{}'),
  editionLabel: text('edition_label').notNull().default('Vol. I · Archival Edition'),
  editionBanner: text('edition_banner').notNull().default('Character, Trifix & Instinctive Record'),
  announcementEnabled: boolean('announcement_enabled').notNull().default(false),
  announcementText: text('announcement_text').notNull().default(''),
  defaultSort: text('default_sort').notNull().default('type'),
  defaultLayout: text('default_layout').notNull().default('grid'),
  defaultGroupByCore: boolean('default_group_by_core').notNull().default(true),
  defaultVisibility: text('default_visibility').notNull().default('published'),
  showFeaturedSpotlight: boolean('show_featured_spotlight').notNull().default(true),
  featuredEntryId: text('featured_entry_id').notNull().default(''),
  showTypingNext: boolean('show_typing_next').notNull().default(true),
  allowPublicCardDownload: boolean('allow_public_card_download').notNull().default(true),
  submissionsOpen: boolean('submissions_open').notNull().default(true),
  requireAuthForSubmissions: boolean('require_auth_for_submissions').notNull().default(false),
  allowPublicImageUploads: boolean('allow_public_image_uploads').notNull().default(true),
  aboutAlignment: text('about_alignment').notNull().default('left'),
  aboutTitle: text('about_title').notNull().default('About'),
  aboutSubtitle: text('about_subtitle').notNull().default(''),
  aboutContent: text('about_content').notNull().default(''),
  hiddenPages: text('hidden_pages').notNull().default('[]'),
  updatedBy: text('updated_by').notNull().default(''),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const libraryContent = pgTable('library_content', {
  id: text('id').primaryKey(),
  data: text('data').notNull(),
  updatedBy: text('updated_by').notNull().default(''),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const siteIconOverrides = pgTable('site_icon_overrides', {
  id: text('id').primaryKey(),
  data: text('data').notNull().default('{}'),
  updatedBy: text('updated_by').notNull().default(''),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const lineageAuthors = pgTable('lineage_authors', {
  id: text('id').primaryKey(),
  sortOrder: integer('sort_order').notNull().default(0),
  period: text('period').notNull(),
  authorName: text('author_name').notNull(),
  roleTitle: text('role_title').notNull(),
  summary: text('summary').notNull().default(''),
  eraFocus: text('era_focus').notNull().default('Process & Cosmology'),
  isMajorShift: boolean('is_major_shift').notNull().default(false),
  portraitUrl: text('portrait_url').notNull().default(''),
  portraitFocal: text('portrait_focal').notNull().default('face'),
  principalSources: text('principal_sources').notNull().default(''),
  definition: text('definition').notNull().default(''),
  foundationalConcepts: text('foundational_concepts').notNull().default(''),
  methodology: text('methodology').notNull().default(''),
  process: text('process').notNull().default(''),
  contributionAndLimitations: text('contribution_and_limitations').notNull().default(''),
  createdBy: text('created_by').notNull().default('seed'),
  updatedBy: text('updated_by').notNull().default('seed'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const studioDecks = pgTable('studio_decks', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  preset: text('preset').notNull().default('ig-carousel'),
  aspect: text('aspect').notNull().default('4:5'),
  theme: text('theme').notNull().default('light'),
  slideCount: integer('slide_count').notNull().default(1),
  deckData: text('deck_data').notNull(),
  createdBy: text('created_by').notNull(),
  createdByName: text('created_by_name').notNull().default('Editor'),
  updatedBy: text('updated_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const studioTemplates = pgTable('studio_templates', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull().default('single'),
  description: text('description').notNull().default(''),
  preset: text('preset').notNull().default('ig-carousel'),
  theme: text('theme').notNull().default('light'),
  slideData: text('slide_data').notNull(),
  createdBy: text('created_by').notNull(),
  createdByName: text('created_by_name').notNull().default('Editor'),
  updatedBy: text('updated_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const videoTranscripts = pgTable('video_transcripts', {
  videoKey: text('video_key').primaryKey(),
  videoUrl: text('video_url').notNull(),
  title: text('title').notNull().default(''),
  source: text('source').notNull().default('captions'),
  language: text('language').notNull().default('en'),
  segmentsJson: text('segments_json').notNull().default('[]'),
  fullText: text('full_text').notNull().default(''),
  createdBy: text('created_by').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});

export const sharedTypingSessions = pgTable('shared_typing_sessions', {
  id: text('id').primaryKey(),
  title: text('title').notNull().default('Untitled Session'),
  subject: text('subject').notNull().default(''),
  coreLabel: text('core_label').notNull().default(''),
  trifix: text('trifix').notNull().default(''),
  instincts: text('instincts').notNull().default(''),
  wingsOfMovement: text('wings_of_movement').notNull().default(''),
  fixationSteps: text('fixation_steps').notNull().default(''),
  clipCount: integer('clip_count').notNull().default(0),
  visibility: text('visibility').notNull().default('admin_only'),
  sessionJson: text('session_json').notNull(),
  createdBy: text('created_by').notNull(),
  createdByName: text('created_by_name').notNull().default('Editor'),
  expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'string' }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
    .notNull()
    .defaultNow(),
});



