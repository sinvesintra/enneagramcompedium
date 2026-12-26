import type { CoreType } from '../types/enneagram';
import type { InstinctId } from './libraryStore';

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export const TYPE_HUB_FAQS: Record<CoreType, SeoFaqItem[]> = {
  '1': [
    {
      question: 'How does Type 1 balance Calibration and Rigorism in The Enneagram Compendium?',
      answer:
        'Type 1 tracks discrepancy against an internal standard early. Its functional virtue is Calibration (proportionate ethical discernment), while its fixation is Rigorism—rigid fault-finding and reaction formation masking unspoken anger.',
    },
    {
      question: 'What is the difference between 1w9 and 1w2 wings?',
      answer:
        'A 1w9 wing cools expression toward measured, unhurried detachment and long-horizon reform. A 1w2 wing directs correction interpersonally into hands-on advocacy, mentorship, and active intervention.',
    },
    {
      question: 'What are Type 1 arrow connections?',
      answer:
        'Under sustained pressure, Type 1 contracts toward Point 4 brooding and grievance. When rigid verdicts relax, integration opens toward Point 7 curiosity, perspective, and proportion.',
    },
  ],
  '2': [
    {
      question: 'What defines Type 2 beyond surface helpfulness?',
      answer:
        'Type 2 monitors emotional atmosphere and relational bids in real time. Its virtue is unforced Attunement, whereas its fixation of Indebtedness organizes giving around unspoken obligation and pride masked as selflessness.',
    },
    {
      question: 'How do 2w1 and 2w3 wings alter Type 2 expression?',
      answer:
        'The 2w1 wing anchors caretaking in duty, propriety, and conscientious service. The 2w3 wing amplifies social polish, visibility, charisma, and image-aware warmth.',
    },
    {
      question: 'How does Type 2 shift along its arrows?',
      answer:
        'When unreciprocated effort boils over, Type 2 moves defensively toward Point 8 entitlement and confrontation. Moving toward Point 4 restores honest ownership of personal lack and emotional need.',
    },
  ],
  '3': [
    {
      question: 'What separates Type 3 Efficacy from Artifice?',
      answer:
        'In the Compendium framework, Type 3 converts ambiguity into measurable competence (Efficacy). Fixated, Identification drives Artifice and Vanity—curating persona and achievements to secure external admiration.',
    },
    {
      question: 'What distinguishes 3w2 from 3w4?',
      answer:
        'The 3w2 wing wraps ambition in warmth, rapport, and crowd-facing likability. The 3w4 wing favors selective prestige, cultured signature craft, and distinct personal aesthetic.',
    },
    {
      question: 'What are Type 3 stress and growth lines?',
      answer:
        'Overextension can drop Type 3 into Point 9 numbing and mechanical disengagement. Grounding toward Point 6 shifts focus from solo image control toward accountable trust and shared reality.',
    },
  ],
  '4': [
    {
      question: 'Why does the Compendium pair Type 4 Interiority with Estrangement?',
      answer:
        'Type 4 attends closely to symbolic resonance, longing, and subtle emotional tone (Interiority). Under fixation, Introjection magnifies difference into Estrangement and Envy, treating ordinary stability as exile.',
    },
    {
      question: 'How do 4w3 and 4w5 wings contrast?',
      answer:
        'The 4w3 wing pushes inward longing outward into performance, recognized style, and audience resonance. The 4w5 wing strips display back into austere privacy, symbolism, and conceptual distance.',
    },
    {
      question: 'How do arrows operate for Type 4?',
      answer:
        'When distance feels intolerable, Type 4 reaches outward with Point 2 clinging and emotional testing. Stepping toward Point 1 converts rumination into steady craft, structure, and objective action.',
    },
  ],
  '5': [
    {
      question: 'What distinguishes Type 5 Lucidity from Insularity?',
      answer:
        'Type 5 strips experience down to crisp structural models (Lucidity). When driven by Avarice and Isolation of Affect, that boundary hardens into Insularity—hoarding time and energy while postponing contact.',
    },
    {
      question: 'What is the difference between 5w4 and 5w6?',
      answer:
        'A 5w4 wing blends analytical insight with moody aesthetics and personal voice. A 5w6 wing sharpens empirical verification, tactical troubleshooting, and durable system-building.',
    },
    {
      question: 'How do arrows express in Type 5?',
      answer:
        'Depleted reserves can scatter Type 5 into restless Point 7 distraction and sampling. Moving into Point 8 brings mental clarity directly back into bodily presence and decisive action.',
    },
  ],
  '6': [
    {
      question: 'How does Type 6 operate between Verification and Hyper-Vigilance?',
      answer:
        'Type 6 stress-tests evidence, loyalties, and blind spots before placing trust (Verification). Fixated, Fear and Projection create Hyper-Vigilance—ceaseless worst-case auditing where safety feels temporary.',
    },
    {
      question: 'How do 6w5 and 6w7 differ?',
      answer:
        'The 6w5 wing draws vigilance inward into investigative distance and guarded self-reliance. The 6w7 wing balances anxiety with camaraderie, humor, and rapid conversational reframing.',
    },
    {
      question: 'What are the arrow directions for Type 6?',
      answer:
        'Acute pressure pushes Type 6 toward Point 3 image posturing and defensive over-performance. Integration toward Point 9 quiets threat rehearsal enough to trust grounded bodily instinct.',
    },
  ],
  '7': [
    {
      question: 'What defines Type 7 Synthesis versus Dispersion?',
      answer:
        'Type 7 weaves distant concepts and possibilities into rapid forward momentum (Synthesis). Fixated on Gluttony and Rationalization, Dispersion keeps every escape option open to avoid constraint or pain.',
    },
    {
      question: 'How do 7w6 and 7w8 wings shape Type 7?',
      answer:
        'The 7w6 wing anchors bright ideation inside social loyalty, wit, and collaborative warmth. The 7w8 wing adds blunt realism, appetite for scale, and assertive territorial momentum.',
    },
    {
      question: 'How do Type 7 arrows behave?',
      answer:
        'Blocked freedom triggers sharp Point 1 impatience and rigid fault-finding. Grounding toward Point 5 slows scattered momentum into sustained focus, observation, and depth.',
    },
  ],
  '8': [
    {
      question: 'How does Type 8 contrast Sovereignty with Overreach?',
      answer:
        'Type 8 embodies bodily autonomy and unborrowed authority (Sovereignty). Driven by Denial and Lust/Excess, Overreach escalates force and territorial control before testing whether threat actually exists.',
    },
    {
      question: 'What distinguishes 8w7 from 8w9?',
      answer:
        'The 8w7 wing amplifies appetite, fast pivots, and audacious outward reach. The 8w9 wing strips back noise into calm endurance, strategic patience, and grounded weight.',
    },
    {
      question: 'What are Type 8 stress and integration arrows?',
      answer:
        'When cornered or exposed, Type 8 retreats toward secretive Point 5 calculation and detachment. Integration toward Point 2 allows direct strength to protect openly without dominating.',
    },
  ],
  '9': [
    {
      question: 'What separates Type 9 Receptivity from Inertia?',
      answer:
        'Type 9 senses whole-field perspectives without abrupt resistance (Receptivity). Fixated through Narcotization and Sloth, Inertia dims personal urgency and stays parked in familiar equilibrium.',
    },
    {
      question: 'How do 9w8 and 9w1 wings differ?',
      answer:
        'The 9w8 wing supplies firmer boundaries, earthy directness, and visceral pushback. The 9w1 wing brings principled proportion, calm stewardship, and orderly ideals.',
    },
    {
      question: 'How do arrows work for Type 9?',
      answer:
        'Long-deferred friction fractures into anxious Point 6 worst-case rumination. Stepping into Point 3 awakens focused self-assertion, personal ambition, and clear priority.',
    },
  ],
};

export const INSTINCT_HUB_FAQS: Record<InstinctId, SeoFaqItem[]> = {
  sp: [
    {
      question: 'What does the Self-Preservation (SP) instinct prioritize in typing?',
      answer:
        'Self-Preservation tracks somatic stamina, health, shelter, material buffers, and daily rhythm. Dominant SP frames decisions around practical sustainability before social or erotic bids register.',
    },
    {
      question: 'How does SP-blindness manifest in sp-last stackings?',
      answer:
        'When SP is the blind spot (so/sx or sx/so), pacing, sleep, domestic maintenance, and financial buffers are routinely neglected or treated as mundane distractions until physical or logistical strain intervenes.',
    },
  ],
  so: [
    {
      question: 'Why is the Social (SO) instinct not the same as extroversion?',
      answer:
        'Social monitors status maps, shared norms, mutual contribution, and where everyone stands in the human field. Even an introverted SO-dominant automatically tracks collective context and reputation.',
    },
    {
      question: 'What is typical of SO-blindness (sp/sx or sx/sp)?',
      answer:
        'With Social last, reading unspoken group politics, maintaining broad networks, and managing long-term public alignment tend to slip past conscious priority.',
    },
  ],
  sx: [
    {
      question: 'How does The Enneagram Compendium define the Sexual (SX) drive?',
      answer:
        'Sexual is grounded in erotic charge, sensual attraction, display, merger, and energetic polarity—scanning continuously for living voltage rather than polite neutrality or generic one-on-one conversation.',
    },
    {
      question: 'What happens when SX is the blind spot (sp/so or so/sp)?',
      answer:
        'When Sexual sits last, raw erotic signaling, bold sensual pursuit, and heated polarity are frequently muted in favor of practical stability or social equilibrium.',
    },
  ],
};

export const TRIFIX_HUB_FAQS: SeoFaqItem[] = [
  {
    question: 'What is the difference between a Trifix stem and an ordered Tritype?',
    answer:
      'A Trifix selects one point from each Center of Intelligence (Heart 2–3–4, Head 5–6–7, Gut 8–9–1) and can be grouped canonically as 27 three-digit stems. Ordered Tritype notation places the core center first, followed by secondary and tertiary center influence.',
  },
  {
    question: 'Do wings and instincts still apply within a Trifix?',
    answer:
      'Yes. In The Enneagram Compendium, each fix may show a local wing tilt (for example 4w5-5w4-9w1), while the instinctual stacking (such as sp/sx) directs the dominant survival arena across the entire psyche.',
  },
];
