import type { LineageAuthorInput } from '../types/enneagram';

export interface LineageSeedAuthor extends LineageAuthorInput {
  id: string;
  sortOrder: number;
}

export const LINEAGE_SEED_AUTHORS: readonly LineageSeedAuthor[] = [
  {
    id: 'lineage-01-gurdjieff',
    sortOrder: 0,
    period: '1910s–1920s',
    authorName: 'G. I. Gurdjieff',
    roleTitle: 'The Universal Diagram of Process',
    summary:
      'Introduced the Enneagram as a dynamic diagram of the Law of Seven and Law of Three governing how processes unfold.',
    eraFocus: 'Process & Cosmology',
    isMajorShift: true,
    portraitUrl: '/assets/lineage/01-gurdjieff.jpg',
    portraitFocal: 'face',
    principalSources: 'In Search of the Miraculous (recorded by P. D. Ouspensky, 1949)',
    definition:
      'A universal diagram representing the laws governing the development of processes (Law of Seven & Law of Three), not a personality classification.',
    foundationalConcepts:
      'Law of Seven (musical octave Do–Re–Mi–Fa–Sol–La–Si–Do), Law of Three (Active, Passive, Reconciling forces), Intervals (Mi–Fa, Si–Do), Shocks, Inner Triangle (3–6–9), Food Diagram (physical food, air, impressions).',
    methodology:
      'Mathematical examination, musical analogy, process observation, dynamic physical movement exercises.',
    process:
      'Do → Re/Mi → First Interval (Mi–Fa shock) → Fa/Sol/La/Si → Second Interval (Si–Do shock) → Completion & Renewal.',
    contributionAndLimitations:
      'Established the process-based foundation. Do NOT attribute nine permanent anatomical or psychological personality meanings to Gurdjieff.',
  },
  {
    id: 'lineage-02-ouspensky',
    sortOrder: 1,
    period: '1920s–1949',
    authorName: 'P. D. Ouspensky',
    roleTitle: 'Systematization & Cosmological Interpretation',
    summary:
      'Preserved Gurdjieff’s teaching in print and systematized the recurring decimal sequence and three interacting octaves.',
    eraFocus: 'Process & Cosmology',
    isMajorShift: false,
    portraitUrl: '/assets/lineage/02-ouspensky.jpg',
    portraitFocal: 'face',
    principalSources: 'In Search of the Miraculous: Fragments of an Unknown Teaching (1949)',
    definition:
      'A mathematical and cosmological symbol representing the development and interaction of processes across scales.',
    foundationalConcepts:
      'Recurring decimal expansion (1/7 = 0.142857... generating 1 → 4 → 2 → 8 → 5 → 7), triangle (3–6–9), Food Diagram (three interacting octaves), transformation of energies.',
    methodology:
      'Mathematical derivation, musical analogy, food diagram analysis, comparative interpretation, speculative anatomical correspondences.',
    process:
      'Simultaneous transformation of three interacting octaves (physical food entering at 9, air at 3, impressions at 6).',
    contributionAndLimitations:
      'Preserved and systematized Gurdjieff’s teaching in print. Anatomical correspondences are Ouspensky’s speculative interpretation, not established science.',
  },
  {
    id: 'lineage-03-ichazo',
    sortOrder: 2,
    period: '1950s–1970s',
    authorName: 'Oscar Ichazo',
    roleTitle: 'Protoanalysis & Ego-Fixation',
    summary:
      'Linked the nine points to distinct ego-fixations, passions, virtues, and Holy Ideas within a system of spiritual realization.',
    eraFocus: 'Fixation & Character',
    isMajorShift: true,
    portraitUrl: '/assets/lineage/03-ichazo.jpg',
    portraitFocal: 'face',
    principalSources:
      'The Human Process for Enlightenment and Freedom; Letters to the School; The Arica Training',
    definition:
      'A decisive transition linking the nine points to nine distinct patterns of ego-fixation within a broader system of spiritual realization (Protoanalysis).',
    foundationalConcepts:
      'Enneagram of Fixations, Passions (Anger, Pride, Deceit, Envy, Avarice, Fear, Gluttony, Lust, Sloth), Virtues (Serenity, Humility, Truthfulness, Equanimity, Non-attachment, Courage, Sobriety, Innocence, Action), Holy Ideas, three instinctual drives (SP, SX, SO).',
    methodology:
      'Classification of fixations, passions, virtues, and Holy Ideas; self-observation of repetitive mechanisms; meditation; contemplative exercises.',
    process:
      'Essential awareness → Loss of essential awareness → Ego-fixation → Passion & mechanical behavior → Self-observation & inner work → Recovery of Virtue & Holy Idea.',
    contributionAndLimitations:
      'Built the architecture from which the personality Enneagram emerged. Not merely a personality quiz—its purpose is overcoming egoic fixation for higher consciousness.',
  },
  {
    id: 'lineage-04-naranjo',
    sortOrder: 3,
    period: 'Early 1970s–onward',
    authorName: 'Claudio Naranjo',
    roleTitle: 'Characterology & the 27 Subtypes',
    summary:
      'Mapped how Ichazo’s ego-fixations manifest through defense mechanisms, neurotic needs, and 27 instinctual subtypes.',
    eraFocus: 'Fixation & Character',
    isMajorShift: false,
    portraitUrl: '/assets/lineage/04-naranjo.jpg',
    portraitFocal: 'face',
    principalSources: 'Character and Neurosis; Ennea-Type Structures; The Enneagram of Society',
    definition:
      'A psychological and characterological map of how ego-fixations manifest in human character, defenses, and neurosis.',
    foundationalConcepts:
      'Character structure, Fixation, Passion, Defense mechanisms, Neurotic needs, 27 instinctual subtypes (9 types × SP/SX/SO).',
    methodology:
      'Characterological comparison (with psychoanalysis, Gestalt, and psychiatric characterology), psychological observation, experiential group work, subtype differentiation, contemplative inquiry.',
    process:
      'Formative experience & disposition → Psychological adaptation → Fixation & passion → Defensive character structure → Self-observation & disidentification.',
    contributionAndLimitations:
      'Made the Enneagram deeply psychological and established the 27 subtypes. His psychiatric/characterological analogies are a theoretical framework, not a validated clinical diagnostic classification.',
  },
  {
    id: 'lineage-05-palmer',
    sortOrder: 4,
    period: 'Early 1970s–1988+',
    authorName: 'Helen Palmer',
    roleTitle: 'The Narrative Tradition & Phenomenology',
    summary:
      'Pioneered the panel method to investigate each type’s lived experience and habitual patterns of attention.',
    eraFocus: 'Fixation & Character',
    isMajorShift: false,
    portraitUrl: '/assets/lineage/05-palmer.jpg',
    portraitFocal: 'face',
    principalSources: 'The Enneagram: Understanding Yourself and the Others in Your Life (1988)',
    definition:
      'A system for understanding the habitual patterns of attention through which individuals experience themselves and the world, centered on lived subjective experience.',
    foundationalConcepts:
      'Attention (habitual direction of awareness), Automatic patterns, Perspective, Self-observation.',
    methodology:
      'The Narrative Tradition panel method: gathering self-identified type members to speak directly about internal attention, motivations, and reactions so each type acts as its own witness and teacher.',
    process:
      'Habitual attention → Interpretation & reaction → Recognition of what attention fixates upon → Detachment of attention & conscious observation.',
    contributionAndLimitations:
      'Methodological breakthrough that made the Enneagram accessible for interpersonal understanding. Emphasizes phenomenology over constructing a comprehensive theory of psychopathology.',
  },
  {
    id: 'lineage-06-riso',
    sortOrder: 5,
    period: '1977–1987+',
    authorName: 'Don Richard Riso',
    roleTitle: 'Nine Levels of Development',
    summary:
      'Added a vertical dimension to personality showing how each type shifts across healthy, average, and unhealthy functioning.',
    eraFocus: 'Developmental & Spiritual',
    isMajorShift: false,
    portraitUrl: '/assets/lineage/06-riso.jpg',
    portraitFocal: 'face',
    principalSources: 'Personality Types (1987); Understanding the Enneagram',
    definition:
      'A developmental model of personality revealing how the same Enneagram type manifests differently depending on degree of psychological health, ego-identification, and fixation.',
    foundationalConcepts:
      'Basic type, Basic fear, Basic desire, Nine Levels of Development (Healthy 1–3, Average 4–6, Unhealthy 7–9), Hornevian Groups, Harmonic Groups.',
    methodology:
      'Developmental and comparative analysis of basic motivation, psychological defenses, attitudes toward self and others, behavioral tendencies, and degrees of psychological freedom.',
    process:
      'Movement along a fluid vertical continuum—Healthy (1–3, flexibility & consciousness), Average (4–6, defenses & self-image), Unhealthy (7–9, rigidity & destructive patterns)—rather than a fixed linear sequence.',
    contributionAndLimitations:
      'Transformed the Enneagram from horizontal categories into a vertical developmental model. Riso’s signature original contribution is the Levels of Development (introduced in 1977, later expanded with Russ Hudson).',
  },
  {
    id: 'lineage-07-hudson',
    sortOrder: 6,
    period: '1990s–onward',
    authorName: 'Russ Hudson',
    roleTitle: 'Centers of Intelligence & Presence',
    summary:
      'Expanded the developmental model with a focus on the three centers of intelligence and waking up from distraction to presence.',
    eraFocus: 'Developmental & Spiritual',
    isMajorShift: false,
    portraitUrl: '/assets/lineage/07-hudson.jpg',
    portraitFocal: 'face',
    principalSources:
      'Personality Types (with Don Richard Riso); The Wisdom of the Enneagram (with Riso); teachings on presence',
    definition:
      'A framework for recognizing the habitual patterns of thinking, feeling, and acting that distract consciousness from immediate presence and essential nature.',
    foundationalConcepts:
      'Three Centers of Intelligence (Body/Instinctive 8–9–1, Heart/Feeling 2–3–4, Head/Thinking 5–6–7), Presence, Identification, Passion & fixation, Self-observation, RHETI.',
    methodology:
      'Developmental type analysis, center-based observation, tracking habitual attention vs. avoidance, experiential inquiry, and type integration.',
    process:
      'Habitual patterns of attention → Filtered perception → Ego identification → Self-observation reveals mechanisms → Attention relaxes → More immediate presence with experience.',
    contributionAndLimitations:
      'Deepened the experiential and spiritual dimensions of self-observation and presence. Preserve the distinction: Riso originated the Levels of Development, while Hudson increasingly emphasized centers and presence.',
  },
  {
    id: 'lineage-08-almaas',
    sortOrder: 7,
    period: '1970s–2000+',
    authorName: 'A. H. Almaas',
    roleTitle: 'Holy Ideas & the Diamond Approach',
    summary:
      'Reframed fixations as ontological delusions obscuring direct, objective perceptions of reality known as the Holy Ideas.',
    eraFocus: 'Developmental & Spiritual',
    isMajorShift: false,
    portraitUrl: '/assets/lineage/08-almaas.jpg',
    portraitFocal: 'top',
    principalSources: 'Facets of Unity: The Enneagram of Holy Ideas (2000)',
    definition:
      'A spiritual and ontological map of the relationship between egoic perception and objective reality, presenting the Holy Ideas as nine differentiated facets of Being.',
    foundationalConcepts:
      'Essence, Holy Ideas, Fixation (as restricted mental perspective), Delusion (loss of a Holy Idea), Basic trust, Direct experiential inquiry.',
    methodology:
      'The Diamond Approach: direct present-moment inquiry into beliefs, felt sensations, and underlying assumptions alongside embodied awareness and work with Essence.',
    process:
      'Objective perception (Holy Idea) → Obscuration/loss → Egoic delusion → Fixation & psychological complex → Direct inquiry & recognition → Recovery of the Holy Idea.',
    contributionAndLimitations:
      'Shifted the inquiry from “What does this type do?” to “What understanding of reality has become obscured?” Primarily philosophical, metaphysical, and contemplative rather than trait classification.',
  },
  {
    id: 'lineage-09-maitri',
    sortOrder: 8,
    period: '1970s–2005+',
    authorName: 'Sandra Maitri',
    roleTitle: 'The Soul & Essence',
    summary:
      'Distinguished the soul’s essential nature from constructed personality structures, exploring passions as paths back to virtues.',
    eraFocus: 'Developmental & Spiritual',
    isMajorShift: false,
    portraitUrl: '/assets/lineage/09-maitri.jpg',
    portraitFocal: 'face',
    principalSources:
      'The Spiritual Dimension of the Enneagram: Nine Faces of the Soul (2001); The Enneagram of Passions and Virtues: Finding the Way Home (2005)',
    definition:
      'A spiritual and psychological interpretation centered on the soul, viewing personality as a structure formed inside the soul that gets mistaken for the entirety of identity.',
    foundationalConcepts:
      'Soul (domain of lived experience and Being), Personality, Essence (differentiated qualities), Passion (orientation around deficiency), Virtue (heart quality beyond ego).',
    methodology:
      'Observation of personality patterns, examination of childhood and formative experience, investigation of passions, distinguishing ego from soul, and experiential reflection on Being.',
    process:
      'Soul & essential nature → Formative experiences → Development of personality → Identification & passion → Self-understanding & spiritual inquiry → Recovery of Essence & virtue.',
    contributionAndLimitations:
      'Articulated how the nine character structures exist inside the deeper spiritual development of the soul, rather than defining the entirety of the self.',
  },
  {
    id: 'lineage-10-chestnut',
    sortOrder: 9,
    period: '2000s–2013+',
    authorName: 'Beatrice Chestnut',
    roleTitle: '27 Subtypes & Multidimensional Personality',
    summary:
      'Systematized Naranjo’s 27 instinctual subtypes for a contemporary audience, explaining wide variation within each core type.',
    eraFocus: 'Instincts & Subtypes',
    isMajorShift: false,
    portraitUrl: '/assets/lineage/10-chestnut.jpg',
    portraitFocal: 'top',
    principalSources: 'The Complete Enneagram: 27 Paths to Greater Self-Knowledge (2013)',
    definition:
      'A multidimensional framework examining the interaction between the nine core personality structures and the three instinctual orientations to produce 27 subtypes.',
    foundationalConcepts:
      'Core type, Instinctual variant, Self-Preservation, Social, Sexual / One-to-One, Subtype (Core Type + Dominant Instinct).',
    methodology:
      'Comparative and descriptive analysis of the nine core types across their three instinctual manifestations, motivations, fears, interpersonal strategies, and growth difficulties.',
    process:
      'Core Type (1–9) + Dominant Instinct (SP / SO / SX) → 27 distinct instinctual subtype configurations shaping priorities and strategies.',
    contributionAndLimitations:
      'Clarified why people sharing the same core fixation behave very differently. Treats instinctual orientation as a modifying dimension of personality—distinct from Luckovich’s instinct-first thesis.',
  },
  {
    id: 'lineage-11-luckovich',
    sortOrder: 10,
    period: 'Contemporary',
    authorName: 'John Luckovich',
    roleTitle: 'Instinctual Drives as Foundation',
    summary:
      'Reversed the conventional model by proposing that instinctual drives are foundational and personality forms to serve them.',
    eraFocus: 'Instincts & Subtypes',
    isMajorShift: true,
    portraitUrl: '/assets/lineage/11-luckovich.jpg',
    portraitFocal: 'face',
    principalSources: 'The Instinctual Drives and the Enneagram',
    definition:
      'A theoretical reversal proposing that instinctual drives are foundational to personality—and that Enneagram personality structure develops partly as a strategy for fulfilling instinctual needs.',
    foundationalConcepts:
      'Instinct as motivational system (Needs, Aims, Energies, Approaches), Self-Preservation / Sexual / Social drives, Instinctual identification, Instinctual stacking (Dominant / Secondary / Blindspot), Autonomy conflicts.',
    methodology:
      'Studying instincts independently of type via biological/evolutionary inquiry, identifying instinctual aims and approaches, tracking identification and blindspots, and embodied self-observation.',
    process:
      'Biological & emotional needs → Instinctual drives → Instinctual approaches → Psychological identification → Personality structure (type as strategy) → Inner work & self-remembrance.',
    contributionAndLimitations:
      'Repositions instinctual drives as primary motivational systems rather than secondary type modifiers, opening inquiry into biology, evolution, identity, and embodiment. Synthesized conceptually rather than claiming one rigid universal sequence.',
  },
];
