export type UserRole = 'admin' | 'tutor' | 'learner';
export type ElicitationTechnique =
  | 'open'
  | 'closed'
  | 'probe'
  | 'scope'
  | 'summary';
export type DomainId = 'software-engineering' | 'vet-nursing' | 'financial-english';

export interface DemoPersona {
  name: string;
  title: string;
}

export interface SampleDomain {
  id: DomainId;
  label: string;
  course: string;
  collectionId: string;
  scenarioId: string;
  personas: Record<UserRole, DemoPersona>;
}

export interface TemplateField {
  id: string;
  label: string;
  description: string;
  maxLength: number;
  required: boolean;
}

export interface InformationFact {
  id: string;
  text: string;
  technique: Exclude<ElicitationTechnique, 'summary'>;
}

export interface Scenario {
  id: string;
  domainId: DomainId;
  title: string;
  description: string;
  fields: Record<string, string>;
  collectionId: string;
  isActive: boolean;
  facts: InformationFact[];
  sampleQuestions: [string, string, string];
  partnerReplies: Record<
    'open' | 'closed' | 'probe' | 'scope' | 'summary' | 'fallback',
    string
  >;
}

export interface DialogueTurn {
  id: string;
  speaker: 'learner' | 'partner';
  text: string;
  time: string;
  revealedFact?: string;
}

export interface ScenarioAttempt {
  id: string;
  scenarioId: string;
  domainId: DomainId;
  scenarioTitle: string;
  learnerId: string;
  learnerName: string;
  completedAt: string;
  dialogue: DialogueTurn[];
  feedback: string[];
  score: number;
}

export interface Learner {
  id: string;
  domainId: DomainId;
  name: string;
  profile: string;
  collectionIds: string[];
}

export interface ScenarioCollection {
  id: string;
  domainId: DomainId;
  name: string;
  description: string;
}

export const initialDomains: SampleDomain[] = [
  {
    id: 'software-engineering',
    label: 'Software engineering',
    course: 'BSc Computer Science · Software Engineering · Year 1',
    collectionId: 'collection-software',
    scenarioId: 'scenario-sports-centre',
    personas: {
      admin: { name: 'Dr. Avery Wells', title: 'School administrator & course coordinator' },
      tutor: { name: 'Jamie Foster', title: 'Systems analysis workshop tutor' },
      learner: { name: 'Casey Tran', title: 'First-year computer science student' },
    },
  },
  {
    id: 'vet-nursing',
    label: 'Veterinary nursing',
    course: 'Cert IV Veterinary Nursing',
    collectionId: 'collection-vet',
    scenarioId: 'scenario-vet-intake',
    personas: {
      admin: { name: 'Priya Nair', title: 'Vet Nursing course coordinator' },
      tutor: { name: 'Morgan Cole', title: 'TAFE / RTO veterinary nursing trainer' },
      learner: { name: 'Riley Bennett', title: 'Adult trainee · Certificate III in Animal Care' },
    },
  },
  {
    id: 'financial-english',
    label: 'Financial-services English',
    course: 'In-company English · CEFR B1 · 16 weeks',
    collectionId: 'collection-finance',
    scenarioId: 'scenario-financial-client',
    personas: {
      admin: { name: 'Lin Zhang', title: 'Senior teacher · needs-analysis & syllabus lead' },
      tutor: { name: 'Robin Chen', title: 'Experienced English teacher · new to financial services' },
      learner: { name: 'Wei Liu', title: 'Financial adviser · intermediate English user' },
    },
  },
];

export const defaultTemplateFields: TemplateField[] = [
  {
    id: 'learner-role',
    label: 'Learner role',
    description: 'Who the learner is in this conversation.',
    maxLength: 300,
    required: true,
  },
  {
    id: 'partner-role',
    label: 'Partner role',
    description: 'The person the learner will speak with.',
    maxLength: 300,
    required: true,
  },
  {
    id: 'open-information',
    label: 'Open information',
    description: 'What the learner can know before the conversation.',
    maxLength: 1200,
    required: true,
  },
  {
    id: 'withheld-information',
    label: 'Withheld information',
    description: 'One detail per line; details unlock through purposeful questions.',
    maxLength: 1600,
    required: true,
  },
];

export const initialCollections: ScenarioCollection[] = [
  {
    id: 'collection-software',
    domainId: 'software-engineering',
    name: 'Year 1 · Systems analysis',
    description: 'Assessment practice: understand a small business before proposing a solution.',
  },
  {
    id: 'collection-vet',
    domainId: 'vet-nursing',
    name: 'Vet nursing · Client intake',
    description: 'Practise collecting a clear history for the veterinary team.',
  },
  {
    id: 'collection-finance',
    domainId: 'financial-english',
    name: 'Financial English · Client meetings',
    description: 'Practise plain-English questions, summaries, and careful boundaries.',
  },
];

export const initialLearners: Learner[] = [
  {
    id: 'learner-software',
    domainId: 'software-engineering',
    name: 'Casey Tran',
    profile: 'Year 1 BSc Computer Science · Software Engineering stream',
    collectionIds: ['collection-software'],
  },
  {
    id: 'learner-vet',
    domainId: 'vet-nursing',
    name: 'Riley Bennett',
    profile: 'Adult Cert IV trainee · already holds Certificate III in Animal Care',
    collectionIds: ['collection-vet'],
  },
  {
    id: 'learner-finance',
    domainId: 'financial-english',
    name: 'Wei Liu',
    profile: 'Financial adviser · B1 English · clearer client conversations',
    collectionIds: ['collection-finance'],
  },
];

export const defaultPartnerReplies: Record<
  DomainId,
  Scenario['partnerReplies']
> = {
  'software-engineering': {
    open: 'Which users or part of the registration journey would you like to understand first?',
    closed: 'I would need to check our current records to be certain about that detail.',
    probe: 'I can explain more. Which part of the current process would you like me to describe?',
    scope: 'It would help to agree what belongs in a first release. Which boundary should we talk through?',
    summary: 'That is a fair summary. What should we confirm before you write up the requirements?',
    fallback: 'I am not sure I have explained that clearly. What would you like to ask about the users, the current process, or the first release?',
  },
  'vet-nursing': {
    open: 'I can tell you more about Pepper. What would be most useful to record for the veterinary team?',
    closed: 'I am not sure about that detail, but I can tell you what I have noticed.',
    probe: 'I will try to remember. Is there a particular symptom or change you would like me to explain?',
    scope: 'That is important to pass on. What would you like the vet to review first?',
    summary: 'Yes, that is what I have noticed. Is there anything else you need to note for the vet?',
    fallback: 'I am a little worried and may have missed something. Could you ask one question at a time about Pepper and when this started?',
  },
  'financial-english': {
    open: 'I am still learning how local investment works. What would you like to know about my goals?',
    closed: 'I am not sure about that detail; I only know what I have been told about my own plans.',
    probe: 'I can explain my thinking. Would it help to talk about my time frame or how much risk I feel comfortable with?',
    scope: 'I would like general information today, not a promise or personal recommendation. What can we clarify together?',
    summary: 'Yes, that is what I mean. Could you recap the key points in simple language so I can check I understood?',
    fallback: 'I am not sure I understood. Could you ask one short question, and explain any difficult financial words?',
  },
};

export const initialScenarios: Scenario[] = [
  {
    id: 'scenario-sports-centre',
    domainId: 'software-engineering',
    title: 'A better season at the sports centre',
    description: 'Interview Pat Robins, a centre manager, before proposing a player and events web app.',
    collectionId: 'collection-software',
    isActive: true,
    fields: {
      'learner-role': 'First-year software engineering student',
      'partner-role': 'Pat Robins',
      'open-information':
        'The centre uses paper forms, email, and spreadsheets for registrations, events, and family updates. The manager wants a simpler web app. Find out who uses it and what is not working before suggesting requirements.',
      'withheld-information':
        'Many families register more than one child, and volunteers also need to add players to a team.\nSome activities are split into junior and adult age groups, but the age bands vary by sport and are not recorded consistently.\nEvent sign-ups are missed because event details and player registrations are kept in separate places.\nFor the first release, the centre needs player registration and event sign-ups; online membership payments can stay out of scope.\nThe manager wants fewer incomplete registrations and a reliable way to contact families about schedule changes.',
    },
    facts: [
      {
        id: 'sports-users',
        text: 'Many families register more than one child, and volunteers also need to add players to a team.',
        technique: 'open',
      },
      {
        id: 'sports-age-groups',
        text: 'Some activities are split into junior and adult age groups, but the age bands vary by sport and are not recorded consistently.',
        technique: 'closed',
      },
      {
        id: 'sports-event-signups',
        text: 'Event sign-ups and coaching notices are missed because updates are split across social pages and spreadsheets.',
        technique: 'probe',
      },
      {
        id: 'sports-scope',
        text: 'For the first release, the centre needs player registration and event sign-ups; online membership payments can stay out of scope.',
        technique: 'scope',
      },
      {
        id: 'sports-success',
        text: 'The manager wants fewer incomplete registrations and a reliable way to contact families about schedule changes.',
        technique: 'probe',
      },
    ],
    sampleQuestions: [
      'Who needs to use the registration service, and who updates player details?',
      'Could you tell me more about why event sign-ups get missed?',
      'What should be in scope for the first release, and what can stay out of scope?',
    ],
    partnerReplies: defaultPartnerReplies['software-engineering'],
  },
  {
    id: 'scenario-vet-intake',
    domainId: 'vet-nursing',
    title: 'Taking a clear first history',
    description: 'Practise listening to a pet owner and recording details for the veterinary team.',
    collectionId: 'collection-vet',
    isActive: true,
    fields: {
      'learner-role': 'Cert IV Veterinary Nursing trainee with a Certificate III in Animal Care',
      'partner-role': 'Owner of Pepper, a seven-year-old terrier',
      'open-information':
        'Pepper has seemed unwell since this morning. The owner has brought her to the clinic and is worried. Ask clear, calm questions and record what the owner says for the veterinary team. Your task is information gathering, not diagnosis.',
      'withheld-information':
        'Pepper vomited twice early this morning, and the owner first noticed it just after breakfast.\nPepper has eaten less than usual and is drinking only small amounts of water.\nYesterday the owner found a soft toy with a piece missing, but did not see Pepper swallow anything.\nPepper takes no regular medication; the owner is unsure when her last vaccination was.',
    },
    facts: [
      {
        id: 'pepper-onset',
        text: 'Pepper vomited twice early this morning, and the owner first noticed it just after breakfast.',
        technique: 'open',
      },
      {
        id: 'pepper-appetite',
        text: 'Pepper has eaten less than usual and is drinking only small amounts of water.',
        technique: 'probe',
      },
      {
        id: 'pepper-toy',
        text: 'Yesterday the owner found a soft toy with a piece missing, but did not see Pepper swallow anything.',
        technique: 'probe',
      },
      {
        id: 'pepper-medication',
        text: 'Pepper takes no regular medication; the owner is unsure when her last vaccination was.',
        technique: 'scope',
      },
    ],
    sampleQuestions: [
      'When did Pepper first seem unwell, and what did you notice?',
      'Could you tell me more about how often she has vomited and what she has been drinking?',
      'What should I record for the vet to review first?',
    ],
    partnerReplies: defaultPartnerReplies['vet-nursing'],
  },
  {
    id: 'scenario-financial-client',
    domainId: 'financial-english',
    title: 'Understanding a new client’s goals',
    description: 'Practise a clear, careful first conversation about local investment interests.',
    collectionId: 'collection-finance',
    isActive: true,
    fields: {
      'learner-role':
        'Financial adviser practising workplace English at CEFR B1 level',
      'partner-role': 'English-speaking client visiting from Hong Kong',
      'open-information':
        'The client is curious about businesses in the local region and has a budget in mind, but does not know the local market. Ask about goals, time frame, and comfort with risk. Use clear language, check understanding, and do not promise returns or give legal advice.',
      'withheld-information':
        'The client is interested in renewable energy and local food businesses, and is considering investing around 50,000 US dollars.\nThe client hopes to invest for about five years and is uncomfortable with large losses.\nThe client wants a plain-English overview of the local process, not a recommendation today.\nThe client has questions about tax and local rules; they should be referred to a qualified specialist rather than guessed at.',
    },
    facts: [
      {
        id: 'client-interest',
        text: 'The client is interested in renewable energy and local food businesses, and is considering investing around 50,000 US dollars.',
        technique: 'open',
      },
      {
        id: 'client-horizon',
        text: 'The client hopes to invest for about five years and is uncomfortable with large losses.',
        technique: 'probe',
      },
      {
        id: 'client-boundary',
        text: 'The client wants a plain-English overview of the local process, not a recommendation today.',
        technique: 'scope',
      },
      {
        id: 'client-rules',
        text: 'The client has questions about tax and local rules; they should be referred to a qualified specialist rather than guessed at.',
        technique: 'probe',
      },
    ],
    sampleQuestions: [
      'Which types of local business interest you, and what budget do you have in mind?',
      'Could you tell me more about your time frame and how much risk feels comfortable?',
      'What would you like to understand today, and what should stay out of scope?',
    ],
    partnerReplies: defaultPartnerReplies['financial-english'],
  },
];

export function identifyTechnique(message: string): ElicitationTechnique | null {
  const text = message.toLowerCase();

  if (
    /\b(in scope|out of scope|scope|priority|prioritise|prioritize|success criteria|acceptance criteria|first release|what should i record|record for the vet|handover|what should we focus on)\b/.test(
      text,
    )
  ) {
    return 'scope';
  }

  if (
    /\b(why|what led|what caused|tell me more|more about|expand on|could you expand|what happens when|how often|how many|how much|risk|symptoms?)\b/.test(
      text,
    )
  ) {
    return 'probe';
  }

  if (
    /\b(so it sounds|to check my understanding|if i understand|let me check i have this right)\b/.test(
      text,
    )
  ) {
    return 'summary';
  }

  if (/^\s*(can|could) you (tell|describe|explain|share|outline)\b/.test(text)) {
    return 'open';
  }

  if (
    /^\s*(is|are|do|does|did|can|could|has|have|will|would|was|were)\b/.test(
      text,
    )
  ) {
    return 'closed';
  }

  if (
    /\b(what|which|who|when|where|how|could you|would you|can you|tell me|describe|walk me through|explain)\b/.test(
      text,
    )
  ) {
    return 'open';
  }

  return null;
}

export function buildPartnerReply(
  scenario: Scenario,
  message: string,
  revealedFactIds: string[],
): { text: string; fact?: InformationFact } {
  const technique = identifyTechnique(message);
  const matchingFacts = scenario.facts.filter(
    (fact) =>
      fact.technique === technique && !revealedFactIds.includes(fact.id),
  );
  const availableFact =
    matchingFacts[0] ??
    (technique === 'closed'
      ? scenario.facts.find(
          (fact) =>
            fact.technique === 'open' && !revealedFactIds.includes(fact.id),
        )
      : undefined);

  if (availableFact) {
    return {
      text: availableFact.text,
      fact: availableFact,
    };
  }

  return {
    text: scenario.partnerReplies[technique ?? 'fallback'],
  };
}

export function createFactsFromText(text: string): InformationFact[] {
  const techniques: InformationFact['technique'][] = ['open', 'probe', 'scope'];

  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((factText, index) => ({
      id: `custom-fact-${index}`,
      text: factText,
      technique: techniques[index % techniques.length],
    }));
}

export function buildFeedback(dialogue: DialogueTurn[], facts: InformationFact[]) {
  const learnerMessages = dialogue
    .filter((turn) => turn.speaker === 'learner')
    .map((turn) => turn.text);
  const techniques = learnerMessages
    .map(identifyTechnique)
    .filter((item): item is ElicitationTechnique => item !== null);
  const revealedCount = dialogue.filter((turn) => turn.revealedFact).length;
  const hasOpenQuestion = techniques.includes('open');
  const hasProbe = techniques.includes('probe');
  const hasScopeQuestion = techniques.includes('scope');
  const score =
    Number(hasOpenQuestion) + Number(hasProbe) + Number(hasScopeQuestion);

  const strength = hasOpenQuestion
    ? 'You used an open question to invite the other person to explain their situation.'
    : 'You stayed with the scenario and kept the conversation moving.';
  const nextStep = hasProbe
    ? 'Your follow-up explored a reason or consequence rather than stopping at the first answer.'
    : 'Try a gentle follow-up to learn more about what is behind the first answer.';
  const focus = hasScopeQuestion
    ? 'You checked a priority or boundary before wrapping up.'
    : 'Before wrapping up, check the most important priority or boundary.';

  return {
    score,
    feedback: [
      strength,
      nextStep,
      focus,
      `You uncovered ${revealedCount} of ${facts.length} available information ${
        facts.length === 1 ? 'detail' : 'details'
      }.`,
    ],
  };
}

export function createDemoAttempt(
  scenario: Scenario,
  learner: Learner,
): ScenarioAttempt {
  const dialogue: DialogueTurn[] = [
    {
      id: `${scenario.id}-opening`,
      speaker: 'partner',
      text:
        scenario.fields['open-information'] ??
        'I would like to explain the situation and what I need.',
      time: '9:24 AM',
    },
  ];
  let revealedFactIds: string[] = [];

  for (const [index, question] of scenario.sampleQuestions.entries()) {
    dialogue.push({
      id: `${scenario.id}-learner-${index}`,
      speaker: 'learner',
      text: question,
      time: `9:${25 + index * 2} AM`,
    });
    const reply = buildPartnerReply(scenario, question, revealedFactIds);
    dialogue.push({
      id: `${scenario.id}-partner-${index}`,
      speaker: 'partner',
      text: reply.text,
      time: `9:${25 + index * 2} AM`,
      revealedFact: reply.fact?.id,
    });
    if (reply.fact) revealedFactIds = [...revealedFactIds, reply.fact.id];
  }

  const result = buildFeedback(dialogue, scenario.facts);

  return {
    id: `attempt-demo-${scenario.id}`,
    scenarioId: scenario.id,
    domainId: scenario.domainId,
    scenarioTitle: scenario.title,
    learnerId: learner.id,
    learnerName: learner.name,
    completedAt: new Date().toISOString(),
    dialogue,
    feedback: result.feedback,
    score: result.score,
  };
}
