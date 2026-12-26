import type { CoreType } from '../types/enneagram';
import {
  clearTrifixContentOverrides,
  getDefaultTrifixContent,
  loadTrifixContentState,
  parseTrifixImportPayload,
  sanitizeTrifixContentState,
  type TrifixContentState,
} from './trifixContentStore';

export const LIBRARY_CONTENT_STORAGE_KEY = 'enneagram-library-content-v1';

export type LibraryTabId =
  | 'core-types'
  | 'triads'
  | 'tritypes'
  | 'wings'
  | 'instincts'
  | 'house'
  | 'perspectives';

export type CenterName = 'Gut' | 'Heart' | 'Head';
export type InstinctId = 'sp' | 'so' | 'sx';
export type HouseBlockKind = 'thesis' | 'principle' | 'note' | 'observation';

export interface LibraryHeaderMeta {
  kicker: string;
  title: string;
  subtitle: string;
}

export interface LibraryCardMeta {
  id: LibraryTabId;
  label: string;
  short: string;
  subtitle: string;
}

export type EnneagramTriadSystemId =
  | 'harmonic'
  | 'object-relations'
  | 'hornevian'
  | 'centers';

export interface EnneagramTriadGroup {
  id: string;
  label: string;
  points: CoreType[];
  description: string;
}

export interface EnneagramTriadSystem {
  id: EnneagramTriadSystemId;
  title: string;
  description: string;
  groups: EnneagramTriadGroup[];
}

export interface CoreTypeProfile {
  type: CoreType;
  label: string;
  epithet: string;
  center: CenterName;
  coreFixation: string;
  virtue: string;
  passion: string;
  defenseMechanism: string;
  arrowStress: CoreType;
  arrowGrowth: CoreType;
  arrowNote: string;
  houseSummary: string;
  schoolFootnote: string;
  attribution: string;
}

export interface WingProfile {
  code: string;
  core: CoreType;
  wing: CoreType;
  center: CenterName;
  title: string;
  pacing: string;
  tone: string;
  expressionShift: string;
  unchangedCore: string;
  attribution: string;
}

export interface InstinctDriveProfile {
  id: InstinctId;
  code: 'SP' | 'SO' | 'SX';
  name: string;
  primaryArena: string;
  houseThesis: string;
  stackingMechanics: string;
  counterTypeTension: string;
  blindSpotCost: string;
  schoolFootnote: string;
}

export interface HouseBlock {
  id: string;
  kind: HouseBlockKind;
  label: string;
  heading: string;
  body: string;
  order: number;
}

export interface HousePageData {
  eyebrow: string;
  title: string;
  lead: string;
  blocks: HouseBlock[];
}

export interface AuthorCustomBlock {
  id: string;
  label: string;
  heading: string;
  body: string;
  order: number;
}

export interface AuthorPerspective {
  id: string;
  slug?: string;
  author: string;
  tradition: string;
  era: string;
  focusTag?: string;
  portraitUrl?: string;
  framingNote?: string;
  overview?: string;
  centersView: string;
  passionsView: string;
  fixationsView: string;
  virtuesView: string;
  keyWorks?: string;
  tensions?: string;
  houseContrast: string;
  relatedCores?: CoreType[];
  customBlocks?: AuthorCustomBlock[];
}

export interface GlossaryHouseEntry {
  id: string;
  term: string;
  point: CoreType;
  center: CenterName;
  role: 'Virtue' | 'Fixation';
  houseDefinition: string;
  schoolFootnote: string;
}

export interface MatrixHouseRow {
  core: CoreType;
  center: CenterName;
  pairLabel: string;
  houseVirtue: string;
  houseFixation: string;
  schoolFootnote: string;
}

export interface LibraryV2State {
  header: LibraryHeaderMeta;
  cardLabels: LibraryCardMeta[];
  triads: EnneagramTriadSystem[];
  coreTypes: CoreTypeProfile[];
  wings: WingProfile[];
  instincts: InstinctDriveProfile[];
  house: HousePageData;
  perspectives: AuthorPerspective[];
  glossary: GlossaryHouseEntry[];
  matrix: MatrixHouseRow[];
  tritypes: TrifixContentState;
}

export interface LibraryV2ExportPayload {
  exportedAt: string;
  schemaVersion: 'archival-library-v2';
  data: LibraryV2State;
}

const DEFAULT_HEADER: LibraryHeaderMeta = {
  kicker: 'Section II · Archival Library',
  title: 'The Library',
  subtitle:
    'The Compendium’s primary reference framework across core types, triad groups, tritypes, wings, instinctual drives, Compendium notes, and secondary school comparisons.',
};

const DEFAULT_CARD_LABELS: readonly LibraryCardMeta[] = [
  {
    id: 'house',
    label: 'Enneagram of Ideas',
    short: 'Ideas',
    subtitle: 'Compendium framework & theses',
  },
  {
    id: 'core-types',
    label: 'Core Types (1 to 9)',
    short: 'Core Types',
    subtitle: '9 types',
  },
  {
    id: 'triads',
    label: 'Enneagram Triads & Groups',
    short: 'Triads & Groups',
    subtitle: '4 systems · 12 groupings',
  },
  {
    id: 'tritypes',
    label: 'Tritypes (27 Stems)',
    short: 'Tritypes',
    subtitle: '27 trifix stems · Gut triads',
  },
  {
    id: 'wings',
    label: 'Wings (18 Pairs)',
    short: 'Wings',
    subtitle: '18 wing pairs',
  },
  {
    id: 'instincts',
    label: 'Instinctual Drives',
    short: 'Instincts',
    subtitle: 'SP / SO / SX',
  },
  {
    id: 'perspectives',
    label: 'Author Perspectives',
    short: 'Perspectives',
    subtitle: 'Secondary schools',
  },
];

const DEFAULT_TRIADS: readonly EnneagramTriadSystem[] = [
  {
    id: 'harmonic',
    title: 'Harmonic Groups (Conflict Response)',
    description:
      'How individuals respond to difficulty, disappointment, and emotional conflict. These groups describe the psychological strategies through which different points regulate distress, maintain equilibrium, and manage the tension between internal expectations and external reality.',
    groups: [
      {
        id: 'positive-outlook',
        label: 'Positive Outlook',
        points: ['1', '7', '9'],
        description:
          'Refracts friction through optimism, framing, or harmony to keep reality tolerable.',
      },
      {
        id: 'competency',
        label: 'Competency',
        points: ['1', '3', '5'],
        description:
          'Detaches from emotion in the moment to solve problems, execute standards, and stay objective.',
      },
      {
        id: 'reactive',
        label: 'Reactive',
        points: ['4', '6', '8'],
        description:
          'Meets tension head-on with immediate emotional honesty, challenge, or demand for truth.',
      },
    ],
  },
  {
    id: 'object-relations',
    title: 'Object Relations (Attachment & Separation)',
    description: '',
    groups: [
      {
        id: 'attachment',
        label: 'Attachment',
        points: ['3', '6', '9'],
        description:
          'Orients toward external anchors, roles, consensus, or environment to stabilize identity.',
      },
      {
        id: 'frustration',
        label: 'Frustration',
        points: ['1', '4', '7'],
        description:
          'Holds an idealized internal standard and experiences recurring gap-tension when reality falls short.',
      },
      {
        id: 'rejection',
        label: 'Rejection',
        points: ['2', '5', '8'],
        description:
          'Protects autonomy by pushing away dependency or offering strength on strictly controlled terms.',
      },
    ],
  },
  {
    id: 'hornevian',
    title: 'Hornevian Groups',
    description: '',
    groups: [
      {
        id: 'compliant',
        label: 'Compliant',
        points: ['1', '2', '6'],
        description:
          'Aligns with duty, rules, expectations, or shared obligations to earn security and belonging.',
      },
      {
        id: 'assertive',
        label: 'Assertive',
        points: ['3', '7', '8'],
        description:
          'Moves toward desires, momentum, and direct impact to shape the room.',
      },
      {
        id: 'withdrawn',
        label: 'Withdrawn',
        points: ['4', '5', '9'],
        description:
          'Steps back from immediate demand to preserve interiority, pace, or psychic space.',
      },
    ],
  },
  {
    id: 'centers',
    title: 'Centers of Intelligence',
    description: '',
    groups: [
      {
        id: 'gut-body',
        label: 'Gut / Body',
        points: ['8', '9', '1'],
        description:
          'Governs autonomy, visceral impulse, boundaries, and resistance to impingement.',
      },
      {
        id: 'heart-feeling',
        label: 'Heart / Feeling',
        points: ['2', '3', '4'],
        description:
          'Governs identity, recognition, relational mirroring, and perceived worth.',
      },
      {
        id: 'head-thinking',
        label: 'Head / Thinking',
        points: ['5', '6', '7'],
        description:
          'Governs orientation, threat modeling, certainty, and cognitive maneuvering.',
      },
    ],
  },
];

const DEFAULT_CORE_TYPES: readonly CoreTypeProfile[] = [
  {
    type: '1',
    label: 'Type 1',
    epithet: 'Calibration / Rigorism',
    center: 'Gut',
    coreFixation: 'Rigorism & Resentment',
    virtue: 'Calibration',
    passion: 'Anger (Resentment)',
    defenseMechanism: 'Reaction Formation',
    arrowStress: '4',
    arrowGrowth: '7',
    arrowNote:
      'Under sustained pressure, unspoken frustration tips into 4-like brooding and comparative grievance. Loosening rigid verdicts opens 7-like proportion, curiosity, and room for play.',
    houseSummary:
      'Type 1 runs an internal tribunal before acting. It tracks error early, prizes integrity of form, and measures reality against how things ought to stand. When unexamined, correction hardens into chronic tension and disguised anger masked as courtesy.',
    schoolFootnote:
      'Ichazo frames Point 1 around Resentment and Perfection; Naranjo highlights reaction formation and moralized anger; Riso-Hudson stresses the internal critic and competency stance.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    type: '2',
    label: 'Type 2',
    epithet: 'Attunement / Indebtedness',
    center: 'Heart',
    coreFixation: 'Indebtedness & Flattery',
    virtue: 'Attunement',
    passion: 'Pride',
    defenseMechanism: 'Repression',
    arrowStress: '8',
    arrowGrowth: '4',
    arrowNote:
      'When unreciprocated effort boils over, soft accommodation pivots sharply into 8-like entitlement and blunt confrontation. Honest access to 4 restores unforced ownership of personal lack and need.',
    houseSummary:
      'Type 2 tracks emotional temperature and relational bids in real time. Rather than asking directly for warmth or standing, it supplies what others seem to want and expects unspoken debt in return. Clarity arrives when generosity no longer keeps a ledger.',
    schoolFootnote:
      'Ichazo links Point 2 to Flattery; Naranjo defines Pride as inflated self-importance masked as altruism; Chestnut emphasizes seduction and strategic compliance.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    type: '3',
    label: 'Type 3',
    epithet: 'Efficacy / Artifice',
    center: 'Heart',
    coreFixation: 'Artifice & Vanity',
    virtue: 'Efficacy',
    passion: 'Deceit (Vanity)',
    defenseMechanism: 'Identification',
    arrowStress: '9',
    arrowGrowth: '6',
    arrowNote:
      'Overextension drops smoothly into 9-like numbing, apathy, and mechanical routine. Grounding into 6 shifts focus from solo image maintenance toward accountable trust and shared reality checks.',
    houseSummary:
      'Type 3 converts ambiguity into measurable output. It reads what an audience respects and shapes presentation accordingly until the curated persona feels indistinguishable from the person behind it. Integrity returns when effort serves truth rather than optics.',
    schoolFootnote:
      'Ichazo pairs Vanity with Veracity; Naranjo characterizes Type 3 as marketing-oriented self-deception; Palmer stresses attentional focus on tasks and public polish.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    type: '4',
    label: 'Type 4',
    epithet: 'Interiority / Estrangement',
    center: 'Heart',
    coreFixation: 'Estrangement & Melancholy',
    virtue: 'Interiority',
    passion: 'Envy',
    defenseMechanism: 'Introjection',
    arrowStress: '2',
    arrowGrowth: '1',
    arrowNote:
      'When distance feels unbearable, 4 reaches anxiously outward with 2-like clinging and emotional testing. Stepping into 1 trades dramatic rumination for steady craft, form, and objective action.',
    houseSummary:
      'Type 4 attends closely to subtle emotional tone, symbolic weight, and what feels absent from the present moment. Fixated, it treats difference as proof of permanent exile, magnifying longing until ordinary stability appears hollow.',
    schoolFootnote:
      'Ichazo links Point 4 to Melancholy and Envy; Naranjo stresses oral-frustration aesthetics and self-victimization; Almaas emphasizes lost Origin and essential uniqueness.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    type: '5',
    label: 'Type 5',
    epithet: 'Lucidity / Insularity',
    center: 'Head',
    coreFixation: 'Insularity & Stinginess',
    virtue: 'Lucidity',
    passion: 'Avarice',
    defenseMechanism: 'Isolation of Affect',
    arrowStress: '7',
    arrowGrowth: '8',
    arrowNote:
      'When mental reserves run dry, containment cracks into scattered 7-like distraction and restless sampling. Moving into 8 brings concepts straight back into bodily presence and direct assertion.',
    houseSummary:
      'Type 5 strips experience down to crisp structural models before spending scarce vitality. Its lucidity cuts cleanly through noise, yet the same instinct builds thick walls against intrusion, leaving lived contact perpetually postponed until preparation feels complete.',
    schoolFootnote:
      'Ichazo associates Point 5 with Stinginess; Naranjo highlights emotional detachment and hoarding of autonomy; Luckovich emphasizes withdrawal from physical overwhelm.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    type: '6',
    label: 'Type 6',
    epithet: 'Verification / Hyper-Vigilance',
    center: 'Head',
    coreFixation: 'Hyper-Vigilance & Cowardice',
    virtue: 'Verification',
    passion: 'Fear (Anxiety)',
    defenseMechanism: 'Projection',
    arrowStress: '3',
    arrowGrowth: '9',
    arrowNote:
      'Acute doubt can harden into defensive 3-like posturing, slick justification, or over-performing competence. Accessing 9 quiets worst-case rehearsal enough to let grounded instinct speak.',
    houseSummary:
      'Type 6 stress-tests assumptions, loyalties, and blind spots before placing weight on them. At its clearest it spots real structural risks others ignore; fixated, it scans ceaselessly for hidden betrayal, turning temporary safety into an endless audit.',
    schoolFootnote:
      'Ichazo names Point 6 Cowardice and Faith; Naranjo maps phobic, counter-phobic, and rigid-rational subtypes; Riso-Hudson distinguishes ambivalent testing of authority.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    type: '7',
    label: 'Type 7',
    epithet: 'Synthesis / Dispersion',
    center: 'Head',
    coreFixation: 'Dispersion & Planning',
    virtue: 'Synthesis',
    passion: 'Gluttony',
    defenseMechanism: 'Rationalization',
    arrowStress: '1',
    arrowGrowth: '5',
    arrowNote:
      'Blocked options trigger sharp 1-like impatience, fault-finding, and rigid resentment over lost freedom. Grounding into 5 slows the loop into quiet depth, focus, and sustained observation.',
    houseSummary:
      'Type 7 weaves distant concepts and possibilities into lively forward momentum. Beneath optimism runs an allergic recoil from constraint or dead air: keeping every door ajar protects vitality while diluting commitment to any single room.',
    schoolFootnote:
      'Ichazo links Point 7 to Planning and Gluttony; Naranjo describes opportunistic reframing and charlatanism under stress; Maitri tracks the escape from inner emptiness.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    type: '8',
    label: 'Type 8',
    epithet: 'Sovereignty / Overreach',
    center: 'Gut',
    coreFixation: 'Overreach & Vengeance',
    virtue: 'Sovereignty',
    passion: 'Lust (Excess)',
    defenseMechanism: 'Denial',
    arrowStress: '5',
    arrowGrowth: '2',
    arrowNote:
      'Outgunned or exposed, blunt force pulls back into secretive 5-like calculation and armored withdrawal. Softening toward 2 allows direct strength to protect without dominating.',
    houseSummary:
      'Type 8 reads rooms instantly for leverage, weakness, and deceit. It refuses borrowed authority and confronts resistance head-on, yet escalates faster than necessity dictates whenever vulnerability threatens to register internally.',
    schoolFootnote:
      'Ichazo frames Point 8 around Vengeance and Excess; Naranjo emphasizes denial of tenderness and punitive autonomy; Chestnut maps the protective, social, and possessive subtypes.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    type: '9',
    label: 'Type 9',
    epithet: 'Receptivity / Inertia',
    center: 'Gut',
    coreFixation: 'Inertia & Indolence',
    virtue: 'Receptivity',
    passion: 'Sloth (Acedia)',
    defenseMechanism: 'Narcotization',
    arrowStress: '6',
    arrowGrowth: '3',
    arrowNote:
      'Long-deferred tension fractures into anxious 6-like vigilance, hedging, and worst-case rumination. Stepping into 3 awakens focused self-assertion and clear personal prioritization.',
    houseSummary:
      'Type 9 absorbs atmosphere effortlessly, sensing multiple angles without forcing an abrupt verdict. Fixated, it preserves equilibrium by dimming sharp personal desire, staying parked inside familiar routine until outside friction forces motion.',
    schoolFootnote:
      'Ichazo names Point 9 Indolence; Naranjo defines psychological sloth as self-forgetting and resignation; Almaas centers on the loss of essential Presence and Right Action.',
    attribution: 'Compendium Editorial Desk',
  },
];

const DEFAULT_WINGS: readonly WingProfile[] = [
  {
    code: '1w9',
    core: '1',
    wing: '9',
    center: 'Gut',
    title: 'Measured Idealist',
    pacing: 'Deliberate, restrained, and unhurried',
    tone: 'Cool, principled, and quietly austere',
    expressionShift:
      'The 9 wing softens outward sharpness, pulling moral judgment inward toward calm observation, long-horizon reform, and dry impartiality.',
    unchangedCore:
      'Core 1 Rigorism and Reaction Formation remain intact: inner fault-detection stays active even behind a calm, diplomatic exterior.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '1w2',
    core: '1',
    wing: '2',
    center: 'Gut',
    title: 'Principled Advocate',
    pacing: 'Direct, engaged, and interpersonally active',
    tone: 'Warm yet firm, corrective, and mission-led',
    expressionShift:
      'The 2 wing aims standards directly at people and communities, turning quiet perfectionism into hands-on mentorship, advocacy, and active rescue.',
    unchangedCore:
      'Core 1 Rigorism and Reaction Formation remain intact: relational warmth still operates inside strict boundaries of right and wrong.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '2w1',
    core: '2',
    wing: '1',
    center: 'Heart',
    title: 'Discerning Caretaker',
    pacing: 'Composed, dutiful, and structured',
    tone: 'Proper, conscientious, and quietly protective',
    expressionShift:
      'The 1 wing tempers theatrical affection with ethical restraint, channeling relational attunement into dependable service and clear standards of decency.',
    unchangedCore:
      'Core 2 Indebtedness and Repression remain intact: unspoken expectations of appreciation still anchor the urge to be indispensable.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '2w3',
    core: '2',
    wing: '3',
    center: 'Heart',
    title: 'Magnetic Host',
    pacing: 'Brisk, buoyant, and socially agile',
    tone: 'Persuasive, charismatic, and image-aware',
    expressionShift:
      'The 3 wing amplifies social polish and ambition, directing attunement toward visibility, networking, and winning broad admiration.',
    unchangedCore:
      'Core 2 Indebtedness and Repression remain intact: charm still serves relational leverage while raw personal need stays tucked out of sight.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '3w2',
    core: '3',
    wing: '2',
    center: 'Heart',
    title: 'Engaging Performer',
    pacing: 'Energetic, responsive, and people-facing',
    tone: 'Affable, encouraging, and crowd-savvy',
    expressionShift:
      'The 2 wing wraps competence in personal warmth, building momentum through likability, rapport, and visible emotional generosity.',
    unchangedCore:
      'Core 3 Artifice and Identification remain intact: success metrics still steer how affection and presence are packaged.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '3w4',
    core: '3',
    wing: '4',
    center: 'Heart',
    title: 'Aesthetic Achiever',
    pacing: 'Focused, deliberate, and selectively paced',
    tone: 'Cultured, intense, and self-consciously distinct',
    expressionShift:
      'The 4 wing steers ambition away from mass approval toward prestige, signature craft, and curated originality with emotional depth.',
    unchangedCore:
      'Core 3 Artifice and Identification remain intact: even idiosyncratic style functions as an edited signal of worth and mastery.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '4w3',
    core: '4',
    wing: '3',
    center: 'Heart',
    title: 'Expressive Stylist',
    pacing: 'Animated, ambitious, and visibly dramatic',
    tone: 'Poised, vivid, and keenly aware of audience impact',
    expressionShift:
      'The 3 wing pushes interior longing outward into performance, design, and recognized artistic signature rather than private retreat.',
    unchangedCore:
      'Core 4 Estrangement and Introjection remain intact: external acclaim never fully neutralizes the inner sense of fundamental lack.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '4w5',
    core: '4',
    wing: '5',
    center: 'Heart',
    title: 'Arcane Observer',
    pacing: 'Slow, solitary, and deeply inward',
    tone: 'Spartan, candid, and unvarnished',
    expressionShift:
      'The 5 wing strips away social display, pairing emotional particularity with conceptual inquiry, austere symbolism, and guarded privacy.',
    unchangedCore:
      'Core 4 Estrangement and Introjection remain intact: analysis still orbits personal alienation rather than cool impersonal systems.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '5w4',
    core: '5',
    wing: '4',
    center: 'Head',
    title: 'Iconoclastic Scholar',
    pacing: 'Unrushed, reflective, and nonlinear',
    tone: 'Moody, literary, and darkly wry',
    expressionShift:
      'The 4 wing infuses analytic lucidity with aesthetic intuition and personal voice, favoring eccentric depth over purely technical utility.',
    unchangedCore:
      'Core 5 Insularity and Isolation of Affect remain intact: emotional currents stay carefully examined from behind mental glass.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '5w6',
    core: '5',
    wing: '6',
    center: 'Head',
    title: 'Methodical Analyst',
    pacing: 'Steady, tactical, and disciplined',
    tone: 'Dry, skeptical, and precision-minded',
    expressionShift:
      'The 6 wing sharpens empirical testing and systemic troubleshooting, channeling curiosity toward durable frameworks and verifiable proof.',
    unchangedCore:
      'Core 5 Insularity and Isolation of Affect remain intact: collaboration still stays rationed to protect mental and physical autonomy.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '6w5',
    core: '6',
    wing: '5',
    center: 'Head',
    title: 'Skeptical Sentinel',
    pacing: 'Guarded, investigative, and compact',
    tone: 'Analytical, cautious, and sharply observant',
    expressionShift:
      'The 5 wing pulls vigilance into solitary research and quiet distance, testing threats mentally before seeking outside reassurance.',
    unchangedCore:
      'Core 6 Hyper-Vigilance and Projection remain intact: self-reliance still coexists with chronic rehearsal of unseen risks.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '6w7',
    core: '6',
    wing: '7',
    center: 'Head',
    title: 'Engaged Realist',
    pacing: 'Quick, conversational, and socially nimble',
    tone: 'Candid, witty, and disarmingly self-deprecating',
    expressionShift:
      'The 7 wing relieves heavy dread with humor, camaraderie, and nimble option-gathering while keeping loyalties tightly watched.',
    unchangedCore:
      'Core 6 Hyper-Vigilance and Projection remain intact: levity masks an active radar tracking reliability and shifting alliances.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '7w6',
    core: '7',
    wing: '6',
    center: 'Head',
    title: 'Agile Entertainer',
    pacing: 'Fast, restless, and socially keyed-in',
    tone: 'Playful, inventive, and warmly collaborative',
    expressionShift:
      'The 6 wing adds relational loyalty and comedic self-awareness, anchoring bright synthesis inside lively group rapport and shared plans.',
    unchangedCore:
      'Core 7 Dispersion and Rationalization remain intact: charm and variety still reroute contact away from sustained discomfort.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '7w8',
    core: '7',
    wing: '8',
    center: 'Head',
    title: 'Executive Opportunist',
    pacing: 'Assertive, punchy, and forward-charging',
    tone: 'Blunt, bold, and unapologetically pragmatic',
    expressionShift:
      'The 8 wing gives mental speed real-world bite, turning scattered ideas into high-velocity ventures and unhesitating territorial moves.',
    unchangedCore:
      'Core 7 Dispersion and Rationalization remain intact: sheer force still serves the drive to outrun boredom and limitation.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '8w7',
    core: '8',
    wing: '7',
    center: 'Gut',
    title: 'Audacious Challenger',
    pacing: 'Explosive, expansive, and high-tempo',
    tone: 'Boisterous, daring, and fiercely candid',
    expressionShift:
      'The 7 wing multiplies appetite and reach, pushing sovereignty toward grand risks, rapid pivots, and relentless pursuit of intensity.',
    unchangedCore:
      'Core 8 Overreach and Denial remain intact: constant motion and bravado keep inner fragility firmly locked out of awareness.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '8w9',
    core: '8',
    wing: '9',
    center: 'Gut',
    title: 'Grounded Sovereign',
    pacing: 'Steady, weighty, and economically paced',
    tone: 'Measured, laconic, and quietly immovable',
    expressionShift:
      'The 9 wing strips away unnecessary noise, concentrating force into calm endurance, strategic patience, and decisive interventions.',
    unchangedCore:
      'Core 8 Overreach and Denial remain intact: control remains non-negotiable whenever territory or autonomy is tested.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '9w8',
    core: '9',
    wing: '8',
    center: 'Gut',
    title: 'Stoic Referee',
    pacing: 'Even, unhurried, yet capable of sudden firmness',
    tone: 'Matter-of-fact, blunt, and unobtrusively solid',
    expressionShift:
      'The 8 wing supplies sharper boundaries and visceral pushback, pairing receptive calm with unmistakable refusal to be cornered.',
    unchangedCore:
      'Core 9 Inertia and Narcotization remain intact: energy still conserves itself until friction crosses an internal threshold.',
    attribution: 'Compendium Editorial Desk',
  },
  {
    code: '9w1',
    core: '9',
    wing: '1',
    center: 'Gut',
    title: 'Orderly Peacemaker',
    pacing: 'Gentle, steady, and methodically structured',
    tone: 'Tactful, lucid, and quietly principled',
    expressionShift:
      'The 1 wing adds moral proportion and clean aesthetics, shaping receptivity into calm stewardship, fair mediation, and orderly craft.',
    unchangedCore:
      'Core 9 Inertia and Narcotization remain intact: polite idealism can still defer sharp personal reckoning or decisive conflict.',
    attribution: 'Compendium Editorial Desk',
  },
];

const DEFAULT_INSTINCTS: readonly InstinctDriveProfile[] = [
  {
    id: 'sp',
    code: 'SP',
    name: 'Self-Preservation',
    primaryArena: 'Body rhythm, material buffer, shelter, energy economy, and daily maintenance',
    houseThesis:
      'Self-Preservation tracks whether resources, health, and physical footing hold steady. It is not mere caution or introversion; it is an automatic vigilance over tangible limits, comfort thresholds, and sustainable stamina.',
    stackingMechanics:
      'When dominant, practical stability frames every decision before social or erotic bids register. When secondary, it grounds the dominant drive with follow-through. When blind, fatigue, clutter, finances, or bodily neglect accumulate quietly until crisis forces attention.',
    counterTypeTension:
      'In expressive or aggressive cores, SP dials down outward display and redirects passion into private endurance, self-sufficiency, or quiet grit.',
    blindSpotCost:
      'Chronic disregard of pacing, sleep, financial buffers, and domestic order, often dismissed as mundane until collapse demands repair.',
    schoolFootnote:
      'Luckovich emphasizes SP as energy preservation and bodily boundary; Chestnut treats SP subtypes as distinct instinct-modified passions derived from Naranjo’s clinical seminars.',
  },
  {
    id: 'so',
    code: 'SO',
    name: 'Social',
    primaryArena: 'Belonging, status maps, shared norms, group cohesion, and reciprocal visibility',
    houseThesis:
      'Social monitors where everyone stands inside the human field. It reads unspoken hierarchy, cultural signals, and alliance shifts automatically, regardless of whether the individual enjoys crowds or prefers solitude.',
    stackingMechanics:
      'When dominant, collective framing, reputation, and reading the room run constantly in the background. When secondary, it translates private intensity or practicality into legible contribution. When blind, social timing, subtle cues, and long-term reputation management routinely slip past awareness.',
    counterTypeTension:
      'In withdrawn or defiant cores, SO redirects core fixation toward ideals, public role, or sacrificial contribution, complicating textbook loner stereotypes.',
    blindSpotCost:
      'Underestimating political friction, failing to maintain networks, or coming across detached from shared context even when intentions are sincere.',
    schoolFootnote:
      'Luckovich separates SO from extroversion or politics alone, pointing to constant attunement to mutual contribution and relational maps; Naranjo links SO subtypes to collective prestige and participation.',
  },
  {
    id: 'sx',
    code: 'SX',
    name: 'Sexual',
    primaryArena: 'Erotic charge, sensual desire, attraction, display, merger, and visceral polarity',
    houseThesis:
      'Sexual is rooted in the erotic drive: bodily arousal, desire, seduction, and the pull to fuse with what electrifies the senses. Beyond literal sex, that erotic voltage spills into fixation, rivalry, and creative obsession, scanning continuously for living heat capable of shattering ordinary distance.',
    stackingMechanics:
      'When dominant, erotic tension and desire organize attention first; emotional flatness feels deadening, and energy surges around magnetic attraction, pursuit, and charged pairings. When secondary, it lends sensual edge and heat to stability or belonging. When blind, erotic signaling, direct flirtation, and raw bodily polarity are easily muted in favor of polite neutrality.',
    counterTypeTension:
      'In dutiful or fearful cores, SX overrides restraint with unmistakable erotic display, bold seduction, sharp confrontation, or a fierce hunger for naked honesty and merger.',
    blindSpotCost:
      'Difficulty radiating erotic presence, initiating sensual pursuit, or staying inside heated attraction and direct desire without retreating into safe detachment.',
    schoolFootnote:
      'Luckovich grounds SX in biological mating, erotic display, and energetic hooking rather than generic one-to-one bonding; Naranjo and Chestnut trace how erotic hunger bends each passion toward fusion, possession, or rivalry.',
  },
];

const DEFAULT_HOUSE_PAGE: HousePageData = {
  eyebrow: 'Primary Authority · Compendium Framework',
  title: 'Enneagram of Ideas',
  lead: 'This page holds the Compendium’s own structural reading of the Enneagram. Secondary school citations sit below it in Author Perspectives and in collapsed footnotes across the Glossary and Point Table.',
  blocks: [
    {
      id: 'house-thesis-1',
      kind: 'thesis',
      label: 'Thesis I',
      heading: 'Structure Precedes Surface Style',
      body: 'Personality traits, aesthetic preferences, and career roles are downstream expressions. Every typing decision inside this archive begins with which center reacts first under friction, which fixation defends that center, and which virtue emerges once defensive contraction relaxes.',
      order: 0,
    },
    {
      id: 'house-thesis-2',
      kind: 'principle',
      label: 'Principle II',
      heading: 'Virtue and Fixation Operate as Paired Polarities',
      body: 'Every point carries a functional virtue alongside a structural fixation. Calibration turns into Rigorism when precision forgets grace; Lucidity turns into Insularity when clarity walls out contact. Neither side is moral praise or blame; both describe how attention organizes energy.',
      order: 1,
    },
    {
      id: 'house-note-3',
      kind: 'observation',
      label: 'Method Note III',
      heading: 'Evidence Over Stereotype',
      body: 'A dramatic anecdote shows a moment, never a type. Reliable records track recurring defense patterns, involuntary pacing, center dominance, and blind-spot omissions across ordinary and stressful contexts alike. Wings tilt tone; instincts redirect arena; neither replaces the core fixation.',
      order: 2,
    },
    {
      id: 'house-note-4',
      kind: 'note',
      label: 'Hierarchy IV',
      heading: 'How the Compendium Framework Relates to Secondary Schools',
      body: 'Classic teachers illuminate distinct facets of the map yet contradict one another on terminology, arrow directions, and subtype labels. The Compendium preserves those schools faithfully in Author Perspectives while maintaining one crisp, consistent vocabulary across the Enneagram of Ideas, Glossary, and Point Table.',
      order: 3,
    },
  ],
};

const DEFAULT_PERSPECTIVES: readonly AuthorPerspective[] = [
  {
    id: 'ichazo',
    slug: 'oscar-ichazo',
    author: 'Oscar Ichazo',
    tradition: 'Arica Proto-Analysis',
    era: '1970s',
    focusTag: 'Origin & Polarity',
    portraitUrl: '',
    framingNote:
      'Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.',
    overview:
      'Oscar Ichazo synthesized the earliest modern personality Enneagram in Arica, Chile, mapping nine ego fixations alongside nine emotional passions, nine Holy Ideas, and nine stabilizing virtues. His model treated character patterns as specific cognitive errors acquired in early life rather than permanent identity labels.',
    centersView:
      'Divides the organism into Conservation (Gut), Relation (Heart), and Adaptation (Head) domains anchored in specific somatic points.',
    passionsView:
      'Maps nine emotional passions (Anger, Pride, Deceit, Envy, Avarice, Fear, Gluttony, Lust, Indolence) as traps of lower ego.',
    fixationsView:
      'Defines nine cognitive fixations (Resentment through Indolence) paired against nine objective Holy Ideas.',
    virtuesView:
      'Treats virtues as direct stabilizing qualities recovered once passion loosens its grip.',
    keyWorks:
      'Interviews with Oscar Ichazo (1982); The Nine Enneagons of the Human Mind (Arica training transcripts); Letters to the Transpersonal Community (1991).',
    tensions:
      'Ichazo framed the typology inside a broader metaphysical training system and frequently resisted later psychological adaptations. The House framework retains his crisp structural polarity while dropping esoteric terminology that obscures direct observation.',
    houseContrast:
      'Compendium preserves Ichazo’s crisp polarity between fixation and virtue while replacing dated moral labels with functional structural terms.',
    relatedCores: ['1', '4', '9'],
    customBlocks: [],
  },
  {
    id: 'naranjo',
    slug: 'claudio-naranjo',
    author: 'Claudio Naranjo',
    tradition: 'SAT / Characterology',
    era: '1970s to 2010s',
    focusTag: 'Clinical Character',
    portraitUrl: '',
    framingNote:
      'Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.',
    overview:
      'Psychiatrist Claudio Naranjo introduced Ichazo’s framework to North America and Europe, translating the nine points into detailed clinical character portraits grounded in Gestalt therapy, psychoanalysis, and defense mechanisms. His workshops also laid the foundation for the twenty-seven instinctual subtype descriptions.',
    centersView:
      'Links the three centers to clinical defense styles, temperament clusters, and somatic vitality.',
    passionsView:
      'Places the emotional passion at the diagnostic core of character neurosis, prioritizing affect over behavioral lists.',
    fixationsView:
      'Connects cognitive distortions directly to psychiatric syndromes and early relational deprivation.',
    virtuesView:
      'Frames virtue clinically as psychological sobriety emerging when character armor dissolves.',
    keyWorks:
      'Character and Neurosis: An Integrative View (1994); Transformation Through Insight (1997); Enneatype Structures (1990).',
    tensions:
      'Naranjo’s clinical language emphasizes extreme pathology and defensive exaggeration, which can cause everyday readers to confuse healthy adaptation with mis-typing. House notes temper his diagnostic edge for balanced archival description.',
    houseContrast:
      'House notes adopt Naranjo’s anti-cosmetic rigor while tempering overly pathologizing phrasing for neutral archival description.',
    relatedCores: ['2', '6', '8'],
    customBlocks: [],
  },
  {
    id: 'almaas',
    slug: 'a-h-almaas',
    author: 'A. H. Almaas',
    tradition: 'Diamond Approach',
    era: '1990s to Present',
    focusTag: 'Essential Inquiry',
    portraitUrl: '',
    framingNote:
      'Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.',
    overview:
      'A. H. Almaas (Hameed Ali) brought contemplative depth psychology to the nine points, treating each fixation as a specific misunderstanding of objective reality. Rather than prescribing corrective behaviors, his Diamond Approach investigates the felt sense of deficiency underneath each passion.',
    centersView:
      'Treats centers as experiential lenses through which essential Being either unfolds or contracts into ego identity.',
    passionsView:
      'Views passions as reactive compensation triggered when a specific aspect of objective reality feels lost.',
    fixationsView:
      'Focuses on the specific delusion sustaining each fixation rather than cataloguing outward behaviors.',
    virtuesView:
      'Emphasizes Holy Ideas and Virtues as innate perceptual clarity obscured rather than absent.',
    keyWorks:
      'Facets of Unity: The Enneagram of Holy Ideas (1998); Essence with the Elixir of Enlightenment (1998).',
    tensions:
      'Almaas writes primarily for contemplative practitioners pursuing inner realization rather than comparative typological analysis. The Compendium draws on his precision around delusions while keeping House definitions observable without requiring metaphysical commitment.',
    houseContrast:
      'House reading aligns closely with treating virtue as intact capacity rather than an artificial ideal to perform.',
    relatedCores: ['4', '5', '9'],
    customBlocks: [],
  },
  {
    id: 'palmer',
    slug: 'helen-palmer',
    author: 'Helen Palmer',
    tradition: 'Narrative Tradition',
    era: '1988 to Present',
    focusTag: 'Attention Habits',
    portraitUrl: '',
    framingNote:
      'Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.',
    overview:
      'Helen Palmer popularized the Enneagram through panel interviews where people sharing a core type described their inner attention habits directly. Her Narrative Tradition emphasizes lived speech, pacing, and perceptual focus over written questionnaires or diagnostic labeling.',
    centersView:
      'Frames Gut, Heart, and Head around characteristic shifts of everyday attention and somatic habit.',
    passionsView:
      'Highlights recurring emotional preoccupations observed in panel interviews.',
    fixationsView:
      'Maps mental loops through practical interpersonal patterns and blind-spot habits.',
    virtuesView:
      'Presents virtues as grounded observational freedom available when attention widens.',
    keyWorks:
      'The Enneagram: Understanding Yourself and the Others in Your Life (1988); The Enneagram in Love and Work (1995).',
    tensions:
      'Panel testimony captures vivid tone and self-reporting, yet self-typing can blur adjacent types when participants borrow popular archetypes. The Compendium uses attentional cues as supporting evidence alongside sharper structural tests.',
    houseContrast:
      'Compendium borrows panel-style attention tracking as supplementary evidence while enforcing stricter structural differentiation.',
    relatedCores: ['3', '6', '7'],
    customBlocks: [],
  },
  {
    id: 'riso-hudson',
    slug: 'riso-hudson',
    author: 'Riso & Hudson',
    tradition: 'Enneagram Institute',
    era: '1987 to Present',
    focusTag: 'Levels & Triads',
    portraitUrl: '',
    framingNote:
      'Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.',
    overview:
      'Don Richard Riso and Russ Hudson built the most widely read contemporary Enneagram curriculum, introducing the nine-level continuum of development alongside accessible triad groupings (Hornevian, Harmonic, and Object Relations). Their books shaped much of the modern English vocabulary around wings and arrow movement.',
    centersView:
      'Organizes centers around Instinctive (anger), Feeling (shame), and Thinking (fear) triads plus Hornevian and Harmonic groups.',
    passionsView:
      'Integrates passions inside a nine-level continuum from healthy integration down to entrenched pathology.',
    fixationsView:
      'Emphasizes core fears, core desires, and ego-type loss of balance across developmental levels.',
    virtuesView:
      'Links liberation and integration toward the traditional arrow point and balanced wings.',
    keyWorks:
      'Personality Types (1987, revised 1996); The Wisdom of the Enneagram (1999); Understanding the Enneagram (2000).',
    tensions:
      'Their broad nine-level ladder and popularized core-fear statements occasionally flatten structural distinctions between core types and wings. The Compendium keeps their triad groupings as secondary cross-checks while favoring tighter Compendium definitions.',
    houseContrast:
      'Compendium uses Hornevian and Object-Relations grids as cross-checks while keeping House vocabulary leaner than the nine-level ladder.',
    relatedCores: ['1', '3', '7'],
    customBlocks: [],
  },
  {
    id: 'maitri',
    slug: 'sandra-maitri',
    author: 'Sandra Maitri',
    tradition: 'Spiritual Dimension',
    era: '2000 to Present',
    focusTag: 'Essence & Loss',
    portraitUrl: '',
    framingNote:
      'Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.',
    overview:
      'A senior student of Naranjo and colleague within the Diamond Approach lineage, Sandra Maitri explores how each enneatype emerges from a specific rupture with essential presence. Her writing bridges clinical defense awareness with contemplative attention to felt longing and loss.',
    centersView:
      'Views centers as pathways through which disconnection from Essence crystallizes into felt loss.',
    passionsView:
      'Reads passions as chronic emotional aches echoing perceived abandonment or deficiency.',
    fixationsView:
      'Traces mental fixations to core beliefs about identity and survival.',
    virtuesView:
      'Frames virtue as natural consequence of reconnecting with the corresponding Holy Idea.',
    keyWorks:
      'The Spiritual Dimension of the Enneagram (2000); The Enneagram of Passions and Virtues (2005).',
    tensions:
      'Maitri’s theological and spiritual framing resonates deeply for inner work, though secular researchers may read her language as prescriptive. House entries keep metaphysical premises optional so every reader shares one plain vocabulary.',
    houseContrast:
      'House notes keep metaphysical claims optional so secular and contemplative researchers share one crisp structural lexicon.',
    relatedCores: ['2', '4', '5'],
    customBlocks: [],
  },
  {
    id: 'luckovich',
    slug: 'john-luckovich',
    author: 'John Luckovich',
    tradition: 'Instinctual Drive School',
    era: '2020 to Present',
    focusTag: 'Instinctual Stacking',
    portraitUrl: '',
    framingNote:
      'Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.',
    overview:
      'John Luckovich reframed contemporary instinct theory by drawing a crisp boundary between biological survival drives (Self-Preservation, Social, Sexual) and core Enneagram character fixations. His model critiques caricature-driven subtype lists in favor of observing dominant, secondary, and blind instinctual arenas independently.',
    centersView:
      'Draws a firm line separating survival instincts from core center fixations so neither gets conflated.',
    passionsView:
      'Treats passion as colored by instinctual energy flow without creating wholly separate mini-types.',
    fixationsView:
      'Critiques stereotype-heavy subtype profiles in favor of tracking dominant vs. blind survival drives.',
    virtuesView:
      'Positions presence as noticing raw instinctual urgency without acting out compulsive defense.',
    keyWorks:
      'The Instinctual Drives and the Enneagram (2021); collaborative lectures on instinctual stacking and blind-spot mechanics.',
    tensions:
      'Strict decoupling of instincts from subtypes clarifies stacking analysis, yet readers coming from Naranjo or Chestnut may find traditional counter-type contrasts underplayed. The House Library reads both lenses side by side without collapsing them.',
    houseContrast:
      'House Instinctual Drives adopt Luckovich’s clean separation of stacking mechanics from surface personality stereotypes.',
    relatedCores: ['5', '7', '8'],
    customBlocks: [],
  },
  {
    id: 'chestnut',
    slug: 'beatrice-chestnut',
    author: 'Beatrice Chestnut',
    tradition: 'Naranjo Subtype Lineage',
    era: '2013 to Present',
    focusTag: '27 Subtypes',
    portraitUrl: '',
    framingNote:
      'Secondary historical reference. Where terms diverge, the Compendium House Page and Virtues & Fixations Glossary take precedence.',
    overview:
      'Beatrice Chestnut brought Claudio Naranjo’s twenty-seven subtype portraits to a broad international audience, highlighting counter-type variations where instinctual energy flips a core type’s outward demeanor. Her work gives practical clarity to why two people sharing one core number can appear starkly different on the surface.',
    centersView:
      'Combines center triads with 27 vivid instinctual subtype portraits rooted in Naranjo’s workshops.',
    passionsView:
      'Tracks how each passion merges with SP, SO, or SX to yield three sharply distinct expressions per core type.',
    fixationsView:
      'Highlights counter-type dynamics where instinct flips outward behavior against standard expectations.',
    virtuesView:
      'Frames growth around naming the subtype’s specific distortion and stepping toward conscious counterbalance.',
    keyWorks:
      'The Complete Enneagram (2013); The 9 Types of Leadership (2017); The Enneagram Guide to Waking Up (2021, with Uranio Paes).',
    tensions:
      'Treating the 27 subtypes as sharply bounded character types can obscure core type structure and downplay secondary/blind stacking order. The Compendium preserves her counter-type tension insight while resisting rigid subtype boxing.',
    houseContrast:
      'Compendium retains Chestnut’s counter-type insight as useful contrast while warning against over-rigid subtype boxing.',
    relatedCores: ['2', '4', '6'],
    customBlocks: [],
  },
];

const DEFAULT_GLOSSARY: readonly GlossaryHouseEntry[] = [
  {
    id: 'calibration-1',
    term: 'Calibration',
    point: '1',
    center: 'Gut',
    role: 'Virtue',
    houseDefinition:
      'Measuring reality, ethics, or craft against an internal standard so errors are corrected before they compound.',
    schoolFootnote: 'Ichazo pairs Point 1 with Perfection and Serenity; Naranjo links clear discernment to ethical proportion.',
  },
  {
    id: 'rigorism-1',
    term: 'Rigorism',
    point: '1',
    center: 'Gut',
    role: 'Fixation',
    houseDefinition:
      'Strict adherence to rules, form, or moral precision at the expense of flexibility or grace.',
    schoolFootnote: 'Corresponds to Ichazo’s Resentment and Riso-Hudson’s punitive inner critic.',
  },
  {
    id: 'sovereignty-8',
    term: 'Sovereignty',
    point: '8',
    center: 'Gut',
    role: 'Virtue',
    houseDefinition:
      'Self-rule, bodily autonomy, and unborrowed authority in the face of pressure.',
    schoolFootnote: 'Reflects the protective clarity underlying Almaas’s Holy Truth and Ichazo’s Innocence.',
  },
  {
    id: 'overreach-8',
    term: 'Overreach',
    point: '8',
    center: 'Gut',
    role: 'Fixation',
    houseDefinition:
      'Pushing force, control, or territory past natural limits; escalating before checking necessity.',
    schoolFootnote: 'Maps to Naranjo’s Excess/Lust and Ichazo’s Vengeance fixation.',
  },
  {
    id: 'receptivity-9',
    term: 'Receptivity',
    point: '9',
    center: 'Gut',
    role: 'Virtue',
    houseDefinition:
      'Openness to environment, others’ states, and whole-field patterns without immediate resistance.',
    schoolFootnote: 'Mirrors the unhurried spaciousness behind Ichazo’s Right Action and Almaas’s Holy Love.',
  },
  {
    id: 'inertia-9',
    term: 'Inertia',
    point: '9',
    center: 'Gut',
    role: 'Fixation',
    houseDefinition:
      'Resistance to motion or change; staying parked in comfort, habit, or deferral until forced out.',
    schoolFootnote: 'Parallel to Ichazo’s Indolence and Naranjo’s psychological sloth.',
  },
  {
    id: 'attunement-2',
    term: 'Attunement',
    point: '2',
    center: 'Heart',
    role: 'Virtue',
    houseDefinition:
      'Perceiving another person’s needs, mood, or relational bids with high sensitivity.',
    schoolFootnote: 'Corresponds to the clean empathetic presence beneath Ichazo’s Humility.',
  },
  {
    id: 'indebtedness-2',
    term: 'Indebtedness',
    point: '2',
    center: 'Heart',
    role: 'Fixation',
    houseDefinition:
      'Organizing connection around obligation, unspoken favors, or earned belonging.',
    schoolFootnote: 'Links to Ichazo’s Flattery and Naranjo’s manipulative Pride.',
  },
  {
    id: 'efficacy-3',
    term: 'Efficacy',
    point: '3',
    center: 'Heart',
    role: 'Virtue',
    houseDefinition:
      'Translating goals into visible results, competence, and adaptable execution.',
    schoolFootnote: 'Aligns with grounded Veracity when execution serves genuine truth.',
  },
  {
    id: 'artifice-3',
    term: 'Artifice',
    point: '3',
    center: 'Heart',
    role: 'Fixation',
    houseDefinition:
      'Curating persona, polish, or presentation to match an audience’s metric of success.',
    schoolFootnote: 'Echoes Ichazo’s Vanity and Naranjo’s self-deceiving marketing orientation.',
  },
  {
    id: 'interiority-4',
    term: 'Interiority',
    point: '4',
    center: 'Heart',
    role: 'Virtue',
    houseDefinition:
      'Sustained attention to private depth, longing, and symbolic meaning.',
    schoolFootnote: 'Parallels Almaas’s Holy Origin and the emotional honesty of Equanimity.',
  },
  {
    id: 'estrangement-4',
    term: 'Estrangement',
    point: '4',
    center: 'Heart',
    role: 'Fixation',
    houseDefinition:
      'Experiencing oneself or one’s life as fundamentally apart, missing, or unmirrored.',
    schoolFootnote: 'Reflects Ichazo’s Melancholy and Naranjo’s comparative Envy.',
  },
  {
    id: 'lucidity-5',
    term: 'Lucidity',
    point: '5',
    center: 'Head',
    role: 'Virtue',
    houseDefinition:
      'Clear, unsentimental diagnosis and conceptual separation from noise.',
    schoolFootnote: 'Resonates with Ichazo’s Non-Attachment and Almaas’s Holy Omniscience.',
  },
  {
    id: 'insularity-5',
    term: 'Insularity',
    point: '5',
    center: 'Head',
    role: 'Fixation',
    houseDefinition:
      'Sealing off energy, attention, and life space to protect finite reserves from demand.',
    schoolFootnote: 'Maps to Ichazo’s Stinginess and Naranjo’s avaricious withdrawal.',
  },
  {
    id: 'verification-6',
    term: 'Verification',
    point: '6',
    center: 'Head',
    role: 'Virtue',
    houseDefinition:
      'Testing claims, loyalties, and blind spots before placing weight on them.',
    schoolFootnote: 'Expresses the sober discernment underlying Ichazo’s Courage and Faith.',
  },
  {
    id: 'hyper-vigilance-6',
    term: 'Hyper-Vigilance',
    point: '6',
    center: 'Head',
    role: 'Fixation',
    houseDefinition:
      'Sustained threat-scanning and mental rehearsal that treats safety as temporary.',
    schoolFootnote: 'Corresponds to Ichazo’s Cowardice and Riso-Hudson’s anxious projection.',
  },
  {
    id: 'synthesis-7',
    term: 'Synthesis',
    point: '7',
    center: 'Head',
    role: 'Virtue',
    houseDefinition:
      'Connecting disparate ideas, scenarios, and fields into workable forward motion.',
    schoolFootnote: 'Pairs with Ichazo’s Sobriety and Holy Plan when curiosity stays anchored.',
  },
  {
    id: 'dispersion-7',
    term: 'Dispersion',
    point: '7',
    center: 'Head',
    role: 'Fixation',
    houseDefinition:
      'Spreading focus across options, escapes, or plans to avoid constraint or pain.',
    schoolFootnote: 'Reflects Ichazo’s Planning and Naranjo’s Gluttony.',
  },
];

const DEFAULT_MATRIX: readonly MatrixHouseRow[] = [
  {
    core: '1',
    center: 'Gut',
    pairLabel: 'Calibration / Rigorism',
    houseVirtue: 'Proportion, ethical discernment, and refining real error before it compounds.',
    houseFixation: 'Moral rigidity and veiled resentment when actuality misses the internal rule.',
    schoolFootnote: 'Ichazo: Resentment / Serenity. Naranjo: Reaction formation.',
  },
  {
    core: '2',
    center: 'Heart',
    pairLabel: 'Attunement / Indebtedness',
    houseVirtue: 'Direct relational responsiveness without keeping an unspoken score.',
    houseFixation: 'Securing belonging through favors, compliance, and hidden obligation.',
    schoolFootnote: 'Ichazo: Flattery / Humility. Naranjo: Pride.',
  },
  {
    core: '3',
    center: 'Heart',
    pairLabel: 'Efficacy / Artifice',
    houseVirtue: 'Competent, candid execution aligned with objective reality.',
    houseFixation: 'Editing persona and output to mirror whatever metric buys status.',
    schoolFootnote: 'Ichazo: Vanity / Veracity. Naranjo: Deceit.',
  },
  {
    core: '4',
    center: 'Heart',
    pairLabel: 'Interiority / Estrangement',
    houseVirtue: 'Unsparing emotional honesty and sustained contact with symbolic depth.',
    houseFixation: 'Turning perceived difference into permanent exile and comparative lack.',
    schoolFootnote: 'Ichazo: Melancholy / Equanimity. Naranjo: Envy.',
  },
  {
    core: '5',
    center: 'Head',
    pairLabel: 'Lucidity / Insularity',
    houseVirtue: 'Unsentimental structural clarity separated cleanly from reactive noise.',
    houseFixation: 'Hoarding energy and postponing contact inside barricaded mental models.',
    schoolFootnote: 'Ichazo: Stinginess / Non-Attachment. Naranjo: Avarice.',
  },
  {
    core: '6',
    center: 'Head',
    pairLabel: 'Verification / Hyper-Vigilance',
    houseVirtue: 'Reliable testing of evidence, structure, and unspoken risk.',
    houseFixation: 'Endless threat rehearsal that undermines trust in present ground.',
    schoolFootnote: 'Ichazo: Cowardice / Courage. Naranjo: Fear & projection.',
  },
  {
    core: '7',
    center: 'Head',
    pairLabel: 'Synthesis / Dispersion',
    houseVirtue: 'Agile integration of distant ideas into durable forward movement.',
    houseFixation: 'Keeping every escape hatch ajar to outrun limitation or flatness.',
    schoolFootnote: 'Ichazo: Planning / Sobriety. Naranjo: Gluttony.',
  },
  {
    core: '8',
    center: 'Gut',
    pairLabel: 'Sovereignty / Overreach',
    houseVirtue: 'Unborrowed authority and direct embodied candor under pressure.',
    houseFixation: 'Escalating force and control prematurely to deny vulnerability.',
    schoolFootnote: 'Ichazo: Vengeance / Innocence. Naranjo: Lust & denial.',
  },
  {
    core: '9',
    center: 'Gut',
    pairLabel: 'Receptivity / Inertia',
    houseVirtue: 'Calm whole-field awareness that takes decisive action when needed.',
    houseFixation: 'Dimming sharp personal desire to stay cushioned inside familiar routine.',
    schoolFootnote: 'Ichazo: Indolence / Action. Naranjo: Sloth.',
  },
];

function normalizeLegacyFrameworkTerms(value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(normalizeLegacyFrameworkTerms);
    return;
  }
  if (!value || typeof value !== 'object') return;

  const record = value as Record<string, unknown>;
  for (const [key, child] of Object.entries(record)) {
    const stableKey = key.toLowerCase();
    if (
      typeof child === 'string' &&
      !['id', 'slug', 'code', 'url', 'src', 'path'].includes(stableKey) &&
      !stableKey.endsWith('url')
    ) {
      record[key] = child
        .replace(/\bCompendium House Page\b/gi, 'Enneagram of Ideas page')
        .replace(/\bHouse Page\b/gi, 'Enneagram of Ideas')
        .replace(/\bHouse Framework\b/gi, 'Compendium Framework')
        .replace(/\bHouse Notes\b/gi, 'Compendium notes')
        .replace(/\bHouse Note\b/gi, 'Compendium Note')
        .replace(/\bHouse Definitions\b/gi, 'Compendium definitions')
        .replace(/\bHouse Definition\b/gi, 'Compendium definition')
        .replace(/\bHouse Reading\b/gi, 'Compendium reading')
        .replace(/\bHouse Vocabulary\b/gi, 'Compendium vocabulary')
        .replace(/\bHouse Entries\b/gi, 'Compendium entries')
        .replace(/\bHouse Library\b/gi, 'Compendium Library')
        .replace(/\bHouse Instinctual Drives\b/gi, 'Compendium Instinctual Drives')
        .replace(/\bHouse Thesis\b/gi, 'Compendium Thesis')
        .replace(/\bHouse Glossary\b/gi, 'Compendium Glossary')
        .replace(/\bHouse Tensions\b/gi, 'Compendium Tensions')
        .replace(/\bHouse Virtue Reading\b/gi, 'Compendium Virtue Reading')
        .replace(/\bHouse Fixation Reading\b/gi, 'Compendium Fixation Reading')
        .replace(/\bHouse\b/gi, 'Compendium Framework');
    } else {
      normalizeLegacyFrameworkTerms(child);
    }
  }
}

function cloneDefaults(): LibraryV2State {
  const defaults: LibraryV2State = {
    header: { ...DEFAULT_HEADER },
    cardLabels: DEFAULT_CARD_LABELS.map((c) => ({ ...c })),
    triads: DEFAULT_TRIADS.map((system) => ({
      ...system,
      groups: system.groups.map((group) => ({
        ...group,
        points: [...group.points],
      })),
    })),
    coreTypes: DEFAULT_CORE_TYPES.map((c) => ({ ...c })),
    wings: DEFAULT_WINGS.map((w) => ({ ...w })),
    instincts: DEFAULT_INSTINCTS.map((i) => ({ ...i })),
    house: {
      ...DEFAULT_HOUSE_PAGE,
      blocks: DEFAULT_HOUSE_PAGE.blocks.map((b) => ({ ...b })),
    },
    perspectives: DEFAULT_PERSPECTIVES.map((p) => ({ ...p })),
    glossary: DEFAULT_GLOSSARY.map((g) => ({ ...g })),
    matrix: DEFAULT_MATRIX.map((m) => ({ ...m })),
    tritypes: getDefaultTrifixContent(),
  };
  normalizeLegacyFrameworkTerms(defaults);
  return defaults;
}

export function getDefaultLibraryV2(): LibraryV2State {
  return cloneDefaults();
}

function safeStr(val: unknown, fallback: string, maxLen = 2000): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function isCoreType(value: unknown): value is CoreType {
  return (
    typeof value === 'string' &&
    ['1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(value)
  );
}

function applyLegacyGlossaryArray(
  target: GlossaryHouseEntry[],
  rawGlossaryGroups: unknown,
): GlossaryHouseEntry[] {
  if (!Array.isArray(rawGlossaryGroups)) return target;
  const defs = new Map<string, string>();
  for (const group of rawGlossaryGroups) {
    if (!group || typeof group !== 'object') continue;
    const terms = (group as { terms?: unknown }).terms;
    if (!Array.isArray(terms)) continue;
    for (const term of terms) {
      if (!term || typeof term !== 'object') continue;
      const t = term as Record<string, unknown>;
      if (typeof t.id === 'string' && typeof t.definition === 'string' && t.definition.trim()) {
        defs.set(t.id, t.definition.trim().slice(0, 800));
      }
    }
  }
  if (defs.size === 0) return target;
  return target.map((entry) =>
    defs.has(entry.id) ? { ...entry, houseDefinition: defs.get(entry.id)! } : entry,
  );
}

export function sanitizeLibraryV2State(raw: unknown): LibraryV2State {
  const defaults = cloneDefaults();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;

  if (obj.header && typeof obj.header === 'object') {
    const h = obj.header as Record<string, unknown>;
    defaults.header = {
      kicker: safeStr(h.kicker, defaults.header.kicker, 120),
      title: safeStr(h.title, defaults.header.title, 120),
      subtitle: safeStr(h.subtitle, defaults.header.subtitle, 360),
    };
  }

  if (Array.isArray(obj.triads)) {
    const patches = new Map<string, Record<string, unknown>>();
    for (const item of obj.triads) {
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as { id?: unknown }).id === 'string'
      ) {
        patches.set((item as { id: string }).id, item as Record<string, unknown>);
      }
    }
    defaults.triads = defaults.triads.map((base) => {
      const patch = patches.get(base.id);
      if (!patch) return base;
      const groupPatches = new Map<string, Record<string, unknown>>();
      if (Array.isArray(patch.groups)) {
        for (const item of patch.groups) {
          if (
            item &&
            typeof item === 'object' &&
            typeof (item as { id?: unknown }).id === 'string'
          ) {
            groupPatches.set((item as { id: string }).id, item as Record<string, unknown>);
          }
        }
      }
      return {
        ...base,
        title: safeStr(patch.title, base.title, 140),
        description:
          typeof patch.description === 'string'
            ? patch.description.trim().slice(0, 1200)
            : base.description,
        groups: base.groups.map((group) => {
          const groupPatch = groupPatches.get(group.id);
          if (!groupPatch) return group;
          const points = Array.isArray(groupPatch.points)
            ? groupPatch.points.filter(isCoreType)
            : [];
          return {
            ...group,
            label: safeStr(groupPatch.label, group.label, 80),
            points:
              points.length === 3 && new Set(points).size === 3
                ? points
                : [...group.points],
            description: safeStr(groupPatch.description, group.description, 800),
          };
        }),
      };
    });
  }

  if (Array.isArray(obj.coreTypes)) {
    const patchByType = new Map<string, Record<string, unknown>>();
    for (const item of obj.coreTypes) {
      if (item && typeof item === 'object' && typeof (item as { type?: unknown }).type === 'string') {
        patchByType.set((item as { type: string }).type, item as Record<string, unknown>);
      }
    }
    defaults.coreTypes = defaults.coreTypes.map((base) => {
      const p = patchByType.get(base.type);
      if (!p) return base;
      return {
        ...base,
        label: safeStr(p.label, base.label, 60),
        epithet: safeStr(p.epithet, base.epithet, 100),
        coreFixation: safeStr(p.coreFixation, base.coreFixation, 140),
        virtue: safeStr(p.virtue, base.virtue, 80),
        passion: safeStr(p.passion, base.passion, 100),
        defenseMechanism: safeStr(p.defenseMechanism, base.defenseMechanism, 100),
        arrowNote: safeStr(p.arrowNote, base.arrowNote, 600),
        houseSummary: safeStr(p.houseSummary, base.houseSummary, 1000),
        schoolFootnote: safeStr(p.schoolFootnote, base.schoolFootnote, 600),
        attribution: safeStr(p.attribution, base.attribution, 80),
      };
    });
  }

  if (Array.isArray(obj.wings)) {
    const patchByCode = new Map<string, Record<string, unknown>>();
    for (const item of obj.wings) {
      if (item && typeof item === 'object' && typeof (item as { code?: unknown }).code === 'string') {
        patchByCode.set((item as { code: string }).code, item as Record<string, unknown>);
      }
    }
    defaults.wings = defaults.wings.map((base) => {
      const p = patchByCode.get(base.code);
      if (!p) return base;
      return {
        ...base,
        title: safeStr(p.title, base.title, 100),
        pacing: safeStr(p.pacing, base.pacing, 160),
        tone: safeStr(p.tone, base.tone, 160),
        expressionShift: safeStr(p.expressionShift, base.expressionShift, 600),
        unchangedCore: safeStr(p.unchangedCore, base.unchangedCore, 600),
        attribution: safeStr(p.attribution, base.attribution, 80),
      };
    });
  }

  if (Array.isArray(obj.instincts)) {
    const patchById = new Map<string, Record<string, unknown>>();
    for (const item of obj.instincts) {
      if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
        patchById.set((item as { id: string }).id, item as Record<string, unknown>);
      }
    }
    defaults.instincts = defaults.instincts.map((base) => {
      const p = patchById.get(base.id);
      if (!p) return base;
      return {
        ...base,
        name: safeStr(p.name, base.name, 80),
        primaryArena: safeStr(p.primaryArena, base.primaryArena, 260),
        houseThesis: safeStr(p.houseThesis, base.houseThesis, 1000),
        stackingMechanics: safeStr(p.stackingMechanics, base.stackingMechanics, 800),
        counterTypeTension: safeStr(p.counterTypeTension, base.counterTypeTension, 600),
        blindSpotCost: safeStr(p.blindSpotCost, base.blindSpotCost, 500),
        schoolFootnote: safeStr(p.schoolFootnote, base.schoolFootnote, 600),
      };
    });
  }

  if (obj.house && typeof obj.house === 'object') {
    const h = obj.house as Record<string, unknown>;
    let blocks = defaults.house.blocks;
    if (Array.isArray(h.blocks)) {
      const validKinds: readonly HouseBlockKind[] = [
        'thesis',
        'principle',
        'note',
        'observation',
      ];
      blocks = h.blocks
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x, idx) => ({
          id: safeStr(x.id, `house-block-${idx + 1}`, 80),
          kind: validKinds.includes(x.kind as HouseBlockKind)
            ? (x.kind as HouseBlockKind)
            : 'note',
          label: safeStr(x.label, 'House Note', 60),
          heading: safeStr(x.heading, 'Untitled Note', 180),
          body: safeStr(x.body, '', 2400),
          order: typeof x.order === 'number' && Number.isFinite(x.order) ? x.order : idx,
        }))
        .sort((a, b) => a.order - b.order)
        .map((b, i) => ({ ...b, order: i }));
    }
    defaults.house = {
      eyebrow: safeStr(h.eyebrow, defaults.house.eyebrow, 120),
      title: safeStr(h.title, defaults.house.title, 140),
      lead: safeStr(h.lead, defaults.house.lead, 500),
      blocks,
    };
  }

  if (Array.isArray(obj.perspectives)) {
    const patchById = new Map<string, Record<string, unknown>>();
    for (const item of obj.perspectives) {
      if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
        patchById.set((item as { id: string }).id, item as Record<string, unknown>);
      }
    }
    defaults.perspectives = defaults.perspectives.map((base) => {
      const p = patchById.get(base.id);
      if (!p) return base;
      const customBlocks: AuthorCustomBlock[] = Array.isArray(p.customBlocks)
        ? p.customBlocks
            .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
            .map((b, idx) => ({
              id: safeStr(b.id, `${base.id}-block-${idx + 1}`, 64),
              label: safeStr(b.label, 'Note', 60),
              heading: safeStr(b.heading, 'Untitled Section', 120),
              body: safeStr(b.body, '', 2400),
              order: typeof b.order === 'number' && Number.isFinite(b.order) ? b.order : idx,
            }))
            .sort((a, b) => a.order - b.order)
            .map((b, i) => ({ ...b, order: i }))
        : base.customBlocks ?? [];
      const relatedCores: CoreType[] = Array.isArray(p.relatedCores)
        ? p.relatedCores.filter(
            (c): c is CoreType =>
              typeof c === 'string' && ['1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(c),
          )
        : base.relatedCores ?? [];
      return {
        ...base,
        slug: safeStr(p.slug, base.slug ?? base.id, 80),
        author: safeStr(p.author, base.author, 80),
        tradition: safeStr(p.tradition, base.tradition, 100),
        era: safeStr(p.era, base.era, 60),
        focusTag: safeStr(p.focusTag, base.focusTag ?? 'Secondary School', 60),
        portraitUrl: safeStr(p.portraitUrl, base.portraitUrl ?? '', 500),
        framingNote: safeStr(p.framingNote, base.framingNote ?? '', 360),
        overview: safeStr(p.overview, base.overview ?? '', 2400),
        centersView: safeStr(p.centersView, base.centersView, 800),
        passionsView: safeStr(p.passionsView, base.passionsView, 800),
        fixationsView: safeStr(p.fixationsView, base.fixationsView, 800),
        virtuesView: safeStr(p.virtuesView, base.virtuesView, 800),
        keyWorks: safeStr(p.keyWorks, base.keyWorks ?? '', 1200),
        tensions: safeStr(p.tensions, base.tensions ?? '', 1400),
        houseContrast: safeStr(p.houseContrast, base.houseContrast, 800),
        relatedCores,
        customBlocks,
      };
    });
  }

  if (Array.isArray(obj.glossary)) {
    const first = obj.glossary[0];
    if (first && typeof first === 'object' && 'terms' in first) {
      defaults.glossary = applyLegacyGlossaryArray(defaults.glossary, obj.glossary);
    } else {
      const patchById = new Map<string, Record<string, unknown>>();
      for (const item of obj.glossary) {
        if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
          patchById.set((item as { id: string }).id, item as Record<string, unknown>);
        }
      }
      defaults.glossary = defaults.glossary.map((base) => {
        const p = patchById.get(base.id);
        if (!p) return base;
        return {
          ...base,
          houseDefinition: safeStr(
            p.houseDefinition ?? p.definition,
            base.houseDefinition,
            800,
          ),
          schoolFootnote: safeStr(p.schoolFootnote, base.schoolFootnote, 600),
        };
      });
    }
  }

  if (Array.isArray(obj.matrix)) {
    const patchByCore = new Map<string, Record<string, unknown>>();
    for (const item of obj.matrix) {
      if (item && typeof item === 'object' && typeof (item as { core?: unknown }).core === 'string') {
        patchByCore.set((item as { core: string }).core, item as Record<string, unknown>);
      }
    }
    defaults.matrix = defaults.matrix.map((base) => {
      const p = patchByCore.get(base.core);
      if (!p) return base;
      return {
        ...base,
        pairLabel: safeStr(p.pairLabel, base.pairLabel, 100),
        houseVirtue: safeStr(p.houseVirtue, base.houseVirtue, 400),
        houseFixation: safeStr(p.houseFixation, base.houseFixation, 400),
        schoolFootnote: safeStr(p.schoolFootnote, base.schoolFootnote, 400),
      };
    });
  }

  if (Array.isArray(obj.cardLabels)) {
    const patchById = new Map<string, Record<string, unknown>>();
    for (const item of obj.cardLabels) {
      if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
        patchById.set((item as { id: string }).id, item as Record<string, unknown>);
      }
    }
    defaults.cardLabels = defaults.cardLabels.map((base) => {
      const p = patchById.get(base.id);
      if (!p) return base;
      return {
        ...base,
        label: safeStr(p.label, base.label, 80),
        short: safeStr(p.short, base.short, 32),
        subtitle: safeStr(p.subtitle, base.subtitle, 100),
      };
    });
  }

  if (obj.tritypes && typeof obj.tritypes === 'object') {
    defaults.tritypes = sanitizeTrifixContentState(obj.tritypes);
  }

  normalizeLegacyFrameworkTerms(defaults);
  return defaults;
}

export function loadLibraryV2State(): {
  content: LibraryV2State;
  hasOverrides: boolean;
} {
  const legacyTrifix = loadTrifixContentState();
  try {
    const raw = window.localStorage.getItem(LIBRARY_CONTENT_STORAGE_KEY);
    if (!raw) {
      const content = cloneDefaults();
      if (legacyTrifix.hasOverrides) {
        content.tritypes = legacyTrifix.content;
      }
      return { content, hasOverrides: legacyTrifix.hasOverrides };
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed.schemaVersion === 'archival-library-v2' && parsed.data) {
      const dataObj = parsed.data as Record<string, unknown>;
      const content = sanitizeLibraryV2State(dataObj);
      if (!dataObj.tritypes && legacyTrifix.hasOverrides) {
        content.tritypes = legacyTrifix.content;
      }
      return { content, hasOverrides: true };
    }
    if (parsed.referenceMatrices && typeof parsed.referenceMatrices === 'object') {
      const rm = parsed.referenceMatrices as Record<string, unknown>;
      const content = sanitizeLibraryV2State({
        header: parsed.header,
        glossary: rm.glossary,
      });
      if (legacyTrifix.hasOverrides) {
        content.tritypes = legacyTrifix.content;
      }
      return {
        content,
        hasOverrides: true,
      };
    }
    return {
      content: sanitizeLibraryV2State(parsed),
      hasOverrides: true,
    };
  } catch {
    const content = cloneDefaults();
    if (legacyTrifix.hasOverrides) {
      content.tritypes = legacyTrifix.content;
    }
    return { content, hasOverrides: legacyTrifix.hasOverrides };
  }
}

export function saveLibraryV2State(state: LibraryV2State): void {
  const wrapped: LibraryV2ExportPayload = {
    exportedAt: new Date().toISOString(),
    schemaVersion: 'archival-library-v2',
    data: state,
  };
  window.localStorage.setItem(LIBRARY_CONTENT_STORAGE_KEY, JSON.stringify(wrapped));
}

export function clearLibraryV2Overrides(): LibraryV2State {
  try {
    window.localStorage.removeItem(LIBRARY_CONTENT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  clearTrifixContentOverrides();
  return cloneDefaults();
}

export function buildLibraryV2ExportPayload(state: LibraryV2State): LibraryV2ExportPayload {
  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: 'archival-library-v2',
    data: state,
  };
}

export function parseLibraryV2ImportPayload(rawText: string): LibraryV2State {
  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure.');
  }

  let next: LibraryV2State;
  if (parsed.schemaVersion === 'archival-library-v2' && parsed.data && typeof parsed.data === 'object') {
    next = sanitizeLibraryV2State(parsed.data);
  } else if (parsed.schemaVersion === 'archival-library-v1') {
    const rm = (parsed.referenceMatrices as Record<string, unknown> | undefined) ?? {};
    next = sanitizeLibraryV2State({
      header: parsed.header,
      glossary: rm.glossary,
    });
  } else if (Array.isArray(parsed.stems) && parsed.gutTriads) {
    const trifixOnly = parseTrifixImportPayload(rawText);
    const current = loadLibraryV2State().content;
    next = {
      ...current,
      tritypes: trifixOnly,
    };
  } else if (Array.isArray(parsed.glossary) || parsed.coreTypes || parsed.house || parsed.tritypes) {
    next = sanitizeLibraryV2State(parsed);
  } else {
    throw new Error('Unrecognized Library backup format.');
  }

  saveLibraryV2State(next);
  return next;
}
