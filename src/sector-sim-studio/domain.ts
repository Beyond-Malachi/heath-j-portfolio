export type UserRole = 'admin' | 'tutor' | 'learner';
export type ElicitationTechnique = 'open' | 'probe' | 'scope' | 'summary';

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
  title: string;
  description: string;
  fields: Record<string, string>;
  collectionId: string;
  isActive: boolean;
  facts: InformationFact[];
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
  name: string;
  collectionIds: string[];
}

export interface ScenarioCollection {
  id: string;
  name: string;
  description: string;
}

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
  {
    id: 'context-setting',
    label: 'Context / setting',
    description: 'Optional location, background, or other useful context.',
    maxLength: 800,
    required: false,
  },
  {
    id: 'evaluation-notes',
    label: 'Evaluation notes',
    description: 'Optional skills or behaviours to include in the feedback.',
    maxLength: 800,
    required: false,
  },
];

export const initialCollections: ScenarioCollection[] = [
  {
    id: 'collection-discovery',
    name: 'Discovery foundations',
    description: 'Practise eliciting needs, constraints, and success criteria.',
  },
  {
    id: 'collection-workplace',
    name: 'Workplace conversations',
    description: 'Rehearse clear and respectful professional communication.',
  },
];

export const initialLearners: Learner[] = [
  {
    id: 'learner-demo',
    name: 'Casey Morgan · demo learner',
    collectionIds: ['collection-discovery', 'collection-workplace'],
  },
  {
    id: 'learner-jordan',
    name: 'Jordan Lee · demo learner',
    collectionIds: ['collection-discovery'],
  },
  {
    id: 'learner-samira',
    name: 'Samira Chen · demo learner',
    collectionIds: ['collection-workplace'],
  },
];

export const initialScenarios: Scenario[] = [
  {
    id: 'scenario-inventory',
    title: 'Untangling the stockroom requests',
    description:
      'Discover what a branch supervisor needs from a new stock-ordering process.',
    collectionId: 'collection-discovery',
    isActive: true,
    fields: {
      'learner-role': 'Business analyst',
      'partner-role': 'A busy branch supervisor',
      'open-information':
        'The organisation wants to make stock ordering easier for its branches. The current process causes delays, and the operations team has asked you to find out what should change.',
      'withheld-information':
        'Three branches submit requests, but only the branch supervisor can approve a purchase.\nDuplicate requests happen when staff cannot see an order that is already waiting for approval.\nFor the first release, branches need to see request status; automatic supplier ordering is out of scope.\nA useful outcome would be fewer duplicate requests and a clear approval trail.',
      'context-setting': 'A short discovery meeting at the end of a busy shift.',
      'evaluation-notes':
        'Listen for open questions, respectful probing, and a concise check-back.',
    },
    facts: [
      {
        id: 'inventory-roles',
        text: 'Three branches submit requests, but only the branch supervisor can approve a purchase.',
        technique: 'open',
      },
      {
        id: 'inventory-duplicates',
        text: 'Duplicate requests happen when staff cannot see an order that is already waiting for approval.',
        technique: 'probe',
      },
      {
        id: 'inventory-scope',
        text: 'For the first release, branches need to see request status; automatic supplier ordering is out of scope.',
        technique: 'scope',
      },
      {
        id: 'inventory-success',
        text: 'A useful outcome would be fewer duplicate requests and a clear approval trail.',
        technique: 'probe',
      },
    ],
  },
  {
    id: 'scenario-handover',
    title: 'A clearer shift handover',
    description:
      'Help a team lead explain what makes end-of-shift handovers unreliable.',
    collectionId: 'collection-workplace',
    isActive: true,
    fields: {
      'learner-role': 'Team coach',
      'partner-role': 'A frontline team lead',
      'open-information':
        'The team has raised concerns about missed details during shift changes. You have been asked to understand the situation before recommending a change.',
      'withheld-information':
        'Urgent customer issues are currently passed on verbally.\nThe evening team does not have access to the shared incident log.\nThe team would like a short, consistent handover with clear ownership.',
      'context-setting': 'A quiet moment during a shift overlap.',
      'evaluation-notes':
        'Acknowledge the pressure on both teams and check understanding.',
    },
    facts: [
      {
        id: 'handover-urgent',
        text: 'Urgent customer issues are currently passed on verbally.',
        technique: 'open',
      },
      {
        id: 'handover-log',
        text: 'The evening team does not have access to the shared incident log.',
        technique: 'probe',
      },
      {
        id: 'handover-success',
        text: 'The team would like a short, consistent handover with clear ownership.',
        technique: 'scope',
      },
    ],
  },
];

export function identifyTechnique(message: string): ElicitationTechnique | null {
  const text = message.toLowerCase();

  if (
    /\b(in scope|out of scope|scope|priority|prioritise|prioritize|success criteria|acceptance criteria|first release)\b/.test(
      text,
    )
  ) {
    return 'scope';
  }

  if (
    /\b(why|what led|what caused|tell me more|expand on|could you expand|what happens when|how often)\b/.test(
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
  const availableFact = scenario.facts.find(
    (fact) =>
      fact.technique === technique && !revealedFactIds.includes(fact.id),
  );

  if (availableFact) {
    return {
      text: `That's a helpful question. ${availableFact.text}`,
      fact: availableFact,
    };
  }

  if (technique === 'summary') {
    return {
      text: 'You have captured part of what I mean. What else would you like to check before suggesting a change?',
    };
  }

  if (technique === 'scope') {
    return {
      text: 'It would help to agree what matters most first. Which outcome or boundary would you like to explore?',
    };
  }

  if (technique === 'probe') {
    return {
      text: 'I can explain more. Which part of that would be most useful to unpack?',
    };
  }

  if (technique === 'open') {
    return {
      text: 'Let me think about that. Could you ask a little more about the people involved, what happens now, or what a good outcome looks like?',
    };
  }

  return {
    text: 'I am not sure I have explained that clearly. Could you ask an open question, explore why it happens, or check what success would look like?',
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
    : 'Try a follow-up such as “Why does that happen?” or “Could you tell me more?” to uncover a reason.';
  const focus = hasScopeQuestion
    ? 'You checked priorities or boundaries, which helps keep a proposed solution focused.'
    : 'Before proposing a solution, ask what success looks like and what should stay out of scope.';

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

export function createDemoAttempt(scenario: Scenario): ScenarioAttempt {
  return {
    id: 'attempt-demo',
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    learnerId: 'learner-jordan',
    learnerName: 'Jordan Lee · demo learner',
    completedAt: new Date().toISOString(),
    dialogue: [
      {
        id: 'demo-1',
        speaker: 'partner',
        text: 'We have had some trouble with the way stock requests are handled, and I would like it to be less confusing for the branches.',
        time: '9:24 AM',
      },
      {
        id: 'demo-2',
        speaker: 'learner',
        text: 'Could you walk me through who is involved in the approval process?',
        time: '9:25 AM',
      },
      {
        id: 'demo-3',
        speaker: 'partner',
        text: `That's a helpful question. ${scenario.facts[0]?.text ?? 'Several people contribute to the process.'}`,
        time: '9:25 AM',
        revealedFact: scenario.facts[0]?.id,
      },
      {
        id: 'demo-4',
        speaker: 'learner',
        text: 'Why do duplicate requests happen?',
        time: '9:27 AM',
      },
      {
        id: 'demo-5',
        speaker: 'partner',
        text: `That's a helpful question. ${scenario.facts[1]?.text ?? 'The team has noticed repeat requests.'}`,
        time: '9:27 AM',
        revealedFact: scenario.facts[1]?.id,
      },
      {
        id: 'demo-6',
        speaker: 'learner',
        text: 'To check my understanding, the team needs a clearer process. What should be in scope for the first release?',
        time: '9:29 AM',
      },
      {
        id: 'demo-7',
        speaker: 'partner',
        text: `That's a helpful question. ${scenario.facts[2]?.text ?? 'A simple first step would be most useful.'}`,
        time: '9:29 AM',
        revealedFact: scenario.facts[2]?.id,
      },
    ],
    feedback: [
      'You used an open question to invite the other person to explain their situation.',
      'Your follow-up explored a reason or consequence rather than stopping at the first answer.',
      'You checked priorities or boundaries, which helps keep a proposed solution focused.',
      'You uncovered 3 of 4 available information details.',
    ],
    score: 3,
  };
}
