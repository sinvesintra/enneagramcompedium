import type { CoreType } from '../types/enneagram';

export type GutFix = '1' | '8' | '9';
export type HeartFix = '2' | '3' | '4';
export type HeadFix = '5' | '6' | '7';

export interface PointGiftIssue {
  core: CoreType;
  center: 'Gut' | 'Heart' | 'Head';
  gift: string;
  issue: string;
  pairLabel: string;
  giftLens: string;
  issueLens: string;
  schoolBasis: string;
}

export interface LeadOrderNuance {
  gut: string;
  heart: string;
  head: string;
}

export interface StressIntegrationNote {
  stress: string;
  integration: string;
}

export interface TritypeProfile {
  code: string;
  title: string;
  centerTriad: string;
  giftIssueFormula: string;
  giftSummary: string;
  issueSummary: string;
  frictionLoop: string;
  operationalDistinction: string;
  coreFriction: string;
  leadOrderNuance: LeadOrderNuance;
  stressIntegration: StressIntegrationNote;
  legacyAliases: readonly string[];
  tagline: string;
  gut: GutFix;
  heart: HeartFix;
  head: HeadFix;
  summary: string;
  strengths: [string, string, string];
  blindSpots: [string, string, string];
  stressPattern: string;
  growthFocus: string;
}

export interface GutGroupMeta {
  title: string;
  subtitle: string;
  coreTension: string;
  relationalPosture: string;
  signatureBlindSpot: string;
}

export interface OrderedTritypeBreakdown {
  orderedCode: string;
  canonicalCode: string;
  leadPoint: CoreType;
  secondaryPoint: CoreType;
  tertiaryPoint: CoreType;
  formula: string;
  leadGift: string;
  leadIssue: string;
  secondaryIssue: string;
  tertiaryIssue: string;
  orderDistinction: string;
}

export interface CenterFixGuide {
  core: CoreType;
  center: 'Gut' | 'Heart' | 'Head';
  label: string;
  gift: string;
  issue: string;
  lens: string;
}

export const POINT_GIFT_ISSUE_LIST: readonly PointGiftIssue[] = [
  {
    core: '1',
    center: 'Gut',
    gift: 'Calibration',
    issue: 'Rigorism',
    pairLabel: 'Calibration / Rigorism',
    giftLens: 'Ethical discernment, proportion, and functional refinement of error into integrity.',
    issueLens: 'Compulsive fault-hunting, reaction formation, and punitive superego perfectionism.',
    schoolBasis:
      'Ichazo: Perfection & Serenity vs. Resentment/Anger; Naranjo: reaction formation & moralistic defense; Palmer: error-spotting attention; Almaas: Holy Perfection vs. harsh inner judge.',
  },
  {
    core: '2',
    center: 'Heart',
    gift: 'Attunement',
    issue: 'Indebtedness',
    pairLabel: 'Attunement / Indebtedness',
    giftLens: 'Direct relational responsiveness, somatic empathy, and unforced emotional supply.',
    issueLens: 'Prideful over-extension, covert leverage through giving, and dependency-binding.',
    schoolBasis:
      'Ichazo: Humility & Holy Will vs. Pride/Flattery; Naranjo: false abundance & histrionic indispensability; Almaas: relational merging vs. autonomous will.',
  },
  {
    core: '3',
    center: 'Heart',
    gift: 'Efficacy',
    issue: 'Artifice',
    pairLabel: 'Efficacy / Artifice',
    giftLens: 'Adaptable execution, catalytic momentum, and translating intent into working form.',
    issueLens: 'Vanity-driven image crafting, performance addiction, and hollowing out interiority for metrics.',
    schoolBasis:
      'Ichazo: Veracity & Holy Law vs. Deceit/Vanity; Naranjo: identification with curated facade; Almaas: living as an external reflection.',
  },
  {
    core: '4',
    center: 'Heart',
    gift: 'Interiority',
    issue: 'Estrangement',
    pairLabel: 'Interiority / Estrangement',
    giftLens: 'Unflinching affective depth, symbolic honesty, and faithful contact with particularity.',
    issueLens: 'Melancholic fixation on lack, comparative envy, and amplifying alienation as identity.',
    schoolBasis:
      'Ichazo: Equanimity & Holy Origin vs. Envy/Melancholy; Naranjo: masochistic lack-comparison; Maitri & Almaas: longing severed from essential origin.',
  },
  {
    core: '5',
    center: 'Head',
    gift: 'Lucidity',
    issue: 'Insularity',
    pairLabel: 'Lucidity / Insularity',
    giftLens: 'Incisive observation, conceptual distillation, and calm non-attached clarity.',
    issueLens: 'Avaricious hoarding of vitality, emotional compartmentalization, and barricaded withdrawal.',
    schoolBasis:
      'Ichazo: Non-Attachment & Holy Omniscience vs. Avarice/Stinginess; Naranjo: schizoid retention & detachment; Chestnut/Luckovich: conserving contact behind boundaries.',
  },
  {
    core: '6',
    center: 'Head',
    gift: 'Verification',
    issue: 'Hyper-Vigilance',
    pairLabel: 'Verification / Hyper-Vigilance',
    giftLens: 'Reality-testing, loyal accountability, and spotting structural fractures early.',
    issueLens: 'Threat-scanning paranoia, looping doubt, and projective suspicion toward authority or intent.',
    schoolBasis:
      'Ichazo: Courage & Holy Faith vs. Fear/Cowardice; Naranjo: projective doubt & accusation; Palmer: devil’s-advocate attentional scanning.',
  },
  {
    core: '7',
    center: 'Head',
    gift: 'Synthesis',
    issue: 'Dispersion',
    pairLabel: 'Synthesis / Dispersion',
    giftLens: 'Agile cross-domain connection, generative reframing, and sober joy in reality.',
    issueLens: 'Gluttonous option-chasing, anticipatory pain-evasion, and fragmented commitment.',
    schoolBasis:
      'Ichazo: Sobriety & Holy Work vs. Gluttony/Planning; Naranjo: charlatan rationalization; Almaas: fleeing present limitation into futures.',
  },
  {
    core: '8',
    center: 'Gut',
    gift: 'Sovereignty',
    issue: 'Overreach',
    pairLabel: 'Sovereignty / Overreach',
    giftLens: 'Unflinching agency, protective nerve, and direct embodied contact with truth.',
    issueLens: 'Armored excess, punitive force escalation, and denial of vulnerability through control.',
    schoolBasis:
      'Ichazo: Innocence & Holy Truth vs. Lust/Vengeance; Naranjo: rebellious domination & insensitivity; Luckovich: instinctual intensity over-riding limits.',
  },
  {
    core: '9',
    center: 'Gut',
    gift: 'Receptivity',
    issue: 'Inertia',
    pairLabel: 'Receptivity / Inertia',
    giftLens: 'Non-reactive steadiness, holistic synthesis, and unforced holding of divergent forces.',
    issueLens: 'Narcotized avoidance of friction, confluent compliance, and stalled personal agency.',
    schoolBasis:
      'Ichazo: Right Action & Holy Love vs. Sloth/Indolence; Naranjo: psychological narcotization & confluence; Palmer: merging attention & self-forgetting.',
  },
];

export const POINT_GIFT_ISSUE: Record<CoreType, PointGiftIssue> = Object.fromEntries(
  POINT_GIFT_ISSUE_LIST.map((item) => [item.core, item]),
) as Record<CoreType, PointGiftIssue>;

export const SCHOOL_DIVERGENCE_NOTE =
  'Cross-ideator lineages frame these dualities from distinct angles: Gurdjieff and Ichazo locate the fixation in mental distortion and emotional passion against a suppressed Holy Idea and Virtue; Naranjo emphasizes characterological defense mechanisms and neurotic compensation; Riso-Hudson and Palmer map attentional habits, object-relations, and triad coping styles; Almaas and Maitri treat virtue as essential Being obscured by ego-identity; and instinctual theorists (Chestnut, Luckovich) examine how survival drives amplify or counter-express the core pattern.';

export interface GlossaryTerm {
  id: string;
  term: string;
  point: CoreType;
  role: 'Virtue' | 'Fixation';
  definition: string;
}

export interface GlossaryCenterGroup {
  center: 'Gut' | 'Heart' | 'Head';
  title: string;
  points: string;
  terms: GlossaryTerm[];
}

export const TRIFIX_GLOSSARY: readonly GlossaryCenterGroup[] = [
  {
    center: 'Gut',
    title: 'Gut / Body Center',
    points: '1, 8, 9',
    terms: [
      {
        id: 'calibration-1',
        term: 'Calibration',
        point: '1',
        role: 'Virtue',
        definition:
          'Measuring reality, ethics, or craft against an internal standard so errors are corrected before they compound.',
      },
      {
        id: 'rigorism-1',
        term: 'Rigorism',
        point: '1',
        role: 'Fixation',
        definition:
          'Strict adherence to rules, form, or moral precision at the expense of flexibility or grace.',
      },
      {
        id: 'sovereignty-8',
        term: 'Sovereignty',
        point: '8',
        role: 'Virtue',
        definition:
          'Self-rule, bodily autonomy, and unborrowed authority in the face of pressure.',
      },
      {
        id: 'overreach-8',
        term: 'Overreach',
        point: '8',
        role: 'Fixation',
        definition:
          'Pushing force, control, or territory past natural limits; escalating before checking necessity.',
      },
      {
        id: 'receptivity-9',
        term: 'Receptivity',
        point: '9',
        role: 'Virtue',
        definition:
          "Openness to environment, others' states, and whole-field patterns without immediate resistance.",
      },
      {
        id: 'inertia-9',
        term: 'Inertia',
        point: '9',
        role: 'Fixation',
        definition:
          'Resistance to motion or change; staying parked in comfort, habit, or deferral until forced out.',
      },
    ],
  },
  {
    center: 'Heart',
    title: 'Heart / Image Center',
    points: '2, 3, 4',
    terms: [
      {
        id: 'attunement-2',
        term: 'Attunement',
        point: '2',
        role: 'Virtue',
        definition:
          "Perceiving another person's needs, mood, or relational bids with high sensitivity.",
      },
      {
        id: 'indebtedness-2',
        term: 'Indebtedness',
        point: '2',
        role: 'Fixation',
        definition:
          'Organizing connection around obligation, unspoken favors, or earned belonging.',
      },
      {
        id: 'efficacy-3',
        term: 'Efficacy',
        point: '3',
        role: 'Virtue',
        definition:
          'Translating goals into visible results, competence, and adaptable execution.',
      },
      {
        id: 'artifice-3',
        term: 'Artifice',
        point: '3',
        role: 'Fixation',
        definition:
          "Curating persona, polish, or presentation to match an audience's metric of success.",
      },
      {
        id: 'interiority-4',
        term: 'Interiority',
        point: '4',
        role: 'Virtue',
        definition:
          'Sustained attention to private depth, longing, and symbolic meaning.',
      },
      {
        id: 'estrangement-4',
        term: 'Estrangement',
        point: '4',
        role: 'Fixation',
        definition:
          "Experiencing oneself or one's life as fundamentally apart, missing, or unmirrored.",
      },
    ],
  },
  {
    center: 'Head',
    title: 'Head / Thinking Center',
    points: '5, 6, 7',
    terms: [
      {
        id: 'lucidity-5',
        term: 'Lucidity',
        point: '5',
        role: 'Virtue',
        definition:
          'Clear, unsentimental diagnosis and conceptual separation from noise.',
      },
      {
        id: 'insularity-5',
        term: 'Insularity',
        point: '5',
        role: 'Fixation',
        definition:
          'Sealing off energy, attention, and life space to protect finite reserves from intrusion.',
      },
      {
        id: 'verification-6',
        term: 'Verification',
        point: '6',
        role: 'Virtue',
        definition:
          'Stress-testing assumptions, loyalties, and edge cases to locate hidden hazards.',
      },
      {
        id: 'hyper-vigilance-6',
        term: 'Hyper-Vigilance',
        point: '6',
        role: 'Fixation',
        definition:
          'Sustained threat-scanning and mental rehearsal that treats safety as temporary.',
      },
      {
        id: 'synthesis-7',
        term: 'Synthesis',
        point: '7',
        role: 'Virtue',
        definition:
          'Rapidly linking possibilities, frames, and options across domains.',
      },
      {
        id: 'dispersion-7',
        term: 'Dispersion',
        point: '7',
        role: 'Fixation',
        definition:
          'Scattering attention across new openings to outrun constraint, boredom, or friction.',
      },
    ],
  },
];

export const CENTER_OVERVIEW: Array<{
  id: 'Gut' | 'Heart' | 'Head';
  title: string;
  types: string;
  drive: string;
  description: string;
}> = [
  {
    id: 'Gut',
    title: 'Gut Center',
    types: '8 · 9 · 1',
    drive: 'Autonomy, action & boundaries',
    description:
      'Governs how you push against the world, hold personal space, process anger, and decide what feels right or grounded in the body.',
  },
  {
    id: 'Heart',
    title: 'Heart Center',
    types: '2 · 3 · 4',
    drive: 'Identity, value & connection',
    description:
      'Governs how you express worth, read emotional impact, craft or protect self-image, and seek resonance with other people.',
  },
  {
    id: 'Head',
    title: 'Head Center',
    types: '5 · 6 · 7',
    drive: 'Security, insight & possibility',
    description:
      'Governs how you scan for certainty, map systems or risks, manage anxiety, and plan a path forward through the mind.',
  },
];

export const FIX_LENS_MAP: Record<CoreType, CenterFixGuide> = {
  '1': {
    core: '1',
    center: 'Gut',
    label: 'Calibration / Rigorism',
    gift: 'Calibration',
    issue: 'Rigorism',
    lens: 'Unlocks ethical discernment and functional refinement when clear; hardens into compulsive fault-hunting and superego rigidity when over-identified.',
  },
  '8': {
    core: '8',
    center: 'Gut',
    label: 'Sovereignty / Overreach',
    gift: 'Sovereignty',
    issue: 'Overreach',
    lens: 'Unlocks direct agency and protective nerve when clear; escalates into armored excess and control-driven overreach when over-identified.',
  },
  '9': {
    core: '9',
    center: 'Gut',
    label: 'Receptivity / Inertia',
    gift: 'Receptivity',
    issue: 'Inertia',
    lens: 'Unlocks steady synthesis and non-reactive presence when clear; numbs out into confluent compliance and stalled agency when over-identified.',
  },
  '2': {
    core: '2',
    center: 'Heart',
    label: 'Attunement / Indebtedness',
    gift: 'Attunement',
    issue: 'Indebtedness',
    lens: 'Unlocks unforced relational responsiveness when clear; distorts into prideful over-extension and covert obligation when over-identified.',
  },
  '3': {
    core: '3',
    center: 'Heart',
    label: 'Efficacy / Artifice',
    gift: 'Efficacy',
    issue: 'Artifice',
    lens: 'Unlocks adaptable execution and catalytic momentum when clear; collapses into performative vanity and image-binding when over-identified.',
  },
  '4': {
    core: '4',
    center: 'Heart',
    label: 'Interiority / Estrangement',
    gift: 'Interiority',
    issue: 'Estrangement',
    lens: 'Unlocks unsparing emotional honesty and particularity when clear; curdles into comparative lack and self-amplified alienation when over-identified.',
  },
  '5': {
    core: '5',
    center: 'Head',
    label: 'Lucidity / Insularity',
    gift: 'Lucidity',
    issue: 'Insularity',
    lens: 'Unlocks incisive conceptual clarity when clear; closes down into avaricious withholding and compartmentalized detachment when over-identified.',
  },
  '6': {
    core: '6',
    center: 'Head',
    label: 'Verification / Hyper-Vigilance',
    gift: 'Verification',
    issue: 'Hyper-Vigilance',
    lens: 'Unlocks courageous reality-testing and loyal accountability when clear; spirals into threat-scanning doubt and projection when over-identified.',
  },
  '7': {
    core: '7',
    center: 'Head',
    label: 'Synthesis / Dispersion',
    gift: 'Synthesis',
    issue: 'Dispersion',
    lens: 'Unlocks agile cross-domain invention and sober joy when clear; scatters into gluttonous option-chasing and pain evasion when over-identified.',
  },
};

export const GUT_FIXES: readonly GutFix[] = ['1', '8', '9'];
export const HEART_FIXES: readonly HeartFix[] = ['2', '3', '4'];
export const HEAD_FIXES: readonly HeadFix[] = ['5', '6', '7'];

export const GUT_GROUP_META: Record<GutFix, GutGroupMeta> = {
  '1': {
    title: 'Gut 1 Triad · Calibration / Rigorism',
    subtitle: 'Principled · Reformative · Structured (1xx)',
    coreTension:
      'Every instinctual impulse passes through an internal tribunal that measures actuality against a demanding standard of correctness and proportion.',
    relationalPosture:
      'Reliable, exacting, and quietly corrective; grants trust through demonstrated conscience rather than warmth alone, while guarding against resentful obligation.',
    signatureBlindSpot:
      'Mistaking chronic self-correction for virtue, letting suppressed anger leak sideways as irritation, pedantry, or moral disappointment.',
  },
  '8': {
    title: 'Gut 8 Triad · Sovereignty / Overreach',
    subtitle: 'Direct · Protective · Boundary-Heavy (xx8)',
    coreTension:
      'Vitality meets the world head-on, asserting territory and unvarnished fact before vulnerability can be exploited or autonomy narrowed.',
    relationalPosture:
      'Candid, protective, and unsentimental; tests interlocutors for backbone and directness, respecting honest friction far more than diplomatic evasion.',
    signatureBlindSpot:
      'Treating tenderness or hesitation as tactical exposure, escalating pressure past the point of real necessity to maintain command of the room.',
  },
  '9': {
    title: 'Gut 9 Triad · Receptivity / Inertia',
    subtitle: 'Receptive · Steady · Harmonizing (xx9)',
    coreTension:
      'Seeking equilibrium with the surrounding field, instinctual force diffuses outward until sharp priorities flatten into comfortable continuity.',
    relationalPosture:
      'Accommodating, unhurried, and absorbent; lowers collective friction without drawing spotlight, while quietly resisting coercion through stubborn passive delay.',
    signatureBlindSpot:
      'Erasing personal urgency behind minor routines and ambient peace, allowing unvoiced dissent to harden into silent withdrawal or sudden immovability.',
  },
};

// All 27 canonical stems sorted strictly numerically (125..479).
export const TRITYPE_PROFILES: readonly TritypeProfile[] = [
  {
    code: '125',
    title: 'Calibrated Counsel / Withheld Rigorism',
    centerTriad: 'Gut 1 · Heart 2 · Head 5',
    giftIssueFormula: '[Calibration / Rigorism] → +Indebtedness → +Insularity',
    giftSummary:
      'Delivers measured structural guidance by pairing ethical precision (1) with perceptive care (2) and lucid diagnosis (5).',
    issueSummary:
      'Masks rigid perfectionism behind helpfulness while hoarding personal vulnerability and keeping unmet expectations unspoken.',
    frictionLoop: 'Fault-Detection → Unsolicited Rescue → Cool Detachment',
    operationalDistinction:
      'Unlike 126 (which escalates into anxious group vigilance) or 135 (which optimizes detached execution), 125 silently diagnoses moral and relational flaws while rationing its own needs.',
    coreFriction:
      'Service collides with reserve: point 2 steps toward another person’s deficiency while point 5 shuts the door behind its own, leaving point 1 to audit the transaction in silence.',
    leadOrderNuance: {
      gut: 'Leading with 1 (125, 152): institutional rigor sets the frame; caretaking and analysis serve ethical order and corrective stewardship.',
      heart: 'Leading with 2 (215, 251): personal attunement leads visibly; structural judgment and cool observation function as discreet instruments of aid.',
      head: 'Leading with 5 (512, 521): conceptual distance governs entry; counsel and warmth emerge only after private scrutiny clears the terrain.',
    },
    stressIntegration: {
      stress:
        'Point 1 pulls toward 4’s moody disappointment, 2 hardens into 8’s sharp control, and 5 scatters into 7’s restless distraction, leaving a terse advisor stewing over unheeded counsel.',
      integration:
        'Point 1 loosens into 7’s sober elasticity, 2 anchors in 4’s unvarnished self-honesty, and 5 steps outward into 8’s direct embodied candor.',
    },
    legacyAliases: ['The Mentor', 'Mentor', 'Principled Advisor', 'Quiet Diagnostician'],
    tagline: 'Measured structural counsel balanced against quiet perfectionism and emotional withholding.',
    gut: '1',
    heart: '2',
    head: '5',
    summary:
      'Combines the ethical Calibration of 1, the relational Attunement of 2, and the analytic Lucidity of 5. When clear, this triad diagnoses structural fractures early and offers quiet, non-theatrical guidance; when over-identified, Rigorism and Indebtedness turn caretaking into silent critique backed by Insular withdrawal.',
    strengths: [
      'Thoughtful, structurally grounded advisory judgment',
      'Balances affective attunement with conceptual lucidity',
      'High follow-through on ethical commitments without fanfare',
    ],
    blindSpots: [
      'Withholds personal needs while silently grading or rescuing others',
      'Can sound quietly lecturing when Rigorism leaks through composure',
      'Over-prepares intellectually before risking direct emotional dependence',
    ],
    stressPattern:
      'Withdraws into cool analysis while stewing over unmet standards and unacknowledged effort.',
    growthFocus:
      'Let warmth exist without needing to correct or instruct, and express personal needs openly rather than hiding behind competence.',
  },
  {
    code: '126',
    title: 'Conscientious Care / Vigilant Over-Duty',
    centerTriad: 'Gut 1 · Heart 2 · Head 6',
    giftIssueFormula: '[Calibration / Rigorism] → +Indebtedness → +Hyper-Vigilance',
    giftSummary:
      'Builds dependable communal stability by uniting principled Calibration (1), attentive care (2), and loyal Verification (6).',
    issueSummary:
      'Collapses personal boundaries into guilt-driven over-responsibility, reacting critically whenever others seem careless.',
    frictionLoop: 'Rule-Keeping → Indebted Caretaking → Catastrophic Scanning',
    operationalDistinction:
      'Unlike 125 (which pulls back into private analysis) or 269 (which softens edges to keep peace), 126 enforces duty and safety through active, tense intervention.',
    coreFriction:
      'All three compliant/superego centers reinforce one another: obligation (1), indispensability (2), and risk prevention (6) leave no unpoliced corner where error or rest is permitted.',
    leadOrderNuance: {
      gut: 'Leading with 1 (126, 162): principle and procedural integrity take command; loyalty and aid protect the standard against negligence.',
      heart: 'Leading with 2 (216, 261): relational devotion fronts the triad; rules and caution are deployed to keep cherished bonds intact and secure.',
      head: 'Leading with 6 (612, 621): contingency testing anchors posture; conscience and helpfulness stabilize alliances against institutional failure.',
    },
    stressIntegration: {
      stress:
        'Point 1 slips into 4’s bruised resentment, 2 sharpens into 8’s policing insistence, and 6 turns toward 3’s strained over-functioning, driving brittle martyrdom under crisis.',
      integration:
        'Point 1 opens toward 7’s proportion and ease, 2 grounds in 4’s candid recognition of personal limits, and 6 steadies into 9’s calm trust.',
    },
    legacyAliases: ['The Supporter', 'Supporter', 'Duty Steward', 'Civic Custodian'],
    tagline: 'Dependable communal stewardship strained by chronic guilt and threat vigilance.',
    gut: '1',
    heart: '2',
    head: '6',
    summary:
      'Unites three compliant/superego forces: Calibration (1) tracks what is proper, Attunement (2) tracks who needs help, and Verification (6) scans for what could fail. Clear, it anchors families and institutions with rare reliability; fixated, Rigorism, Indebtedness, and Hyper-Vigilance fuse into exhausting self-policing.',
    strengths: [
      'Unwavering practical dependability under real pressure',
      'Attentive simultaneously to fairness, care, and risk exposure',
      'Catches procedural or relational loose ends before crisis hits',
    ],
    blindSpots: [
      'Carries chronic guilt and unsustainable hyper-responsibility',
      'Struggles to delegate when stakes feel personal or urgent',
      'Suppresses anger until it leaks as anxious worry or sharp criticism',
    ],
    stressPattern:
      'Tightens control over details and outcomes, scanning for hazards while overextending to keep everyone steady.',
    growthFocus:
      'Release the belief that structural stability depends solely on your vigilance, and allow others to shoulder fair consequences.',
  },
  {
    code: '127',
    title: 'Generative Uplift / Compulsory Positivity',
    centerTriad: 'Gut 1 · Heart 2 · Head 7',
    giftIssueFormula: '[Calibration / Rigorism] → +Indebtedness → +Dispersion',
    giftSummary:
      'Translates high standards into accessible growth by combining Calibration (1), warm encouragement (2), and agile Synthesis (7).',
    issueSummary:
      'Polishes away grief and anger into relentless constructive cheer while over-committing time and pressuring others to improve.',
    frictionLoop: 'Ideal-Setting → Over-Extending → Friction-Reframing',
    operationalDistinction:
      'Unlike 126 (which braces against worst-case risks) or 279 (which dissolves tension passively), 127 actively prescribes optimistic improvement to outrun frustration.',
    coreFriction:
      'Idealism demands elevation (1 and 7) while care demands presence (2); when reality refuses to improve on schedule, bright pedagogy papers over accumulated anger and fatigue.',
    leadOrderNuance: {
      gut: 'Leading with 1 (127, 172): moral clarity drives instruction; generosity and inventiveness soften reform so it can actually land.',
      heart: 'Leading with 2 (217, 271): encouraging hospitality takes the floor; high aims and rapid reframing energize the people inside its orbit.',
      head: 'Leading with 7 (712, 721): conceptual momentum leads; warmth and principle lend civic weight to plans that would otherwise scatter.',
    },
    stressIntegration: {
      stress:
        'Point 1 drops into 4’s exasperated disenchantment, 2 flashes into 8’s directive impatience, and 7 stiffens into 1’s pedantic critique, turning cheer suddenly prescriptive.',
      integration:
        'Point 1 unbends into 7’s playful acceptance, 2 claims 4’s emotional candor, and 7 deepens into 5’s sober, unhurried observation.',
    },
    legacyAliases: ['The Teacher', 'Teacher', 'Constructive Reformer', 'Pedagogical Idealist'],
    tagline: 'Constructive ideal-translation that can outrun discomfort through prescriptive optimism.',
    gut: '1',
    heart: '2',
    head: '7',
    summary:
      'Pairs the ethical Calibration of 1 and the encouraging Attunement of 2 with the agile Synthesis of 7. When clear, it turns abstract principles into energizing, humane progress; when over-identified, Rigorism and Dispersion team up to reframe away genuine anger or fatigue under smiling helpfulness.',
    strengths: [
      'Translates strict ideals into approachable, motivating lessons',
      'Combines genuine relational warmth with resourceful problem-reframing',
      'Generous catalyst for practical and ethical development',
    ],
    blindSpots: [
      'Polishes away grief or anger to stay relentlessly constructive',
      'Over-commits energy across too many causes and obligations',
      'Expects rapid self-improvement from both self and others',
    ],
    stressPattern:
      'Accelerates into upbeat teaching and fixing while quietly accumulating exhaustion and unspoken resentment.',
    growthFocus:
      'Slow down enough to stay with unfixed discomfort instead of converting every setback into an instructive silver lining.',
  },
  {
    code: '135',
    title: 'Exact Mastery / Cold Performance',
    centerTriad: 'Gut 1 · Heart 3 · Head 5',
    giftIssueFormula: '[Calibration / Rigorism] → +Artifice → +Insularity',
    giftSummary:
      'Produces rigorous, waste-free execution by fusing Calibration (1), outcome Efficacy (3), and deep conceptual Lucidity (5).',
    issueSummary:
      'Reduces human worth strictly to flawless output, insulating itself behind brisk competence and emotional austerity.',
    frictionLoop: 'Error-Purging → Output-Identity → Affective Shutoff',
    operationalDistinction:
      'Unlike 125 (which orientates mastery toward interpersonal counsel) or 358 (which weaponizes strategy for dominance), 135 pursues self-contained technical correctness.',
    coreFriction:
      'Three competency lenses strip away affective noise until merit replaces personhood: error feels shameful (1), stalling feels worthless (3), and exposure feels depleting (5).',
    leadOrderNuance: {
      gut: 'Leading with 1 (135, 153): correctness precedes prestige; efficiency and analysis exist to verify that the structure holds under audit.',
      heart: 'Leading with 3 (315, 351): measurable achievement sets pace; rigor and technical mastery insulate reputation from sloppy critique.',
      head: 'Leading with 5 (513, 531): investigative precision rules; execution and ethical polish crystallize solitary research into verifiable form.',
    },
    stressIntegration: {
      stress:
        'Point 1 dips into 4’s austere dissatisfaction, 3 drifts into 9’s numb disengagement, and 5 accelerates into 7’s fragmented mental tinkering.',
      integration:
        'Point 1 relaxes into 7’s buoyant curiosity, 3 opens into 6’s collaborative accountability, and 5 embodies 8’s decisive physical presence.',
    },
    legacyAliases: ['The Technical Expert', 'Technical Expert', 'Systems Precisionist', 'Clinical Craftsman'],
    tagline: 'Triple-competency precision narrowed into austere, self-sufficient execution.',
    gut: '1',
    heart: '3',
    head: '5',
    summary:
      'All three Competency lenses converge here: Calibration (1), Efficacy (3), and Lucidity (5). Clear, it strips away guesswork and builds work that endures close scrutiny; fixated, Rigorism, Artifice, and Insularity lock together so identity hinges entirely on error-free performance.',
    strengths: [
      'Exceptional analytical rigor paired with clean execution',
      'Self-directed, composed, and immune to performative fluff',
      'Eliminates redundancy to build durable systems',
    ],
    blindSpots: [
      'Equates intrinsic human worth strictly with technical competence',
      'Emotionally guarded or brisk when pressed for quick warmth',
      'Impatient with ambiguity, slowness, or unsystematic process',
    ],
    stressPattern:
      'Doubles down on solitary work, severing emotional contact while polishing details past diminishing returns.',
    growthFocus:
      'Allow curiosity, rest, and unpolished relational contact to exist without tying them to measurable output.',
  },
  {
    code: '136',
    title: 'Accountable Execution / Tense Micromanagement',
    centerTriad: 'Gut 1 · Heart 3 · Head 6',
    giftIssueFormula: '[Calibration / Rigorism] → +Artifice → +Hyper-Vigilance',
    giftSummary:
      'Converts standards into durable momentum by aligning Calibration (1), measurable Efficacy (3), and contingency Verification (6).',
    issueSummary:
      'Suspends rest inside chronic urgency, policing edge cases and self-worth so tightly that delegation feels unsafe.',
    frictionLoop: 'Standard-Policing → Metric-Chasing → Failure-Bracing',
    operationalDistinction:
      'Unlike 135 (which retreats into solitary craft) or 137 (which leaps ahead to new models), 136 locks down schedules and compliance in real time.',
    coreFriction:
      'Two compliant points (1 and 6) constantly audit the performing center (3), creating an unending race to remain both irreproachably right and ahead of disaster.',
    leadOrderNuance: {
      gut: 'Leading with 1 (136, 163): integrity governs delivery; ambition and contingency checking reinforce durable institutional standards.',
      heart: 'Leading with 3 (316, 361): public result leads; ethical guardrails and risk proofing ensure success survives scrutiny.',
      head: 'Leading with 6 (613, 631): preparedness drives tempo; precision and visible performance prove competence to a watchful world.',
    },
    stressIntegration: {
      stress:
        'Point 1 sours toward 4’s sharp frustration, 3 drops into 9’s flat burnout, and 6 doubles down on 3’s frantic optics, multiplying checklists without relief.',
      integration:
        'Point 1 recovers 7’s proportion, 3 adopts 6’s frank team trust, and 6 settles into 9’s unforced steadiness.',
    },
    legacyAliases: ['The Taskmaster', 'Taskmaster', 'Operational Steward', 'Compliance Executor'],
    tagline: 'Relentless operational follow-through driven by tension between metrics and risk.',
    gut: '1',
    heart: '3',
    head: '6',
    summary:
      'Blends 1’s Calibration, 3’s Efficacy, and 6’s Verification into uncompromising operational discipline. When clear, plans survive contact with reality because gaps are spotted early; when over-identified, Rigorism, Artifice, and Hyper-Vigilance generate chronic urgency and distrust of unmonitored work.',
    strengths: [
      'Disciplined timeline execution backed by contingency awareness',
      'Spots operational bottlenecks and edge cases before failure',
      'Fierce loyalty to shared standards and tangible accountability',
    ],
    blindSpots: [
      'Inhabits a baseline state of subtle urgency and jaw-clenched tension',
      'Severely self-critical whenever public results fall short',
      'Over-checks and micromanages out of fear of avoidable collapse',
    ],
    stressPattern:
      'Tightens control over schedules and people simultaneously, oscillating between self-doubt and brisk perfectionism.',
    growthFocus:
      'Separate prudent preparation from constant threat-bracing, and let completion stand without immediately raising the bar.',
  },
  {
    code: '137',
    title: 'Architectural Upgrade / Manic Optimization',
    centerTriad: 'Gut 1 · Heart 3 · Head 7',
    giftIssueFormula: '[Calibration / Rigorism] → +Artifice → +Dispersion',
    giftSummary:
      'Engineers rapid systemic renewal by linking Calibration (1), catalytic Efficacy (3), and cross-domain Synthesis (7).',
    issueSummary:
      'Outruns disappointment and emotional friction by launching constant redesigns, sacrificing patience and depth for velocity.',
    frictionLoop: 'Critique → Performative Rebrand → Novelty-Chasing',
    operationalDistinction:
      'Unlike 136 (which guards existing structure against failure) or 378 (which pushes raw scale and leverage), 137 relentlessly iterates toward a cleaner, idealized system.',
    coreFriction:
      'Two frustration points (1 and 7) keep the present perpetually insufficient, while 3 converts every dissatisfaction into a polished overhaul before grief or fatigue can register.',
    leadOrderNuance: {
      gut: 'Leading with 1 (137, 173): structural reform directs velocity; polish and invention serve a higher blueprint rather than novelty alone.',
      heart: 'Leading with 3 (317, 371): visible wins dictate the arc; rigorous critique and nimble ideation keep output sharp and competitive.',
      head: 'Leading with 7 (713, 731): visionary momentum opens doors; executive discipline and standards trim bright concepts into working launches.',
    },
    stressIntegration: {
      stress:
        'Point 1 slides into 4’s clipped disillusionment, 3 numbs toward 9’s disengagement, and 7 snaps into 1’s brittle rigidity over stalled rollout.',
      integration:
        'Point 1 absorbs 7’s sober joy in the present, 3 roots in 6’s durable reciprocity, and 7 slows into 5’s penetrating depth.',
    },
    legacyAliases: ['The Systems Builder', 'Systems Builder', 'Method Architect', 'Iterative Strategist'],
    tagline: 'Restless model-upgrading powered by high standards, polish, and future speed.',
    gut: '1',
    heart: '3',
    head: '7',
    summary:
      'Unites 1’s Calibration, 3’s Efficacy, and 7’s Synthesis. Clear, it sees outdated processes clearly and builds sleek, workable upgrades; over-identified, Rigorism spots defects, Artifice demands visible wins, and Dispersion bolts into new iterations before sitting with ordinary friction.',
    strengths: [
      'Fast, resourceful execution on complex structural improvements',
      'Reimagines bloated workflows with clarity and momentum',
      'Articulate, forward-facing, and energizing under change',
    ],
    blindSpots: [
      'Bypasses interpersonal friction by jumping straight to fixes',
      'Restless and irritable when pinned inside slow maintenance',
      'Pushes collaborators at an unsustainable optimization tempo',
    ],
    stressPattern:
      'Outruns frustration by launching fresh initiatives while silent irritation builds beneath polished composure.',
    growthFocus:
      'Anchor momentum in deliberate stillness and listen closely to feedback that slows a rollout down.',
  },
  {
    code: '145',
    title: 'Incisive Discernment / Ascetic Estrangement',
    centerTriad: 'Gut 1 · Heart 4 · Head 5',
    giftIssueFormula: '[Calibration / Rigorism] → +Estrangement → +Insularity',
    giftSummary:
      'Cultivates rare conceptual and aesthetic exactitude through Calibration (1), unsparing Interiority (4), and penetrating Lucidity (5).',
    issueSummary:
      'Severs itself from ordinary life via fierce self-indictment and isolation, refining unattainable ideals behind closed doors.',
    frictionLoop: 'Self-Correction → Deficiency-Fixation → Hermetic Withdrawal',
    operationalDistinction:
      'Unlike 135 (which measures precision by external performance) or 459 (which softens withdrawal into atmospheric drift), 145 audits every flaw with uncompromising severity.',
    coreFriction:
      'Two frustration points (1 and 4) reject crude reality as deficient while two withdrawn points (4 and 5) remove the work from public daylight, starving connection for exactitude.',
    leadOrderNuance: {
      gut: 'Leading with 1 (145, 154): exacting conscience holds primacy; emotional depth and solitary inquiry answer an uncompromising moral grammar.',
      heart: 'Leading with 4 (415, 451): interior specificity rules; principle and analytic rigor refine raw longing into singular form.',
      head: 'Leading with 5 (514, 541): austere observation leads; aesthetic honesty and precision separate enduring truth from fashionable noise.',
    },
    stressIntegration: {
      stress:
        'Point 1 intensifies its own link to 4’s desolate self-scrutiny, 4 bends toward 2’s strained resentment of unrecognition, and 5 bolts into 7’s restless mental over-reach.',
      integration:
        'Point 1 softens into 7’s openness, 4 anchors in 1’s steady constructive craft, and 5 steps forward into 8’s unadorned earthly presence.',
    },
    legacyAliases: ['The Researcher', 'Researcher', 'Ascetic Critic', 'Formalist Inquiry'],
    tagline: 'Exacting inquiry into integrity and form, guarded by severe critical isolation.',
    gut: '1',
    heart: '4',
    head: '5',
    summary:
      'Fuses three uncompromising lenses: Calibration (1), Interiority (4), and Lucidity (5). Clear, it produces work of rare philosophical, formal, and affective rigor untouched by applause-chasing; fixated, Rigorism, Estrangement, and Insularity lock into solitary self-prosecution.',
    strengths: [
      'Original, exacting intellectual and aesthetic discernment',
      'Uncompromising fidelity to internal truth over popularity',
      'Sustained stamina for solitary, complex conceptual terrain',
    ],
    blindSpots: [
      'Retreats sharply when feeling misread or cheaply categorized',
      'Punishingly self-critical of work that falls short of ideal clarity',
      'Detaches from ordinary mundane warmth and imperfect company',
    ],
    stressPattern:
      'Withdraws into private analysis and austere melancholy, endlessly revising ideals in isolation.',
    growthFocus:
      'Share unfinished inquiries earlier and let ordinary human contact soften the inner tribunal.',
  },
  {
    code: '146',
    title: 'Moral Candor / Tormented Scrupulosity',
    centerTriad: 'Gut 1 · Heart 4 · Head 6',
    giftIssueFormula: '[Calibration / Rigorism] → +Estrangement → +Hyper-Vigilance',
    giftSummary:
      'Tests hypocrisy and unearned certainty with principled Calibration (1), honest Interiority (4), and relentless Verification (6).',
    issueSummary:
      'Traps itself in punishing internal litigation, oscillating between self-condemnation, felt alienation, and unresolvable doubt.',
    frictionLoop: 'Conscience-Audit → Alienated Hurt → Suspicious Rumination',
    operationalDistinction:
      'Unlike 145 (which detaches coolly from human messiness) or 468 (which externalizes conflict directly), 146 turns reactive scrutiny inward on its own motives.',
    coreFriction:
      'Every perception faces cross-examination from conscience (1), wounded authenticity (4), and skeptical motive-checking (6), leaving little room for unburdened conviction.',
    leadOrderNuance: {
      gut: 'Leading with 1 (146, 164): principled order fronts the triad; emotional depth and doubt test whether the standard itself is uncorrupted.',
      heart: 'Leading with 4 (416, 461): felt discrepancy leads; moral strictness and skeptical inquiry dissect hollow sentiment and social deceit.',
      head: 'Leading with 6 (614, 641): reality-testing governs stance; fierce standards and interior candor refuse comforting group orthodoxy.',
    },
    stressIntegration: {
      stress:
        'Point 1 feeds 4’s agonizing lack, 4 clutches at 2’s unrequited grievance, and 6 rushes toward 3’s defensive armor, intensifying exhausting self-trial.',
      integration:
        'Point 1 opens into 7’s spacious humor, 4 steadies into 1’s principled discipline, and 6 relaxes into 9’s grounded calm.',
    },
    legacyAliases: ['The Philosopher', 'Philosopher', 'Conscience Auditor', 'Dialectical Critic'],
    tagline: 'Conscience-driven honesty caught inside looping self-audit and reactive doubt.',
    gut: '1',
    heart: '4',
    head: '6',
    summary:
      'Three depth-testing lenses converge here: Calibration (1) probes ethical consistency, Interiority (4) checks emotional genuineness, and Verification (6) interrogates hidden motives. Clear, it refuses shallow consensus; fixated, Rigorism, Estrangement, and Hyper-Vigilance create relentless inner trial.',
    strengths: [
      'Deep moral seriousness and relentless intellectual honesty',
      'Detects hypocrisy, evasions, and hollow rhetoric immediately',
      'Refuses easy tribal answers in favor of examined truth',
    ],
    blindSpots: [
      'Loops in anxious rumination, doubt, and harsh self-indictment',
      'Feels permanently caught between pure ideals and flawed reality',
      'Overwhelmed by conflicting ethical standards and uncertainties',
    ],
    stressPattern:
      'Cycles between suspicious questioning, moral frustration, and bruised yearning for solid ground.',
    growthFocus:
      'Practice structural mercy toward imperfection and act steadily from good-enough clarity.',
  },
  {
    code: '147',
    title: 'Idealistic Invention / Disillusioned Flight',
    centerTriad: 'Gut 1 · Heart 4 · Head 7',
    giftIssueFormula: '[Calibration / Rigorism] → +Estrangement → +Dispersion',
    giftSummary:
      'Generates vivid, original forms by merging Calibration (1), symbolic Interiority (4), and boundary-free Synthesis (7).',
    issueSummary:
      'Suffers chronic triple frustration: critiquing what is flawed, mourning what feels absent, and bolting toward the next unspoiled prospect.',
    frictionLoop: 'Discontent → Longing for Origin → Escapist Ideation',
    operationalDistinction:
      'Unlike 146 (which stays stuck auditing paradox) or 479 (which drifts dreamily without sharp critique), 147 rejects present reality in favor of sharper ideals.',
    coreFriction:
      'All three frustration centers sit in the same room: nothing existing meets 1’s standard, 4’s resonance, or 7’s horizon, creating chronic impatience with concrete limits.',
    leadOrderNuance: {
      gut: 'Leading with 1 (147, 174): exacting form governs; poetic nuance and agile possibility serve deliberate cultural or moral renewal.',
      heart: 'Leading with 4 (417, 471): symbolic originality leads; principled discrimination and buoyant invention rescue beauty from banality.',
      head: 'Leading with 7 (714, 741): inventive freedom charts direction; moral depth and affective weight anchor speculation against triviality.',
    },
    stressIntegration: {
      stress:
        'Point 1 collapses toward 4’s brooding lack, 4 tangles in 2’s disappointed yearning, and 7 snaps into 1’s intolerant perfectionism, swinging sharply between euphoria and contempt.',
      integration:
        'Point 1 steadies into 7’s sober delight, 4 channels 1’s quiet craft discipline, and 7 settles into 5’s attentive stillness.',
    },
    legacyAliases: ['The Visionary', 'Visionary', 'Aesthetic Reformer', 'Restless Idealist'],
    tagline: 'Triple-frustration inventiveness torn between vivid possibility and chronic disappointment.',
    gut: '1',
    heart: '4',
    head: '7',
    summary:
      'All three Frustration types meet here: Calibration (1) demands higher form, Interiority (4) seeks deeper meaning, and Synthesis (7) craves fuller horizon. Clear, it sparks fierce artistic and cultural renewal; fixated, Rigorism, Estrangement, and Dispersion fuel endless disenchantment with what already exists.',
    strengths: [
      'Imaginative synthesis of formal rigor, depth, and originality',
      'High creative discrimination that rejects stale templates',
      'Energizes spaces with compelling alternative possibilities',
    ],
    blindSpots: [
      'Chronically fixated on the gap between idealized form and reality',
      'Restless inside maintenance routines and unglamorous follow-through',
      'Swings abruptly between high-voltage inspiration and disillusionment',
    ],
    stressPattern:
      'Chases untouched possibilities to escape disappointment while dismantling what has already been built.',
    growthFocus:
      'Root creative vision inside daily restraint, letting tangible small craft satisfy rather than deferring wholeness.',
  },
  {
    code: '258',
    title: 'Protective Leverage / Guarded Indebtedness',
    centerTriad: 'Heart 2 · Head 5 · Gut 8',
    giftIssueFormula: '[Attunement / Indebtedness] → +Insularity → +Overreach',
    giftSummary:
      'Shields chosen allies cleanly by uniting relational Attunement (2), cool Lucidity (5), and decisive Sovereignty (8).',
    issueSummary:
      'Maneuvers behind heavy emotional walls, tying people in quiet obligation while refusing to show dependence or need.',
    frictionLoop: 'Covert Provision → Emotional Withholding → Preemptive Control',
    operationalDistinction:
      'Unlike 259 (which yields softly while staying helpful) or 358 (which chases impersonal executive leverage), 258 secures loyalty through strategic caretaking and iron boundaries.',
    coreFriction:
      'All three rejection centers meet here: 2 offers care to remain indispensable, 5 withholds vitality to remain unowned, and 8 dominates terrain to stay unexposed.',
    leadOrderNuance: {
      gut: 'Leading with 8 (825, 852): armored sovereignty leads visibly; shrewd analysis and targeted generosity bind chosen allies under one roof.',
      heart: 'Leading with 2 (258, 285): relational devotion opens contact; cool observation and firm boundaries ensure affection never becomes naive weakness.',
      head: 'Leading with 5 (528, 582): strategic reserve governs; loyalty and protection emerge selectively once motives are tested beyond doubt.',
    },
    stressIntegration: {
      stress:
        'Point 2 hardens directly into 8’s possessive mandate, 5 jumps into 7’s restless maneuvering, and 8 withdraws into 5’s sealed bunker, severing candid intimacy.',
      integration:
        'Point 2 softens into 4’s honest vulnerability, 5 moves outward into 8’s grounded nerve, and 8 opens into 2’s unguarded generosity.',
    },
    legacyAliases: ['The Strategist', 'Strategist', 'Guarded Patron', 'Tactical Protector'],
    tagline: 'Tactical relational insight exercised behind heavily guarded self-sufficiency.',
    gut: '8',
    heart: '2',
    head: '5',
    summary:
      'Combines the Attunement of 2, the analytical Lucidity of 5, and the boundary Sovereignty of 8. When clear, it reads motives cleanly and protects its circle without drama; when over-identified, Indebtedness, Insularity, and Overreach turn care into quiet leverage and impenetrable emotional walls.',
    strengths: [
      'Reads power dynamics, leverage, and unspoken motives rapidly',
      'Decisive, unsentimental protection in high-stakes situations',
      'Steadfast loyalty once genuine trust has been proven',
    ],
    blindSpots: [
      'Treats personal vulnerability as an unacceptable strategic exposure',
      'Maneuvers indirectly instead of stating relational needs plainly',
      'Torn between fierce devotion and armored self-containment',
    ],
    stressPattern:
      'Pulls emotional walls higher, calculating leverage silently while refusing assistance or revealing hurt.',
    growthFocus:
      'Allow trusted people to witness unarmored need directly rather than mediating intimacy strictly through protection.',
  },
  {
    code: '259',
    title: 'Quiet Attentiveness / Self-Erasing Reserve',
    centerTriad: 'Heart 2 · Head 5 · Gut 9',
    giftIssueFormula: '[Attunement / Indebtedness] → +Insularity → +Inertia',
    giftSummary:
      'Untangles interpersonal and conceptual knots effortlessly through gentle Attunement (2), Lucidity (5), and steady Receptivity (9).',
    issueSummary:
      'Disappears behind others’ problems, suppressing disagreement and muting personal agency inside agreeable distance.',
    frictionLoop: 'Helpful Tracking → Silent Detachment → Confluent Yielding',
    operationalDistinction:
      'Unlike 258 (which asserts protective leverage when crossed) or 269 (which seeks anxious communal consensus), 259 offers insight quietly from the margins.',
    coreFriction:
      'Relational generosity (2) sits inside two retreating forces (5 and 9), producing quiet service that avoids stating its own demand or claiming center stage.',
    leadOrderNuance: {
      gut: 'Leading with 9 (925, 952): calm equanimity frames contact; perceptive listening and quiet counsel ease friction without claiming credit.',
      heart: 'Leading with 2 (259, 295): considerate responsiveness leads; detached clarity and gentle pacing keep care non-intrusive.',
      head: 'Leading with 5 (529, 592): reflective distance directs attention; warm receptivity softens analysis into approachable patience.',
    },
    stressIntegration: {
      stress:
        'Point 2 tightens into 8’s rare, abrupt pushback, 5 scatters into 7’s diffuse distraction, and 9 slips into 6’s anxious second-guessing.',
      integration:
        'Point 2 finds 4’s distinct personal voice, 5 activates 8’s direct participation, and 9 claims 3’s purposeful forward momentum.',
    },
    legacyAliases: ['The Problem Solver', 'Problem Solver', 'Quiet Conciliator', 'Discreet Observer'],
    tagline: 'Unassuming perceptive care that risks erasing personal voice behind quiet accommodation.',
    gut: '9',
    heart: '2',
    head: '5',
    summary:
      'Joins the relational Attunement of 2, the calm Lucidity of 5, and the unhurried Receptivity of 9. Clear, it listens without ego and spots subtle ways to ease both human and technical tangles; fixated, Indebtedness, Insularity, and Inertia quietly swallow personal urgency.',
    strengths: [
      'Disarming calm that invites candor without pressuring others',
      'Observant listener who connects practical and emotional details',
      'Generous with clear insight without competing for spotlight',
    ],
    blindSpots: [
      'Submerges own desires behind others’ questions and emergencies',
      'Defers stating sharp opinions to avoid interpersonal friction',
      'Quietly disconnects when demands grow intrusive or loud',
    ],
    stressPattern:
      'Fades into passive observation, storing frustration silently while staying outwardly agreeable.',
    growthFocus:
      'Assert clear personal preferences early even when they introduce mild, honest friction.',
  },
  {
    code: '268',
    title: 'Fierce Advocacy / Possessive Alarm',
    centerTriad: 'Heart 2 · Head 6 · Gut 8',
    giftIssueFormula: '[Attunement / Indebtedness] → +Hyper-Vigilance → +Overreach',
    giftSummary:
      'Confronts real threats to the vulnerable by pairing loyal Attunement (2), hazard Verification (6), and fearless Sovereignty (8).',
    issueSummary:
      'Fights unrequested battles out of threat-vigilance and prideful attachment, escalating sharply at any hint of disloyalty.',
    frictionLoop: 'Bonded Rescue → Betrayal-Scanning → Forceful Confrontation',
    operationalDistinction:
      'Unlike 126 (which enforces rules dutifully) or 269 (which soothes anxiety through harmony), 268 charges directly at perceived danger to defend its circle.',
    coreFriction:
      'Devotion (2) fused with betrayal radar (6) and forceful retaliation (8) mistakes ambiguous distance for treachery and escalates before verifying intent.',
    leadOrderNuance: {
      gut: 'Leading with 8 (826, 862): protective defiance leads; keen alliance tracking and fierce devotion turn authority into a shield for its inner circle.',
      heart: 'Leading with 2 (268, 286): warm solidarity opens contact; sharp vigilance and grit deploy whenever bonded people feel cornered.',
      head: 'Leading with 6 (628, 682): threat assessment directs action; loyalty and direct nerve confront intimidation head-on rather than retreating.',
    },
    stressIntegration: {
      stress:
        'Point 2 drives directly into 8’s punitive escalation, 6 flips into 3’s hard-edged defensiveness, and 8 retreats to 5’s suspicious isolation.',
      integration:
        'Point 2 acknowledges 4’s unguarded hurt, 6 rests in 9’s calm discernment, and 8 softens into 2’s willing tenderness.',
    },
    legacyAliases: ['The Rescuer', 'Rescuer', 'Protective Champion', 'Fierce Loyalist'],
    tagline: 'Courageous crisis advocacy prone to threat escalation and proprietary protection.',
    gut: '8',
    heart: '2',
    head: '6',
    summary:
      'Unites 2’s Attunement, 6’s Verification, and 8’s Sovereignty. When clear, it moves toward trouble rather than away whenever bonded allies are cornered; when over-identified, Indebtedness, Hyper-Vigilance, and Overreach fuse into protective over-involvement and volatile betrayal sensitivity.',
    strengths: [
      'Steadfast crisis advocate unafraid of direct confrontation',
      'Combines visceral grit with deep emotional devotion',
      'Builds fierce solidarity through visible loyalty under fire',
    ],
    blindSpots: [
      'Claims fights others neither requested nor consented to escalate',
      'Reacts forcefully to ambiguous signals read as betrayal',
      'Depletes personal reserves by standing constant guard',
    ],
    stressPattern:
      'Turns hyper-vigilant and combative, bracing for desertion while doubling down on unsolicited rescue.',
    growthFocus:
      'Distinguish actual malice from ordinary uncertainty, and let allies handle their own weight.',
  },
  {
    code: '269',
    title: 'Steady Cohesion / Appeasing Dependency',
    centerTriad: 'Heart 2 · Head 6 · Gut 9',
    giftIssueFormula: '[Attunement / Indebtedness] → +Hyper-Vigilance → +Inertia',
    giftSummary:
      'Builds durable group safety by blending relational Attunement (2), steadfast Verification (6), and patient Receptivity (9).',
    issueSummary:
      'Trades personal conviction for universal comfort, looping in indecision and unspoken resentment while over-adapting to others.',
    frictionLoop: 'Care-Seeking → Approval-Checking → Boundary-Numbing',
    operationalDistinction:
      'Unlike 268 (which confronts threats head-on) or 369 (which mirrors competence standards), 269 anchors belonging through reassuring warmth and self-deferral.',
    coreFriction:
      'Reassurance (2), consensus-checking (6), and conflict avoidance (9) lock together so firmly that saying no feels equivalent to risking exile.',
    leadOrderNuance: {
      gut: 'Leading with 9 (926, 962): tranquil inclusion frames the group; warmth and steady reliability hold anxious temperaments together.',
      heart: 'Leading with 2 (269, 296): attentive bonding initiates connection; loyal caution and patience maintain enduring domestic or civic ties.',
      head: 'Leading with 6 (629, 692): alliance security leads; gracious helpfulness and calm temper diffuse suspicion before rifts widen.',
    },
    stressIntegration: {
      stress:
        'Point 2 flares into 8’s abrupt resentment, 6 tightens into 3’s anxious pleasing, and 9 drops further into 6’s circular doubt.',
      integration:
        'Point 2 claims 4’s honest boundaries, 6 anchors in 9’s calm steadiness, and 9 steps forward into 3’s decisive personal direction.',
    },
    legacyAliases: ['The Good Samaritan', 'Good Samaritan', 'Civic Anchor', 'Steady Loyalist'],
    tagline: 'Patient communal reassurance undermined by anxious self-doubt and deferred boundaries.',
    gut: '9',
    heart: '2',
    head: '6',
    summary:
      'Combines 2’s Attunement, 6’s Verification, and 9’s Receptivity. Clear, it senses who is excluded, steadies anxious rooms, and sustains patient loyalty across hard seasons; fixated, Indebtedness, Hyper-Vigilance, and Inertia collapse self-assertion into fearful appeasement.',
    strengths: [
      'Warm, unpretentious accessibility across divergent temperaments',
      'Cultivates psychological safety and steady communal belonging',
      'Reliable ally who stays present through slow, difficult work',
    ],
    blindSpots: [
      'Over-adapts preferences to keep everyone comfortable and close',
      'Loops in indecision and approval-checking under conflict',
      'Defers honest anger or firm limits until resentment calcifies',
    ],
    stressPattern:
      'Worries over disappointing anyone while numbing personal judgment and yielding to louder demands.',
    growthFocus:
      'Trust that durable belonging includes direct refusals and letting others carry temporary discomfort.',
  },
  {
    code: '278',
    title: 'Exuberant Vitality / Appetitive Excess',
    centerTriad: 'Heart 2 · Head 7 · Gut 8',
    giftIssueFormula: '[Attunement / Indebtedness] → +Dispersion → +Overreach',
    giftSummary:
      'Catalyzes shared energy and courage by uniting generous Attunement (2), inventive Synthesis (7), and embodied Sovereignty (8).',
    issueSummary:
      'Overwhelms quieter limits through unchecked appetite and big promises, outrunning grief or constraint with volume and excess.',
    frictionLoop: 'Generous Magnetism → Restraint-Fleeing → Boundary-Bulldozing',
    operationalDistinction:
      'Unlike 279 (which softens edges to keep things pleasant) or 378 (which chases ambitious conquest), 278 amplifies relational intensity and immediate life-force.',
    coreFriction:
      'Two assertive engines (7 and 8) paired with expansive generosity (2) treat every limit as an insult, substituting theatrical abundance for quiet restraint.',
    leadOrderNuance: {
      gut: 'Leading with 8 (827, 872): commanding nerve sets scale; infectious humor and bold warmth sweep allies into daring territory.',
      heart: 'Leading with 2 (278, 287): exuberant hospitality leads; fearless protection and playful invention turn connection into spectacle.',
      head: 'Leading with 7 (728, 782): rapid appetite steers; generous charm and visceral force push ambitious ventures past timid gates.',
    },
    stressIntegration: {
      stress:
        'Point 2 pushes into 8’s blunt dominance, 7 snaps into 1’s brittle criticism when thwarted, and 8 pulls into 5’s sudden cold detachment.',
      integration:
        'Point 2 anchors in 4’s reflective honesty, 7 quiets into 5’s attentive clarity, and 8 tempers force with 2’s unarmored care.',
    },
    legacyAliases: ['The Free Spirit', 'Free Spirit', 'Magnanimous Challenger', 'Vitality Catalyst'],
    tagline: 'Generous, high-appetite life force prone to over-extension and limit refusal.',
    gut: '8',
    heart: '2',
    head: '7',
    summary:
      'Unites 2’s Attunement, 7’s Synthesis, and 8’s Sovereignty. Clear, this triad brings magnetic generosity, courage, and playful momentum that refuses a timid life; over-identified, Indebtedness, Dispersion, and Overreach turn vitality into sensory excess and boundary-pushing.',
    strengths: [
      'Magnetic warmth, humor, and infectious personal courage',
      'Catalyzes group energy toward bold shared experiences',
      'Recovers rapidly from setbacks without nursing bitterness',
    ],
    blindSpots: [
      'Evades grief, weakness, or quiet constraint through volume and excess',
      'Dominates attention and accidentally crowds out quieter voices',
      'Makes expansive commitments faster than stamina allows',
    ],
    stressPattern:
      'Cranks up intensity, generosity, and movement to outrun vulnerability or loss of autonomy.',
    growthFocus:
      'Slow down to hear quieter dissent and let deliberate restraint deepen rather than flatten your vitality.',
  },
  {
    code: '279',
    title: 'Inviting Buoyancy / Conflict-Numbing Sweetness',
    centerTriad: 'Heart 2 · Head 7 · Gut 9',
    giftIssueFormula: '[Attunement / Indebtedness] → +Dispersion → +Inertia',
    giftSummary:
      'Disarms hostility and welcomes strangers by joining warm Attunement (2), uplifting Synthesis (7), and tranquil Receptivity (9).',
    issueSummary:
      'Dissolves necessary friction into premature cheer and pleasant distraction, leaving hard truths unaddressed beneath ease.',
    frictionLoop: 'Warm Accommodation → Pain-Reframing → Passive Drift',
    operationalDistinction:
      'Unlike 127 (which pushes principled self-improvement) or 278 (which pushes bold excess), 279 keeps everything light, soothing, and low-friction.',
    coreFriction:
      'All three positive-outlook centers align to ban bleakness: sorrow is sweetened (2), limitation is reframed (7), and confrontation is muted (9), starving problems of sober naming.',
    leadOrderNuance: {
      gut: 'Leading with 9 (927, 972): unhurried serenity leads; gentle warmth and bright curiosity keep daily life inviting and low-strain.',
      heart: 'Leading with 2 (279, 297): disarming welcome takes center stage; playful wit and steady calm thaw guarded rooms rapidly.',
      head: 'Leading with 7 (729, 792): lively imagination initiates contact; generosity and ease make ambitious plans feel effortless.',
    },
    stressIntegration: {
      stress:
        'Point 2 snaps into 8’s unexpected sharpness, 7 narrows into 1’s irritated judgment, and 9 slips into 6’s nervous over-checking once glossing stops working.',
      integration:
        'Point 2 faces 4’s sober interiority, 7 steadies into 5’s quiet realism, and 9 moves into 3’s deliberate execution.',
    },
    legacyAliases: ['The Peacemaker', 'Peacemaker', 'Gracious Host', 'Harmony Weaver'],
    tagline: 'Triple-positive hospitality that can gloss over real fracture with pleasant distraction.',
    gut: '9',
    heart: '2',
    head: '7',
    summary:
      'All three Positive-Outlook lenses gather here: Attunement (2), Synthesis (7), and Receptivity (9). Clear, it lowers defensive tension in any room and restores morale effortlessly; fixated, Indebtedness, Dispersion, and Inertia numb hard disagreements into chronic pleasantness.',
    strengths: [
      'Effortless warmth, hospitality, and disarming lightness',
      'Finds authentic common ground across tense temperaments',
      'Restores group morale without ego-heavy dominance',
    ],
    blindSpots: [
      'Avoids grief, sharp disagreement, and uncomfortable truth',
      'Agrees prematurely to protect easygoing atmosphere',
      'Scatters sustained focus across comforting distractions',
    ],
    stressPattern:
      'Smooths over structural problems with silver linings and comfort while unspoken pressure accumulates.',
    growthFocus:
      'Let sharp disagreements and painful realities sit unvarnished without rushing to sweeten the mood.',
  },
  {
    code: '358',
    title: 'Decisive Command / Ruthless Instrumentality',
    centerTriad: 'Heart 3 · Head 5 · Gut 8',
    giftIssueFormula: '[Efficacy / Artifice] → +Insularity → +Overreach',
    giftSummary:
      'Cuts through chaos cleanly by combining agile Efficacy (3), unsentimental Lucidity (5), and direct Sovereignty (8).',
    issueSummary:
      'Treats vulnerability as tactical weakness and people as variables, hardening into cold, intimidating results-obsession.',
    frictionLoop: 'Outcome-Fixation → Affective Detachment → Force-Imposition',
    operationalDistinction:
      'Unlike 135 (which obeys internal standards of precision) or 359 (which operates quietly behind the scenes), 358 seizes strategic leverage in high-stakes arenas.',
    coreFriction:
      'Two rejection centers (5 and 8) armored around a competitive image engine (3) purge sentiment from decision-making until human warmth reads as operational drag.',
    leadOrderNuance: {
      gut: 'Leading with 8 (835, 853): unadorned dominance holds command; tactical framing and razor calculation consolidate enduring leverage.',
      heart: 'Leading with 3 (358, 385): winning trajectory leads; cool modeling and steel nerves strip away hesitation before rivals react.',
      head: 'Leading with 5 (538, 583): sovereign observation steers; disciplined delivery and blunt force protect intellectual independence.',
    },
    stressIntegration: {
      stress:
        'Point 3 stalls toward 9’s cynical numbness, 5 splinters into 7’s agitated plotting, and 8 seals inside 5’s austere fortress, rejecting input from allies.',
      integration:
        'Point 3 anchors in 6’s trustworthy candor, 5 claims 8’s active stewardship, and 8 relaxes into 2’s unguarded warmth.',
    },
    legacyAliases: ['The Solution Master', 'Solution Master', 'Executive Strategist', 'Iron Tactician'],
    tagline: 'High-leverage strategic execution shadowed by affective detachment and power hardening.',
    gut: '8',
    heart: '3',
    head: '5',
    summary:
      'Fuses 3’s Efficacy, 5’s Lucidity, and 8’s Sovereignty. Clear, it diagnoses messy terrain instantly, strips away noise, and executes clean strategic solutions under pressure; fixated, Artifice, Insularity, and Overreach turn capability into clinical instrumentality.',
    strengths: [
      'Razor-sharp strategic focus and resilience under chaos',
      'Operates decisively without needing validation or hand-holding',
      'Translates complex systemic models into decisive wins',
    ],
    blindSpots: [
      'Comes across as cold, intimidating, or dismissive of affect',
      'Treats emotional openness as an exploitable tactical flaw',
      'Over-identifies self-worth with leverage and winning',
    ],
    stressPattern:
      'Turns clipped, hyper-controlled, and solitary, driving outcomes harder while shutting out human feedback.',
    growthFocus:
      'Pair decisive leverage with genuine attunement to the slower emotional pace of people around you.',
  },
  {
    code: '359',
    title: 'Composed Competence / Buffered Detachment',
    centerTriad: 'Heart 3 · Head 5 · Gut 9',
    giftIssueFormula: '[Efficacy / Artifice] → +Insularity → +Inertia',
    giftSummary:
      'Delivers steady, ego-free craftsmanship through adaptable Efficacy (3), calm Lucidity (5), and unhurried Receptivity (9).',
    issueSummary:
      'Buffers personal stakes behind polite reserve and private routines, fading into inertia whenever emotional exposure rises.',
    frictionLoop: 'Measured Delivery → Emotional Rationing → Low-Friction Drift',
    operationalDistinction:
      'Unlike 358 (which pushes for visible leverage) or 369 (which tracks consensus closely), 359 preserves quiet autonomy and minimal relational friction.',
    coreFriction:
      'Competent polish (3) covers two retreating forces (5 and 9), allowing smooth outward reliability while genuine ambition and disagreement go quietly unstated.',
    leadOrderNuance: {
      gut: 'Leading with 9 (935, 953): steady calm anchors demeanor; practical skill and analytical reserve keep work harmonious and unhurried.',
      heart: 'Leading with 3 (359, 395): understated mastery leads; reflective detachment and tact ensure achievement draws zero needless drama.',
      head: 'Leading with 5 (539, 593): quiet observation directs; adaptable execution and mild poise translate private study into clean deliverables.',
    },
    stressIntegration: {
      stress:
        'Point 3 slips directly into 9’s passive coasting, 5 disperses into 7’s idle mental detours, and 9 hardens into 6’s hesitant doubt.',
      integration:
        'Point 3 commits to 6’s forthright accountability, 5 claims 8’s direct assertion, and 9 steps sharply into 3’s deliberate initiative.',
    },
    legacyAliases: ['The Thinker', 'Thinker', 'Quiet Specialist', 'Measured Analyst'],
    tagline: 'Self-contained steady craftsmanship insulated by polite buffering and quiet inertia.',
    gut: '9',
    heart: '3',
    head: '5',
    summary:
      'Pairs 3’s Efficacy, 5’s Lucidity, and 9’s Receptivity. Clear, it works smoothly behind the scenes, synthesizing wide material with composed autonomy; fixated, Artifice, Insularity, and Inertia maintain polite competence on the outside while keeping real desire carefully hidden.',
    strengths: [
      'Composed, objective delivery free of ego drama',
      'Synthesizes disparate inputs calmly and methodically',
      'Sustains consistent craftsmanship without constant applause',
    ],
    blindSpots: [
      'Buffers genuine feelings behind measured neutrality',
      'Drifts into passive inertia when external urgency recedes',
      'Slow to reveal personal stake even to trusted partners',
    ],
    stressPattern:
      'Steps quietly back from relational demand, rationing energy inside low-friction routines.',
    growthFocus:
      'State your personal stake aloud before detaching, and stay engaged when intimacy asks for warmth.',
  },
  {
    code: '368',
    title: 'Combative Grit / Defensive Escalation',
    centerTriad: 'Heart 3 · Head 6 · Gut 8',
    giftIssueFormula: '[Efficacy / Artifice] → +Hyper-Vigilance → +Overreach',
    giftSummary:
      'Mobilizes resilient leadership under fire by uniting determined Efficacy (3), sharp Verification (6), and bold Sovereignty (8).',
    issueSummary:
      'Runs on permanent battle-readiness, pairing performance anxiety with suspicious escalation long after safety is restored.',
    frictionLoop: 'Proof-Seeking → Motive-Distrust → Preemptive Pushback',
    operationalDistinction:
      'Unlike 136 (which enforces procedural checklists) or 468 (which erupts from bruised honesty), 368 turns competitive vigilance into protective mobilization.',
    coreFriction:
      'Two reactive monitors (6 and 8) keep the performing drive (3) on permanent alarm: success never grants truce because every rival move looks like a looming ambush.',
    leadOrderNuance: {
      gut: 'Leading with 8 (836, 863): blunt authority commands terrain; coalition vigilance and hard-won credibility back every confrontation.',
      heart: 'Leading with 3 (368, 386): relentless competitive drive fronts the triad; risk radar and iron pushback defend hard-earned ground.',
      head: 'Leading with 6 (638, 683): tactical skepticism steers; assertive nerve and visible competence confront threat before it matures.',
    },
    stressIntegration: {
      stress:
        'Point 3 drops toward 9’s exhausted shutdown, 6 doubles into 3’s hard competitive posture, and 8 pulls to 5’s grim, suspicious isolation.',
      integration:
        'Point 3 trusts 6’s steady fellowship, 6 eases into 9’s unhurried discernment, and 8 loosens into 2’s unarmored protection.',
    },
    legacyAliases: ['The Justice Fighter', 'Justice Fighter', 'Tactical Enforcer', 'Hardened Captain'],
    tagline: 'Tactical tenacity under pressure locked into chronic suspicion and battle stance.',
    gut: '8',
    heart: '3',
    head: '6',
    summary:
      'Combines 3’s Efficacy, 6’s Verification, and 8’s Sovereignty. Clear, it refuses intimidation, spots unfair advantage fast, and rallies people through crisis; over-identified, Artifice, Hyper-Vigilance, and Overreach lock the nervous system in perpetual defensive competition.',
    strengths: [
      'Formidable endurance and rapid tactical mobilization under fire',
      'Protective, energizing command when obstacles mount',
      'Calls out double standards and hidden power plays directly',
    ],
    blindSpots: [
      'Operates on chronic adrenaline and constant threat-readiness',
      'Slow to trust others’ motives or unverified competence',
      'Finds ordinary safety suspicious or strangely disorienting',
    ],
    stressPattern:
      'Escalates urgency and suspicion together, bracing for betrayal while pushing harder.',
    growthFocus:
      'Practice resting in earned safety without assuming another ambush is waiting around the corner.',
  },
  {
    code: '369',
    title: 'Adaptive Alignment / Self-Forgetting Conformity',
    centerTriad: 'Heart 3 · Head 6 · Gut 9',
    giftIssueFormula: '[Efficacy / Artifice] → +Hyper-Vigilance → +Inertia',
    giftSummary:
      'Bridges competing factions smoothly by aligning responsive Efficacy (3), grounded Verification (6), and inclusive Receptivity (9).',
    issueSummary:
      'Hollows out original desire through triple attachment: mirroring external expectations, checking for reassurance, and stalling personal choice.',
    frictionLoop: 'Role-Mirroring → Consensus-Scanning → Agency-Stall',
    operationalDistinction:
      'Unlike 269 (which bonds through personal caretaking) or 379 (which charms away heaviness), 369 calibrates itself strictly to shared environmental cues.',
    coreFriction:
      'All three attachment centers orbit the external field: image tracks applause (3), certainty tracks consensus (6), and stability tracks harmony (9), crowding out independent impulse.',
    leadOrderNuance: {
      gut: 'Leading with 9 (936, 963): steady moderation holds the room; responsive skill and practical fairness unify divergent camps.',
      heart: 'Leading with 3 (369, 396): agile presentation drives forward; group checking and ease tailor ambition to fit the moment.',
      head: 'Leading with 6 (639, 693): grounded fidelity leads; adaptable polish and patience turn cautious consensus into dependable teamwork.',
    },
    stressIntegration: {
      stress:
        'Point 3 stalls straight into 9’s blank deference, 6 tightens into 3’s frantic optics, and 9 cycles inside 6’s hesitant worry, chasing external sign-off.',
      integration:
        'Point 3 claims 6’s unpretentious honesty, 6 exhales into 9’s calm nerve, and 9 awakens 3’s clear personal intent.',
    },
    legacyAliases: ['The Mediator', 'Mediator', 'Contextual Bridge', 'Consensus Steward'],
    tagline: 'Triple-attachment contextual fluency that risks erasing personal conviction in consensus.',
    gut: '9',
    heart: '3',
    head: '6',
    summary:
      'All three Attachment/Center points converge here: Efficacy (3), Verification (6), and Receptivity (9). Clear, it reads multiple perspectives fluidly and turns divergent teams into working alignment; fixated, Artifice, Hyper-Vigilance, and Inertia subordinate authentic intent to external approval.',
    strengths: [
      'Reads social context rapidly and translates across camps',
      'Steady, practical bridge between divergent agendas and execution',
      'Adaptable composure across changing expectations',
    ],
    blindSpots: [
      'Loses track of distinct personal desire inside external roles',
      'Over-consults outside signals before trusting own judgment',
      'Smooths team friction while stalling personally on core choices',
    ],
    stressPattern:
      'Scans external cues anxiously for reassurance while growing quietly indecisive or numb.',
    growthFocus:
      'Step away from environmental mirrors regularly and declare what you want before consulting consensus.',
  },
  {
    code: '378',
    title: 'Catalytic Scale / Predatory Velocity',
    centerTriad: 'Heart 3 · Head 7 · Gut 8',
    giftIssueFormula: '[Efficacy / Artifice] → +Dispersion → +Overreach',
    giftSummary:
      'Turns audacious bets into tangible force through catalytic Efficacy (3), boundless Synthesis (7), and unblinking Sovereignty (8).',
    issueSummary:
      'Burns through stillness, nuance, and relational limits, equating existence strictly with expansion, speed, and dominance.',
    frictionLoop: 'Image-Expansion → Limit-Refusal → Appetitive Conquest',
    operationalDistinction:
      'Unlike 137 (which optimizes systems cleanly) or 379 (which keeps ambition socially effortless), 378 drives triple-assertive momentum without braking.',
    coreFriction:
      'All three assertive centers press outward simultaneously: prestige (3), appetite (7), and dominion (8) read slowness, grief, or caution as signs of surrender.',
    leadOrderNuance: {
      gut: 'Leading with 8 (837, 873): visceral authority breaks resistance; rapid ideation and polished execution scale power dramatically.',
      heart: 'Leading with 3 (378, 387): trophy velocity leads; expansive opportunity and unblinking nerve outpace cautious competitors.',
      head: 'Leading with 7 (738, 783): entrepreneurial appetite initiates; decisive drive and force convert bright bets into lived empires.',
    },
    stressIntegration: {
      stress:
        'Point 3 crashes into 9’s sudden void, 7 turns sharp into 1’s controlling critique, and 8 barricades inside 5’s austere silence when momentum breaks.',
      integration:
        'Point 3 grounds in 6’s sober accountability, 7 deepens into 5’s focused stillness, and 8 tempers force with 2’s willing regard.',
    },
    legacyAliases: ['The Mover & Shaker', 'Mover & Shaker', 'Mover and Shaker', 'Expansionist'],
    tagline: 'Triple-assertive drive that converts big ambition into force at the expense of restraint.',
    gut: '8',
    heart: '3',
    head: '7',
    summary:
      'All three Assertive points unite here: Efficacy (3), Synthesis (7), and Sovereignty (8). Clear, it refuses defeatism and turns ambitious possibility into durable reality; over-identified, Artifice, Dispersion, and Overreach fuse into compulsive scaling and contempt for limitation.',
    strengths: [
      'Unmatched forward initiative and decisive risk appetite',
      'Turns constraints into leverage and expansion rapidly',
      'Persuasive, bold, and resilient amid uncertainty',
    ],
    blindSpots: [
      'Dismissive of slow reflection, vulnerability, or routine maintenance',
      'Measures value predominantly through scale, impact, and speed',
      'Overruns physical limits and relational trust in pursuit of wins',
    ],
    stressPattern:
      'Accelerates recklessly into the next big bet rather than confronting failure, grief, or stillness.',
    growthFocus:
      'Judge achievements by depth, fidelity, and sustainability rather than sheer velocity and reach.',
  },
  {
    code: '379',
    title: 'Buoyant Persuasion / Glossy Avoidance',
    centerTriad: 'Heart 3 · Head 7 · Gut 9',
    giftIssueFormula: '[Efficacy / Artifice] → +Dispersion → +Inertia',
    giftSummary:
      'Makes ambitious ventures approachable by fusing polished Efficacy (3), imaginative Synthesis (7), and disarming Receptivity (9).',
    issueSummary:
      'Skates across surface momentum with polished optimism, dodging hard commitments, firm refusals, and necessary depth.',
    frictionLoop: 'Image-Polishing → Option-Hopping → Tension-Dissolving',
    operationalDistinction:
      'Unlike 279 (which prioritizes warm belonging) or 378 (which pushes confrontational scale), 379 packages big possibilities into frictionless charm.',
    coreFriction:
      'Two assertive promoters (3 and 7) ride atop conflict-smoothing ease (9), sustaining effortless surface motion while evading sharp choices or unpleasant truths.',
    leadOrderNuance: {
      gut: 'Leading with 9 (937, 973): breezy equanimity leads; nimble charm and quiet polish open doors without aggressive push.',
      heart: 'Leading with 3 (379, 397): smooth ambition holds focus; inventive spin and easygoing warmth keep momentum broadly appealing.',
      head: 'Leading with 7 (739, 793): buoyant possibility guides; executive polish and disarming ease attract allies to ambitious sketches.',
    },
    stressIntegration: {
      stress:
        'Point 3 diffuses into 9’s blank procrastination, 7 clips into 1’s brittle impatience, and 9 slips toward 6’s nervous ambiguity when applause thins.',
      integration:
        'Point 3 commits to 6’s transparent rigor, 7 anchors in 5’s attentive concentration, and 9 steps decisively into 3’s focused execution.',
    },
    legacyAliases: ['The Ambassador', 'Ambassador', 'Silver Envoy', 'Suave Catalyst'],
    tagline: 'Smooth persuasive adaptability tempted to trade substance for frictionless surface flow.',
    gut: '9',
    heart: '3',
    head: '7',
    summary:
      'Pairs 3’s Efficacy, 7’s Synthesis, and 9’s Receptivity. Clear, it moves effortlessly across circles, translating bold concepts into inviting common ventures; fixated, Artifice, Dispersion, and Inertia substitute upbeat polish and optionality for difficult commitment.',
    strengths: [
      'Persuasive, nimble communicator across diverse audiences',
      'Makes daunting or complex ventures feel accessible and inviting',
      'Recovers equilibrium gracefully after awkward friction',
    ],
    blindSpots: [
      'Skims the surface whenever deeper interpersonal tension appears',
      'Avoids stating crisp limits, hard refusals, or unpopular truths',
      'Substitutes pleasant momentum for slower foundational craft',
    ],
    stressPattern:
      'Keeps charm and possibilities rotating continuously to evade stagnation, critique, or heavy emotion.',
    growthFocus:
      'Commit to fewer priorities and remain present through discomfort until real depth matures.',
  },
  {
    code: '458',
    title: 'Unsparing Depth / Fortress Cynicism',
    centerTriad: 'Heart 4 · Head 5 · Gut 8',
    giftIssueFormula: '[Interiority / Estrangement] → +Insularity → +Overreach',
    giftSummary:
      'Penetrates taboo and power dynamics directly by joining fearless Interiority (4), incisive Lucidity (5), and fierce Sovereignty (8).',
    issueSummary:
      'Condemns ordinary warmth as shallow, entrenching behind biting cynicism, isolation, and severe emotional armoring.',
    frictionLoop: 'Alienated Gaze → Cold Analysis → Punitive Cutoff',
    operationalDistinction:
      'Unlike 459 (which drifts into quiet reverie) or 468 (which stays vocally engaged in conflict), 458 strips illusions bare from an armored fortress.',
    coreFriction:
      'Wounded interior depth (4) unites with two rejection barriers (5 and 8), converting felt alienation into austere intellectual contempt and abrupt finality.',
    leadOrderNuance: {
      gut: 'Leading with 8 (845, 854): stark defiance leads; penetrating analysis and unapologetic interior truth dismantle false authority.',
      heart: 'Leading with 4 (458, 485): unsparing individuality commands; razor distance and protective steel shield vulnerable depth from dilution.',
      head: 'Leading with 5 (548, 584): detached dissection leads; psychological candor and fierce boundaries guard an uncompromising mind.',
    },
    stressIntegration: {
      stress:
        'Point 4 twists into 2’s resentful deprivation, 5 darts into 7’s caustic distraction, and 8 locks directly into 5’s sealed, unreachable citadel.',
      integration:
        'Point 4 disciplines depth through 1’s steady craft, 5 engages reality via 8’s direct vigor, and 8 opens into 2’s unarmored care.',
    },
    legacyAliases: ['The Scholar', 'Scholar', 'Iconoclastic Analyst', 'Dark Realist'],
    tagline: 'Unvarnished psychological penetration locked inside fierce isolation and contempt.',
    gut: '8',
    heart: '4',
    head: '5',
    summary:
      'Combines 4’s Interiority, 5’s Lucidity, and 8’s Sovereignty. Clear, it refuses polite illusions and cuts straight to bedrock motive, psyche, and truth; over-identified, Estrangement, Insularity, and Overreach forge a cynical citadel that dismisses ordinary human warmth.',
    strengths: [
      'Fearless candor on taboo, psychological, and power dynamics',
      'Independent judgment wholly immune to consensus flattery',
      'Produces incisive, uncompromising original work',
    ],
    blindSpots: [
      'Projects stark aloofness or intimidation to ward off intrusion',
      'Quickly writes off ordinary life as timid, banal, or fake',
      'Severs ties abruptly when feeling exposed or misread',
    ],
    stressPattern:
      'Retreats into biting cynicism and solitude, nursing unspoken hurt behind a hard analytical edge.',
    growthFocus:
      'Allow ordinary lightness and unarmored tenderness to sit beside depth without fearing dilution.',
  },
  {
    code: '459',
    title: 'Atmospheric Depth / Dissociative Drift',
    centerTriad: 'Heart 4 · Head 5 · Gut 9',
    giftIssueFormula: '[Interiority / Estrangement] → +Insularity → +Inertia',
    giftSummary:
      'Perceives subtle psychic and aesthetic undercurrents by merging poetic Interiority (4), observant Lucidity (5), and tranquil Receptivity (9).',
    issueSummary:
      'Vanishes out of practical reach through triple withdrawal: nursing unspoken hurt inside private reverie while action stalls.',
    frictionLoop: 'Melancholic Retreat → Private Speculation → Action-Paralysis',
    operationalDistinction:
      'Unlike 145 (which holds itself to exacting rigor) or 458 (which pushes back with hard intensity), 459 recedes quietly into inner atmosphere.',
    coreFriction:
      'All three withdrawn centers recede in unison: feeling turns inward (4), thought conserves energy (5), and will diffuses (9), severing contact with urgent external claims.',
    leadOrderNuance: {
      gut: 'Leading with 9 (945, 954): quiet spaciousness leads; aesthetic nuance and reflective solitude settle softly beneath visible surfaces.',
      heart: 'Leading with 4 (459, 495): melancholic particularity governs; calm observation and low-friction distance guard delicate perception.',
      head: 'Leading with 5 (549, 594): withdrawn clarity leads; poetic feeling and unhurried poise trace subtle patterns others miss.',
    },
    stressIntegration: {
      stress:
        'Point 4 slides into 2’s silent unexpressed longing, 5 flutters into 7’s scattered escapism, and 9 freezes inside 6’s hesitant apprehension.',
      integration:
        'Point 4 grounds in 1’s disciplined shaping, 5 enters the room through 8’s embodied action, and 9 commits to 3’s concrete execution.',
    },
    legacyAliases: ['The Contemplative', 'Contemplative', 'Hermetic Poet', 'Quiet Mystic'],
    tagline: 'Triple-withdrawn interiority attuned to subtlety yet prone to ungrounded retreat.',
    gut: '9',
    heart: '4',
    head: '5',
    summary:
      'All three Withdrawn points gather here: Interiority (4), Lucidity (5), and Receptivity (9). Clear, it perceives nuance, subtext, and atmospheric truth others overlook; fixated, Estrangement, Insularity, and Inertia pull agency deep inward until practical engagement stalls.',
    strengths: [
      'Profound imaginative sensitivity to subtext, tone, and symbolism',
      'Non-intrusive, deeply reflective observational presence',
      'Finds quiet coherence in overlooked psychological terrain',
    ],
    blindSpots: [
      'Drifts far away from mundane urgency and concrete follow-through',
      'Retreats silently inward instead of voicing needs or limits',
      'Easily overwhelmed by loud, fast, adversarial environments',
    ],
    stressPattern:
      'Disappears into daydreaming, isolation, and quiet melancholy while practical commitments stall.',
    growthFocus:
      'Give private imagination gentle physical form and maintain steady contact with grounded allies.',
  },
  {
    code: '468',
    title: 'Unfiltered Candor / Combustive Reactivity',
    centerTriad: 'Heart 4 · Head 6 · Gut 8',
    giftIssueFormula: '[Interiority / Estrangement] → +Hyper-Vigilance → +Overreach',
    giftSummary:
      'Exposes unspoken falseness immediately by combining raw Interiority (4), sharp Verification (6), and defiant Sovereignty (8).',
    issueSummary:
      'Burns energy in triple reactivity: feeling wounded, testing loyalty with suspicion, and detonating conflict to clear the air.',
    frictionLoop: 'Hurt-Sensitivity → Betrayal-Testing → Explosive Pushback',
    operationalDistinction:
      'Unlike 146 (which litigates conscience inwardly) or 469 (which hesitates to confront), 468 drags hidden tension straight into open confrontation.',
    coreFriction:
      'All three reactive centers amplify one another without a shock absorber: bruised feeling (4) sparks betrayal scanning (6) and detonates into forceful retaliation (8).',
    leadOrderNuance: {
      gut: 'Leading with 8 (846, 864): confrontational nerve fronts the triad; raw honesty and watchful loyalty strike hard at deceit.',
      heart: 'Leading with 4 (468, 486): fierce emotional candor commands; sharp suspicion and defiant force refuse polite evasion.',
      head: 'Leading with 6 (648, 684): counter-phobic scrutiny leads; intense integrity and bold pushback unmask covert manipulation.',
    },
    stressIntegration: {
      stress:
        'Point 4 grabs toward 2’s volatile grievance, 6 stiffens into 3’s combative defense, and 8 pulls back to 5’s grim standoff, scorching ties in haste.',
      integration:
        'Point 4 stabilizes in 1’s sober proportionality, 6 relaxes into 9’s balanced judgment, and 8 opens into 2’s unguarded warmth.',
    },
    legacyAliases: ['The Truth Teller', 'Truth Teller', 'Raw Realist', 'Unvarnished Rebel'],
    tagline: 'Triple-reactive truth confrontation prone to volatility and betrayal escalation.',
    gut: '8',
    heart: '4',
    head: '6',
    summary:
      'All three Reactive points converge here: Interiority (4), Verification (6), and Sovereignty (8). Clear, it refuses falseness and confronts hard truths without cowardice; fixated, Estrangement, Hyper-Vigilance, and Overreach ignite intense testing and explosive standoffs.',
    strengths: [
      'Extraordinary courage to name the unspoken elephant in the room',
      'Passionate, fiercely loyal, and allergic to manipulation',
      'Detects hypocrisy and covert coercion instantaneously',
    ],
    blindSpots: [
      'Volatile and cutting when trust or honor feels compromised',
      'Provokes sharp conflict quickly just to test loyalty and clear air',
      'Burns out nervous reserves in relentless emotional intensity',
    ],
    stressPattern:
      'Erupts against perceived deceit or betrayal, spending immense force in high-heat confrontations.',
    growthFocus:
      'Pause between felt sting and retaliatory strike; steady clarity holds just as much truth as fire.',
  },
  {
    code: '469',
    title: 'Tender Inquiry / Hesitant Self-Doubt',
    centerTriad: 'Heart 4 · Head 6 · Gut 9',
    giftIssueFormula: '[Interiority / Estrangement] → +Hyper-Vigilance → +Inertia',
    giftSummary:
      'Searches patiently for authentic roots by balancing honest Interiority (4), careful Verification (6), and gentle Receptivity (9).',
    issueSummary:
      'Freezes between wounded sensitivity, anxious self-questioning, and reluctance to push back, waiting endlessly for full certainty.',
    frictionLoop: 'Longing → Doubt-Looping → Confluent Deferral',
    operationalDistinction:
      'Unlike 468 (which forces confrontation) or 369 (which adapts smoothly to external roles), 469 feels deeply out of place yet hesitates to assert its own stand.',
    coreFriction:
      'Felt difference (4) asks for distinct self-expression while doubting vigilance (6) and harmony-keeping (9) repeatedly postpone visible commitment.',
    leadOrderNuance: {
      gut: 'Leading with 9 (946, 964): gentle endurance sets tone; quiet sensitivity and thoughtful caution probe deeper belonging without force.',
      heart: 'Leading with 4 (469, 496): earnest self-examination leads; questioning care and patience hold paradox without flattening nuance.',
      head: 'Leading with 6 (649, 694): conscientious inquiry anchors; affective depth and quiet steadiness test truth against group pressure.',
    },
    stressIntegration: {
      stress:
        'Point 4 bends into 2’s anxious need for reassurance, 6 clutches 3’s strained adaptation, and 9 cycles inside 6’s own looping uncertainty.',
      integration:
        'Point 4 gains 1’s clean discernment, 6 grounds in 9’s quiet resilience, and 9 steps forward into 3’s decisive self-authorship.',
    },
    legacyAliases: ['The Seeker', 'Seeker', 'Earnest Questioner', 'Quiet Pilgrim'],
    tagline: 'Empathetic truth-questioning caught between sensitive longing and hesitant paralysis.',
    gut: '9',
    heart: '4',
    head: '6',
    summary:
      'Blends 4’s Interiority, 6’s Verification, and 9’s Receptivity. Clear, it holds complexity tenderly and refuses shallow belonging in search of genuine roots; fixated, Estrangement, Hyper-Vigilance, and Inertia trap agency inside anxious self-doubt and quiet hurt.',
    strengths: [
      'Nuanced emotional intelligence paired with patient listening',
      'Respects ambiguity without forcing reductive answers',
      'Persistent fidelity to authentic, unforced connection',
    ],
    blindSpots: [
      'Wavers endlessly between intense longing and paralyzing doubt',
      'Hypersensitive to shifts in tone, rejection, or belonging',
      'Gets stalled in inward reflection rather than taking a visible stand',
    ],
    stressPattern:
      'Loops in quiet uncertainty and bruised longing while hesitating to push back or choose.',
    growthFocus:
      'Build self-trust through small, decisive commitments instead of waiting for anxiety to vanish first.',
  },
  {
    code: '478',
    title: 'Subversive Expression / Unbridled Defiance',
    centerTriad: 'Heart 4 · Head 7 · Gut 8',
    giftIssueFormula: '[Interiority / Estrangement] → +Dispersion → +Overreach',
    giftSummary:
      'Ignites original cultural momentum by uniting singular Interiority (4), boundary-breaking Synthesis (7), and bold Sovereignty (8).',
    issueSummary:
      'Confuses structure with captivity, riding volatile highs, scattering focus, and torching commitments when bored or constrained.',
    frictionLoop: 'Singular-Insistence → Limit-Evasion → Bridge-Burning',
    operationalDistinction:
      'Unlike 147 (which measures reality against moralized ideals) or 479 (which floats around harsh edges), 478 breaks constraints forcefully through raw creative drive.',
    coreFriction:
      'Two frustration centers (4 and 7) armed by assertive defiance (8) experience steady routine as existential suffocation and discard workable forms too soon.',
    leadOrderNuance: {
      gut: 'Leading with 8 (847, 874): untamed agency directs; vivid originality and wild invention break rigid consensus wide open.',
      heart: 'Leading with 4 (478, 487): fierce expressive singularity leads; playful hunger and confrontational nerve reject tame imitation.',
      head: 'Leading with 7 (748, 784): restless experimentation sets pace; intense individuality and force smash through cautious limits.',
    },
    stressIntegration: {
      stress:
        'Point 4 swings into 2’s demanding hurt, 7 snaps into 1’s scorching frustration, and 8 retreats into 5’s abrupt severed silence.',
      integration:
        'Point 4 steadies in 1’s disciplined craft, 7 deepens into 5’s patient inquiry, and 8 softens into 2’s grounded generosity.',
    },
    legacyAliases: ['The Messenger', 'Messenger', 'Iconoclastic Creator', 'Unbound Voice'],
    tagline: 'Defiant creative charge tempted to mistake grounded limits for cages.',
    gut: '8',
    heart: '4',
    head: '7',
    summary:
      'Unites 4’s Interiority, 7’s Synthesis, and 8’s Sovereignty. Clear, it turns raw personal truth into electric creative and cultural force; fixated, Estrangement, Dispersion, and Overreach rebel reflexively against routine, swinging between wild hunger and scorched-earth exits.',
    strengths: [
      'Electrifying creative originality and expressive force',
      'Unapologetic defender of authentic voice and freedom',
      'Transforms intense personal emotion into vivid momentum',
    ],
    blindSpots: [
      'Allergic to steady structure, constraint, and patient craft',
      'Rides volatile cycles of creative euphoria and restless boredom',
      'Burns bridges impulsively whenever feeling boxed in or tamed',
    ],
    stressPattern:
      'Shatters commitments abruptly at the first scent of boredom or confinement before checking the cost.',
    growthFocus:
      'Treat steady discipline as the frame that amplifies your voice rather than an enemy to overthrow.',
  },
  {
    code: '479',
    title: 'Poetic Wonder / Unanchored Evasion',
    centerTriad: 'Heart 4 · Head 7 · Gut 9',
    giftIssueFormula: '[Interiority / Estrangement] → +Dispersion → +Inertia',
    giftSummary:
      'Discovers living beauty in overlooked corners by weaving tender Interiority (4), playful Synthesis (7), and soft Receptivity (9).',
    issueSummary:
      'Evades dry routine, boundaries, and abrasion by drifting between bright daydreams and bittersweet absorption in others’ moods.',
    frictionLoop: 'Bittersweet Longing → Fantasy-Flight → Grounding-Avoidance',
    operationalDistinction:
      'Unlike 459 (which withdraws into quiet stillness) or 478 (which breaks frames defiantly), 479 floats past conflict into gentle imaginative escape.',
    coreFriction:
      'Poetic yearning (4), bright escapism (7), and conflict-blurring ease (9) conspire to evade dry necessity until vivid concepts dissolve without material anchor.',
    leadOrderNuance: {
      gut: 'Leading with 9 (947, 974): receptive calm leads; whimsical curiosity and emotional subtlety color ordinary life without strain.',
      heart: 'Leading with 4 (479, 497): lyrical sensibility commands; playful reframing and soft boundaries keep beauty vivid yet fragile.',
      head: 'Leading with 7 (749, 794): imaginative mobility sets pace; poetic depth and warm ease turn curiosity into expansive reverie.',
    },
    stressIntegration: {
      stress:
        'Point 4 bends into 2’s soft disillusionment, 7 sharpens into 1’s irritated disappointment, and 9 slips toward 6’s hesitant uncertainty.',
      integration:
        'Point 4 structures insight through 1’s patient craft, 7 grounds in 5’s attentive observation, and 9 activates 3’s concrete follow-through.',
    },
    legacyAliases: ['The Gentle Spirit', 'Gentle Spirit', 'Lyrical Dreamer', 'Poetic Observer'],
    tagline: 'Lyrical openness to wonder prone to floating away from dry limits and friction.',
    gut: '9',
    heart: '4',
    head: '7',
    summary:
      'Combines 4’s Interiority, 7’s Synthesis, and 9’s Receptivity. Clear, it brings uncommon empathy, whimsy, and living beauty to overlooked corners of experience; fixated, Estrangement, Dispersion, and Inertia escape harsh limits through bittersweet daydreaming and diffusion.',
    strengths: [
      'Inventive, lyrical imagination paired with non-judgmental warmth',
      'Notices subtle beauty and possibility amid ordinary details',
      'Welcomes oddity and difference without harsh defensiveness',
    ],
    blindSpots: [
      'Evades sharp conflict, hard deadlines, and unglamorous routine',
      'Drifts pleasantly among possibilities without anchoring completion',
      'Absorbs surrounding moods before protecting personal boundaries',
    ],
    stressPattern:
      'Floats off into comforting fantasy and soft evasion whenever reality turns abrasive or rigid.',
    growthFocus:
      'Pair bright imagination with simple daily structure so cherished visions take lasting external shape.',
  },
];

const PROFILE_BY_CODE = new Map<string, TritypeProfile>(
  TRITYPE_PROFILES.map((profile) => [profile.code, profile]),
);

export function normalizeTrifixToTritype(trifix: string): string | null {
  const digits = trifix.replace(/\D/g, '');
  if (digits.length !== 3) return null;
  const unique = new Set(digits.split(''));
  if (unique.size !== 3) return null;
  const hasGut = digits.split('').some((d) => d === '1' || d === '8' || d === '9');
  const hasHeart = digits.split('').some((d) => d === '2' || d === '3' || d === '4');
  const hasHead = digits.split('').some((d) => d === '5' || d === '6' || d === '7');
  if (!hasGut || !hasHeart || !hasHead) return null;
  return digits.split('').sort().join('');
}

export function getTritypePermutations(code: string): string[] {
  const [a, b, c] = code.split('');
  if (!a || !b || !c) return [];
  return [
    `${a}${b}${c}`,
    `${a}${c}${b}`,
    `${b}${a}${c}`,
    `${b}${c}${a}`,
    `${c}${a}${b}`,
    `${c}${b}${a}`,
  ];
}

export function findTritypeProfile(trifixOrCode: string): TritypeProfile | null {
  const canonical = normalizeTrifixToTritype(trifixOrCode);
  if (!canonical) return null;
  return PROFILE_BY_CODE.get(canonical) ?? null;
}

export function getOrderedTritypeBreakdown(trifix: string): OrderedTritypeBreakdown | null {
  const digits = trifix.replace(/\D/g, '');
  const canonicalCode = normalizeTrifixToTritype(digits);
  if (!canonicalCode) return null;
  const [d1, d2, d3] = digits.split('') as [CoreType, CoreType, CoreType];
  const p1 = POINT_GIFT_ISSUE[d1];
  const p2 = POINT_GIFT_ISSUE[d2];
  const p3 = POINT_GIFT_ISSUE[d3];
  if (!p1 || !p2 || !p3) return null;
  const formula = `[${p1.gift} / ${p1.issue}] → +${p2.issue} → +${p3.issue}`;
  const orderDistinction = `${p1.gift} (${d1}) leads expression; when fixated, ${p2.issue} (${d2}) and ${p3.issue} (${d3}) compound ${p1.issue}.`;
  return {
    orderedCode: digits,
    canonicalCode,
    leadPoint: d1,
    secondaryPoint: d2,
    tertiaryPoint: d3,
    formula,
    leadGift: p1.gift,
    leadIssue: p1.issue,
    secondaryIssue: p2.issue,
    tertiaryIssue: p3.issue,
    orderDistinction,
  };
}

export function matchesTritypeSearch(profile: TritypeProfile, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const normalizedQueryCode = normalizeTrifixToTritype(q);
  if (normalizedQueryCode && profile.code === normalizedQueryCode) return true;
  const haystack = [
    profile.code,
    profile.title,
    profile.centerTriad,
    profile.giftIssueFormula,
    profile.giftSummary,
    profile.issueSummary,
    profile.frictionLoop,
    profile.operationalDistinction,
    profile.coreFriction,
    profile.leadOrderNuance.gut,
    profile.leadOrderNuance.heart,
    profile.leadOrderNuance.head,
    profile.stressIntegration.stress,
    profile.stressIntegration.integration,
    ...profile.legacyAliases,
    profile.tagline,
    profile.summary,
    ...profile.strengths,
    ...profile.blindSpots,
    profile.stressPattern,
    profile.growthFocus,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

export function entryMatchesTritypeSearch(trifix: string, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const profile = findTritypeProfile(trifix);
  if (!profile) return false;
  const ordered = getOrderedTritypeBreakdown(trifix);
  const haystack = [
    profile.code,
    profile.title,
    profile.giftIssueFormula,
    profile.giftSummary,
    profile.issueSummary,
    profile.frictionLoop,
    profile.coreFriction,
    ordered?.formula ?? '',
    ordered?.orderDistinction ?? '',
    ...profile.legacyAliases,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}
