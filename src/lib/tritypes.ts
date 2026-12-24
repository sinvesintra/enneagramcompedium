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

export interface TritypeProfile {
  code: string;
  title: string;
  centerTriad: string;
  giftIssueFormula: string;
  giftSummary: string;
  issueSummary: string;
  frictionLoop: string;
  operationalDistinction: string;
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
  'Cross-ideator lineages frame these dualities from distinct angles: Gurdjieff and Ichazo locate the issue in mental fixation and emotional passion against a suppressed Holy Idea and Virtue; Naranjo emphasizes characterological defense mechanisms and neurotic distortion; Riso-Hudson and Palmer map attentional habits, object-relations, and triad coping styles; Almaas and Maitri treat the gift as essential Being obscured by ego-identity; and instinctual theorists (Chestnut, Luckovich) examine how survival drives amplify or counter-express the core pattern.';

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

export const GUT_GROUP_META: Record<GutFix, { title: string; subtitle: string }> = {
  '1': {
    title: 'Gut 1 Triad · Calibration / Rigorism',
    subtitle: 'Principled · Reformative · Structured (1xx)',
  },
  '8': {
    title: 'Gut 8 Triad · Sovereignty / Overreach',
    subtitle: 'Direct · Protective · Boundary-Heavy (xx8)',
  },
  '9': {
    title: 'Gut 9 Triad · Receptivity / Inertia',
    subtitle: 'Receptive · Steady · Harmonizing (xx9)',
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
    legacyAliases: ['The Mentor', 'Mentor'],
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
    legacyAliases: ['The Supporter', 'Supporter'],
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
    legacyAliases: ['The Teacher', 'Teacher'],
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
    legacyAliases: ['The Technical Expert', 'Technical Expert'],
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
    legacyAliases: ['The Taskmaster', 'Taskmaster'],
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
    legacyAliases: ['The Systems Builder', 'Systems Builder'],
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
    legacyAliases: ['The Researcher', 'Researcher'],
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
      'Traps itself in punishing internal litigation—oscillating between self-condemnation, felt alienation, and unresolvable doubt.',
    frictionLoop: 'Conscience-Audit → Alienated Hurt → Suspicious Rumination',
    operationalDistinction:
      'Unlike 145 (which detaches coolly from human messiness) or 468 (which externalizes conflict directly), 146 turns reactive scrutiny inward on its own motives.',
    legacyAliases: ['The Philosopher', 'Philosopher'],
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
      'Suffers chronic triple frustration—critiquing what is flawed, mourning what feels absent, and bolting toward the next unspoiled prospect.',
    frictionLoop: 'Discontent → Longing for Origin → Escapist Ideation',
    operationalDistinction:
      'Unlike 146 (which stays stuck auditing paradox) or 479 (which drifts dreamily without sharp critique), 147 rejects present reality in favor of sharper ideals.',
    legacyAliases: ['The Visionary', 'Visionary'],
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
    legacyAliases: ['The Strategist', 'Strategist'],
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
    legacyAliases: ['The Problem Solver', 'Problem Solver'],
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
    legacyAliases: ['The Rescuer', 'Rescuer'],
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
    legacyAliases: ['The Good Samaritan', 'Good Samaritan'],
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
    legacyAliases: ['The Free Spirit', 'Free Spirit'],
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
    legacyAliases: ['The Peacemaker', 'Peacemaker'],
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
    legacyAliases: ['The Solution Master', 'Solution Master'],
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
    legacyAliases: ['The Thinker', 'Thinker'],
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
    legacyAliases: ['The Justice Fighter', 'Justice Fighter'],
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
      'Hollows out original desire through triple attachment—mirroring external expectations, checking for reassurance, and stalling personal choice.',
    frictionLoop: 'Role-Mirroring → Consensus-Scanning → Agency-Stall',
    operationalDistinction:
      'Unlike 269 (which bonds through personal caretaking) or 379 (which charms away heaviness), 369 calibrates itself strictly to shared environmental cues.',
    legacyAliases: ['The Mediator', 'Mediator'],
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
    legacyAliases: ['The Mover & Shaker', 'Mover & Shaker', 'Mover and Shaker'],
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
    legacyAliases: ['The Ambassador', 'Ambassador'],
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
    legacyAliases: ['The Scholar', 'Scholar'],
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
      'Vanishes out of practical reach through triple withdrawal—nursing unspoken hurt inside private reverie while action stalls.',
    frictionLoop: 'Melancholic Retreat → Private Speculation → Action-Paralysis',
    operationalDistinction:
      'Unlike 145 (which holds itself to exacting rigor) or 458 (which pushes back with hard intensity), 459 recedes quietly into inner atmosphere.',
    legacyAliases: ['The Contemplative', 'Contemplative'],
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
      'Burns energy in triple reactivity—feeling wounded, testing loyalty with suspicion, and detonating conflict to clear the air.',
    frictionLoop: 'Hurt-Sensitivity → Betrayal-Testing → Explosive Pushback',
    operationalDistinction:
      'Unlike 146 (which litigates conscience inwardly) or 469 (which hesitates to confront), 468 drags hidden tension straight into open confrontation.',
    legacyAliases: ['The Truth Teller', 'Truth Teller'],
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
      'Freezes between wounded sensitivity, anxious self-questioning, and reluctance to push back—waiting endlessly for full certainty.',
    frictionLoop: 'Longing → Doubt-Looping → Confluent Deferral',
    operationalDistinction:
      'Unlike 468 (which forces confrontation) or 369 (which adapts smoothly to external roles), 469 feels deeply out of place yet hesitates to assert its own stand.',
    legacyAliases: ['The Seeker', 'Seeker'],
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
      'Confuses structure with captivity—riding volatile highs, scattering focus, and torching commitments when bored or constrained.',
    frictionLoop: 'Singular-Insistence → Limit-Evasion → Bridge-Burning',
    operationalDistinction:
      'Unlike 147 (which measures reality against moralized ideals) or 479 (which floats around harsh edges), 478 breaks constraints forcefully through raw creative drive.',
    legacyAliases: ['The Messenger', 'Messenger'],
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
    legacyAliases: ['The Gentle Spirit', 'Gentle Spirit'],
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
  const orderDistinction = `${p1.gift} (${d1}) leads expression; when over-identified, ${p2.issue} (${d2}) and ${p3.issue} (${d3}) compound ${p1.issue}.`;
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
    ordered?.formula ?? '',
    ordered?.orderDistinction ?? '',
    ...profile.legacyAliases,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}
