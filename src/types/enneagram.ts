export type CoreType = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';
export type WingType = '' | CoreType;
export type InstinctStacking = 'sp/so' | 'sp/sx' | 'so/sp' | 'so/sx' | 'sx/sp' | 'sx/so';
export type ExpandedInstinctCode = 'SM' | 'FD' | 'SY' | 'BG' | 'CY' | 'AY' | 'EX' | 'SS' | 'UN';
export type ExpandedInstinctCenterId = 'SUR' | 'INT' | 'PUR';
export type EntryVisibility = 'published' | 'draft' | 'archived';
export type ContentVisibility = 'public' | 'admin_only';
export type EntryVerificationStatus = 'provisional' | 'verified';
export type SubmissionStatus = 'pending' | 'approved' | 'rejected';
export type EntryCategory =
  | 'Public Figure'
  | 'Fictional Characters'
  | 'Artist'
  | 'Filmmaker'
  | 'Musician'
  | 'Author'
  | 'Actor'
  | 'Entrepreneur'
  | 'Thinker'
  | 'Historical'
  | 'Community'
  | 'Other';

export interface VideoTimestampNote {
  time: string;
  label: string;
  note?: string;
  triadPoints?: string[];
}

export interface VideoNoteFile {
  id: string;
  entryId: string;
  videoKey: string;
  videoUrl: string;
  title: string;
  triadSummary: string;
  notes: string;
  timestamps: VideoTimestampNote[];
  visibility?: ContentVisibility;
  createdBy: string;
  createdByName?: string;
  updatedBy: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface VideoNoteFileInput {
  videoUrl: string;
  title: string;
  triadSummary?: string;
  notes: string;
  timestamps?: VideoTimestampNote[];
  visibility?: ContentVisibility;
}

export interface EnneagramEntry {
  id: string;
  name: string;
  subtitle: string;
  category: EntryCategory;
  imageUrl: string;
  core: CoreType;
  wing: WingType;
  trifix: string;
  trifixWings: string;
  instincts: InstinctStacking;
  expandedInstincts: string;
  wingsOfMovement?: string;
  fixationSteps?: string;
  typingVideoUrl: string;
  videoTimestamps: VideoTimestampNote[];
  videoVisibility?: ContentVisibility;
  videoRestricted?: boolean;
  videoNotes?: VideoNoteFile[];
  coreEvidence: string;
  trifixEvidence: string;
  subtypeNotes: string;
  sourceCredit: string;
  notes: string;
  visibility: EntryVisibility;
  verificationStatus?: EntryVerificationStatus;
  createdBy: string;
  updatedBy: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface EnneagramEntryInput {
  name: string;
  subtitle: string;
  category: EntryCategory;
  imageUrl: string;
  core: CoreType;
  wing: WingType;
  trifix: string;
  trifixWings: string;
  instincts: InstinctStacking;
  expandedInstincts: string;
  wingsOfMovement?: string;
  fixationSteps?: string;
  typingVideoUrl: string;
  videoTimestamps?: VideoTimestampNote[];
  videoVisibility?: ContentVisibility;
  coreEvidence?: string;
  trifixEvidence?: string;
  subtypeNotes: string;
  sourceCredit: string;
  notes: string;
  visibility: EntryVisibility;
  verificationStatus?: EntryVerificationStatus | '';
}

export interface EntrySubmission {
  id: string;
  name: string;
  subtitle: string;
  category: EntryCategory;
  imageUrl: string;
  core: '' | CoreType;
  wing: WingType;
  trifix: string;
  trifixWings: string;
  instincts: '' | InstinctStacking;
  expandedInstincts: string;
  wingsOfMovement?: string;
  fixationSteps?: string;
  typingVideoUrl: string;
  subtypeNotes: string;
  sourceCredit: string;
  notes: string;
  submitterNote: string;
  status: SubmissionStatus;
  createdAt: string | null;
}

export interface EntrySubmissionInput {
  name: string;
  subtitle: string;
  category: EntryCategory;
  imageUrl: string;
  core: '' | CoreType;
  wing: WingType;
  trifix: string;
  trifixWings: string;
  instincts: '' | InstinctStacking;
  expandedInstincts: string;
  wingsOfMovement?: string;
  fixationSteps?: string;
  typingVideoUrl: string;
  subtypeNotes: string;
  sourceCredit: string;
  notes: string;
  submitterNote: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  createdAt: string | null;
  lastLoginAt: string | null;
}

export interface AdminGrant {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  grantedBy: string;
  grantedAt: string | null;
}

export interface AdminInvite {
  emailHash: string;
  email: string;
  addedBy: string;
  createdAt: string | null;
}

export interface TypingNextItem {
  id: string;
  name: string;
  imageUrl: string;
  createdBy: string;
  createdAt: string | null;
}

export interface TypingNextInput {
  name: string;
  imageUrl: string;
}

export interface CustomSection {
  id: string;
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
  hidden: boolean;
  postCount: number;
  createdBy: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CustomSectionInput {
  title: string;
  description: string;
  sortOrder?: number;
  hidden?: boolean;
}

export interface SectionPost {
  id: string;
  sectionId: string;
  title: string;
  subtitle: string;
  coverImageUrl: string;
  content: string;
  authorName: string;
  tags: string;
  visibility: EntryVisibility;
  createdBy: string;
  updatedBy: string;
  publishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface SectionPostInput {
  title: string;
  subtitle: string;
  coverImageUrl: string;
  content: string;
  authorName: string;
  tags: string;
  visibility: EntryVisibility;
}

export type SortMode = 'type' | 'instinct' | 'name' | 'newest';
export type LayoutMode = 'grid' | 'table';
export type BuiltinPageId = 'catalog' | 'library' | 'typing' | 'lineage' | 'about';
export type PageLabels = Record<BuiltinPageId, string>;

export interface SiteSettings {
  siteTitle: string;
  pageLabels: PageLabels;
  editionLabel: string;
  editionBanner: string;
  announcementEnabled: boolean;
  announcementText: string;
  defaultSort: SortMode;
  defaultLayout: LayoutMode;
  defaultGroupByCore: boolean;
  defaultVisibility: EntryVisibility;
  showFeaturedSpotlight: boolean;
  featuredEntryId: string;
  showTypingNext: boolean;
  allowPublicCardDownload: boolean;
  submissionsOpen: boolean;
  requireAuthForSubmissions: boolean;
  allowPublicImageUploads: boolean;
  aboutAlignment: AboutTextAlignment;
  aboutTitle: string;
  aboutSubtitle: string;
  aboutContent: string;
  hiddenPages: string[];
  updatedBy: string;
  updatedAt: string | null;
}

export type AboutTextAlignment = 'left' | 'center' | 'right' | 'justify';

export type SiteSettingsInput = Omit<SiteSettings, 'updatedBy' | 'updatedAt'>;

export interface AdminOverviewStats {
  entries: {
    total: number;
    published: number;
    draft: number;
    archived: number;
  };
  submissions: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  sectionsCount: number;
  postsCount: number;
  uploadedImagesCount: number;
  uploadedImagesBytes: number;
  usersCount: number;
  adminsCount: number;
  invitesCount: number;
}

export type LineageEraFocus =
  | 'Process & Cosmology'
  | 'Fixation & Character'
  | 'Developmental & Spiritual'
  | 'Instincts & Subtypes';

export type PortraitFocalPoint = 'top' | 'center' | 'face';

export interface LineageAuthor {
  id: string;
  sortOrder: number;
  period: string;
  authorName: string;
  roleTitle: string;
  summary: string;
  eraFocus: LineageEraFocus;
  isMajorShift: boolean;
  portraitUrl: string;
  portraitFocal: PortraitFocalPoint;
  principalSources: string;
  definition: string;
  foundationalConcepts: string;
  methodology: string;
  process: string;
  contributionAndLimitations: string;
  createdBy: string;
  updatedBy: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface LineageAuthorInput {
  period: string;
  authorName: string;
  roleTitle: string;
  summary: string;
  eraFocus: LineageEraFocus;
  isMajorShift: boolean;
  portraitUrl: string;
  portraitFocal: PortraitFocalPoint;
  principalSources: string;
  definition: string;
  foundationalConcepts: string;
  methodology: string;
  process: string;
  contributionAndLimitations: string;
}

export interface VideoTranscriptSegment {
  time: string;
  startSeconds: number | null;
  speaker?: string;
  text: string;
}

export interface VideoTranscriptRecord {
  videoKey: string;
  videoUrl: string;
  title: string;
  source: 'captions' | 'generated' | 'audio';
  language: string;
  segments: VideoTranscriptSegment[];
  fullText: string;
  createdBy: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface EditorSummary {
  uid: string;
  displayName: string;
  photoURL?: string;
  role?: 'owner' | 'admin';
}

export type DeskTab = 'queue' | 'submissions' | 'drafts' | 'archive' | 'all';

export type AppView =
  | 'catalog'
  | 'types'
  | 'library'
  | 'typing'
  | 'lineage'
  | 'about'
  | 'featured'
  | 'entertainment'
  | 'compare'
  | 'desk'
  | 'typing-manager'
  | 'studio'
  | 'admins';
export type ActiveNav = AppView | `section:${string}`;
export type AppTheme = 'dark' | 'light';
