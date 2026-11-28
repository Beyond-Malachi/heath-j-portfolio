import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  buildFeedback,
  buildPartnerReply,
  createDemoAttempt,
  createFactsFromText,
  defaultPartnerReplies,
  defaultTemplateFields,
  identifyTechnique,
  initialCollections,
  initialDomains,
  initialLearners,
  initialScenarios,
} from './domain';
import type {
  DialogueTurn,
  DomainId,
  Learner,
  Scenario,
  ScenarioAttempt,
  ScenarioCollection,
  TemplateField,
  UserRole,
} from './domain';
import { requestRoleplayTurn } from './roleplayApi';
import type { RoleplayRequest } from './roleplayApi';
import './SectorSimStudio.css';

type ViewId = 'practice' | 'scenarios' | 'reviews' | 'workspace' | 'template' | 'history';
type PracticeStatus = 'ready' | 'playing' | 'complete';
type ConversationMode = 'ai' | 'scripted';

const roleLabels: Record<UserRole, string> = {
  admin: 'Admin',
  tutor: 'Tutor',
  learner: 'Learner',
};

const techniqueLabels = {
  open: 'Open question',
  probe: 'Follow-up probe',
  scope: 'Scope check',
  summary: 'Check-back',
};

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime() {
  return new Date().toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function SectorSimStudioApp() {
  const [role, setRole] = useState<UserRole>('learner');
  const [conversationMode, setConversationMode] =
    useState<ConversationMode>('ai');
  const [selectedDomainId, setSelectedDomainId] = useState<DomainId>(
    initialDomains[0].id,
  );
  const [view, setView] = useState<ViewId>('practice');
  const [templateFields, setTemplateFields] = useState(defaultTemplateFields);
  const [scenarios, setScenarios] = useState(initialScenarios);
  const [collections, setCollections] = useState(initialCollections);
  const [learners, setLearners] = useState(initialLearners);
  const [selectedScenarioId, setSelectedScenarioId] = useState(
    initialDomains[0].scenarioId,
  );
  const [attempts, setAttempts] = useState<ScenarioAttempt[]>(() =>
    initialScenarios.map((scenario) => {
      const sampleLearner = initialLearners.find(
        (learner) => learner.domainId === scenario.domainId,
      );
      if (!sampleLearner) {
        throw new Error(`Missing sample learner for ${scenario.domainId}.`);
      }
      return createDemoAttempt(scenario, sampleLearner);
    }),
  );
  const [dialogue, setDialogue] = useState<DialogueTurn[]>([]);
  const [revealedFactIds, setRevealedFactIds] = useState<string[]>([]);
  const [practiceStatus, setPracticeStatus] = useState<PracticeStatus>('ready');
  const [draftMessage, setDraftMessage] = useState('');
  const [aiPending, setAiPending] = useState(false);
  const [aiError, setAiError] = useState('');
  const activeRequestId = useRef(0);
  const [editingScenario, setEditingScenario] = useState<Scenario | null | undefined>();
  const [templateNotice, setTemplateNotice] = useState('');
  const [collectionName, setCollectionName] = useState('');
  const [newLearnerName, setNewLearnerName] = useState('');
  const [workspaceNotice, setWorkspaceNotice] = useState('');
  const [reviewAttemptId, setReviewAttemptId] = useState<string | null>(null);

  const activeDomain =
    initialDomains.find((domain) => domain.id === selectedDomainId) ??
    initialDomains[0];
  const activePersona = activeDomain.personas[role];
  const currentLearner = learners.find(
    (learner) => learner.domainId === selectedDomainId,
  );
  const visibleScenarios = scenarios.filter((scenario) => {
    if (scenario.domainId !== selectedDomainId) return false;
    if (!scenario.isActive) return role !== 'learner';
    if (role !== 'learner') return true;
    return currentLearner?.collectionIds.includes(scenario.collectionId) ?? false;
  });
  const selectedScenario =
    visibleScenarios.find((scenario) => scenario.id === selectedScenarioId) ??
    visibleScenarios[0];
  const domainAttempts = attempts.filter(
    (attempt) => attempt.domainId === selectedDomainId,
  );
  const selectedReview =
    domainAttempts.find((attempt) => attempt.id === reviewAttemptId) ??
    domainAttempts[0];
  const visibleAttempts =
    role === 'learner'
      ? domainAttempts.filter((attempt) => attempt.learnerId === currentLearner?.id)
      : domainAttempts;

  const navigation = useMemo(() => {
    const items: { id: ViewId; label: string }[] = [
      { id: 'practice', label: role === 'learner' ? 'Practice' : 'Practice room' },
    ];

    if (role !== 'learner') {
      items.push(
        { id: 'scenarios', label: 'Scenarios' },
        { id: 'reviews', label: 'Performance' },
        { id: 'workspace', label: 'Workspace' },
      );
    } else {
      items.push({ id: 'history', label: 'My sessions' });
    }

    if (role === 'admin') items.push({ id: 'template', label: 'Template' });
    return items;
  }, [role]);

  const changeRole = (nextRole: UserRole) => {
    activeRequestId.current += 1;
    setRole(nextRole);
    setView('practice');
    setPracticeStatus('ready');
    setDialogue([]);
    setRevealedFactIds([]);
    setDraftMessage('');
    setAiPending(false);
    setAiError('');
  };

  const changeDomain = (nextDomainId: DomainId) => {
    const nextDomain = initialDomains.find((domain) => domain.id === nextDomainId);
    if (!nextDomain) return;
    activeRequestId.current += 1;
    setSelectedDomainId(nextDomain.id);
    setSelectedScenarioId(nextDomain.scenarioId);
    setView('practice');
    setPracticeStatus('ready');
    setDialogue([]);
    setRevealedFactIds([]);
    setDraftMessage('');
    setAiPending(false);
    setAiError('');
    setReviewAttemptId(null);
  };

  const buildRoleplayRequest = (
    scenario: Scenario,
    mode: RoleplayRequest['mode'],
    conversation: DialogueTurn[],
    message: string,
    knownRevealedFactIds: string[] = [],
  ): RoleplayRequest => ({
    mode,
    scenario: {
      title: scenario.title,
      learnerRole: scenario.fields['learner-role'] ?? 'Learner',
      partnerRole: scenario.fields['partner-role'] ?? 'Conversation partner',
      openInformation: scenario.fields['open-information'] ?? '',
      facts: scenario.facts,
    },
    dialogue: conversation.slice(-20).map(({ speaker, text, revealedFact }) => ({
      speaker,
      text,
      ...(revealedFact ? { revealedFact } : {}),
    })),
    revealedFactIds: knownRevealedFactIds,
    message,
  });

  const beginPractice = async () => {
    if (!selectedScenario) return;
    activeRequestId.current += 1;
    const requestId = activeRequestId.current;
    setAiError('');
    setRevealedFactIds([]);
    setDraftMessage('');
    setPracticeStatus('playing');
    if (conversationMode === 'scripted') {
      setDialogue([
        {
          id: makeId('turn'),
          speaker: 'partner',
          text: 'I am happy to talk. What would you like to know first?',
          time: formatTime(),
        },
      ]);
      return;
    }

    setDialogue([]);
    setAiPending(true);
    try {
      const response = await requestRoleplayTurn(
        buildRoleplayRequest(selectedScenario, 'opening', [], ''),
      );
      if (requestId !== activeRequestId.current) return;
      setDialogue([
        {
          id: makeId('turn'),
          speaker: 'partner',
          text: response.reply,
          time: formatTime(),
          revealedFact: response.revealedFactIds[0],
        },
      ]);
      setRevealedFactIds(response.revealedFactIds);
    } catch (error) {
      if (requestId !== activeRequestId.current) return;
      setPracticeStatus('ready');
      setAiError(
        error instanceof Error
          ? error.message
          : 'The AI partner could not start. Please try again.',
      );
    } finally {
      if (requestId === activeRequestId.current) setAiPending(false);
    }
  };

  const selectPracticeScenario = (scenarioId: string) => {
    activeRequestId.current += 1;
    setSelectedScenarioId(scenarioId);
    setPracticeStatus('ready');
    setDialogue([]);
    setRevealedFactIds([]);
    setDraftMessage('');
    setAiPending(false);
    setAiError('');
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draftMessage.trim();
    if (
      !text ||
      !selectedScenario ||
      practiceStatus !== 'playing' ||
      aiPending
    ) return;

    const learnerTurn: DialogueTurn = {
      id: makeId('turn'),
      speaker: 'learner',
      text,
      time: formatTime(),
    };
    const priorDialogue = dialogue;
    const requestId = activeRequestId.current;
    setAiError('');
    setDialogue([...priorDialogue, learnerTurn]);
    setDraftMessage('');

    if (conversationMode === 'scripted') {
      const reply = buildPartnerReply(selectedScenario, text, revealedFactIds);
      setDialogue((current) => [
        ...current,
        {
          id: makeId('turn'),
          speaker: 'partner',
          text: reply.text,
          time: formatTime(),
          revealedFact: reply.fact?.id,
        },
      ]);
      if (reply.fact) {
        setRevealedFactIds((current) => [...current, reply.fact!.id]);
      }
      return;
    }

    setAiPending(true);
    try {
      const response = await requestRoleplayTurn(
        buildRoleplayRequest(
          selectedScenario,
          'message',
          [...priorDialogue, learnerTurn],
          text,
          revealedFactIds,
        ),
      );
      if (requestId !== activeRequestId.current) return;
      setDialogue((current) => [
        ...current,
        {
          id: makeId('turn'),
          speaker: 'partner',
          text: response.reply,
          time: formatTime(),
          revealedFact: response.revealedFactIds[0],
        },
      ]);
      if (response.revealedFactIds[0]) {
        setRevealedFactIds((current) => [
          ...current,
          response.revealedFactIds[0],
        ]);
      }
    } catch (error) {
      if (requestId !== activeRequestId.current) return;
      setDialogue((current) =>
        current.filter((turn) => turn.id !== learnerTurn.id),
      );
      setDraftMessage(text);
      setAiError(
        error instanceof Error
          ? error.message
          : 'The AI partner could not reply. Please try again.',
      );
    } finally {
      if (requestId === activeRequestId.current) setAiPending(false);
    }
  };

  const finishPractice = () => {
    if (
      !selectedScenario ||
      !currentLearner ||
      aiPending ||
      !dialogue.some((turn) => turn.speaker === 'learner')
    ) {
      return;
    }

    const result = buildFeedback(dialogue, selectedScenario.facts);
    const attempt: ScenarioAttempt = {
      id: makeId('attempt'),
      scenarioId: selectedScenario.id,
      domainId: selectedScenario.domainId,
      scenarioTitle: selectedScenario.title,
      learnerId: currentLearner.id,
      learnerName: currentLearner.name,
      completedAt: new Date().toISOString(),
      dialogue,
      feedback: result.feedback,
      score: result.score,
    };
    setAttempts((current) => [attempt, ...current]);
    setPracticeStatus('complete');
  };

  const saveScenario = (scenario: Scenario) => {
    setScenarios((current) => {
      const exists = current.some((item) => item.id === scenario.id);
      return exists
        ? current.map((item) => (item.id === scenario.id ? scenario : item))
        : [scenario, ...current];
    });
    setSelectedScenarioId(scenario.id);
    setEditingScenario(undefined);
  };

  const toggleScenario = (scenarioId: string) => {
    setScenarios((current) =>
      current.map((scenario) =>
        scenario.id === scenarioId
          ? { ...scenario, isActive: !scenario.isActive }
          : scenario,
      ),
    );
  };

  const deleteScenario = (scenario: Scenario) => {
    if (!window.confirm(`Remove “${scenario.title}” from this session?`)) return;
    const remaining = scenarios.filter((item) => item.id !== scenario.id);
    setScenarios(remaining);
    if (selectedScenarioId === scenario.id) {
      setSelectedScenarioId(
        remaining.find((item) => item.domainId === selectedDomainId)?.id ?? '',
      );
      setPracticeStatus('ready');
      setDialogue([]);
    }
    setAttempts((current) =>
      current.filter((attempt) => attempt.scenarioId !== scenario.id),
    );
  };

  const addCollection = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = collectionName.trim();
    if (!name) return;
    setCollections((current) => [
      ...current,
      {
        id: makeId('collection'),
        domainId: selectedDomainId,
        name,
        description: 'A session-only practice collection.',
      },
    ]);
    setCollectionName('');
    setWorkspaceNotice(`Collection “${name}” added for this session.`);
  };

  const addLearner = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newLearnerName.trim();
    if (!name) return;
    const learner: Learner = {
      id: makeId('learner'),
      domainId: selectedDomainId,
      name,
      profile: activeDomain.course,
      collectionIds: [],
    };
    setLearners((current) => [...current, learner]);
    setNewLearnerName('');
    setWorkspaceNotice(`${name} added to this session's demo roster.`);
  };

  const updateLearnerCollections = (
    learnerId: string,
    collectionId: string,
    checked: boolean,
  ) => {
    setLearners((current) =>
      current.map((learner) => {
        if (learner.id !== learnerId) return learner;
        const collectionIds = checked
          ? [...new Set([...learner.collectionIds, collectionId])]
          : learner.collectionIds.filter((id) => id !== collectionId);
        return { ...learner, collectionIds };
      }),
    );
  };

  const editCollection = (
    collectionId: string,
    update: Partial<ScenarioCollection>,
  ) => {
    setCollections((current) =>
      current.map((collection) =>
        collection.id === collectionId ? { ...collection, ...update } : collection,
      ),
    );
  };

  const editLearner = (learnerId: string, name: string) => {
    const updatedName = name.trim();
    if (!updatedName) return;
    setLearners((current) =>
      current.map((learner) =>
        learner.id === learnerId ? { ...learner, name: updatedName } : learner,
      ),
    );
    setAttempts((current) =>
      current.map((attempt) =>
        attempt.learnerId === learnerId
          ? { ...attempt, learnerName: updatedName }
          : attempt,
      ),
    );
  };

  const removeLearner = (learner: Learner) => {
    if (!window.confirm(`Remove ${learner.name} and their session-only history?`)) return;
    const remaining = learners.filter((item) => item.id !== learner.id);
    setLearners(remaining);
    setAttempts((current) =>
      current.filter((attempt) => attempt.learnerId !== learner.id),
    );
    if (
      currentLearner?.id === learner.id &&
      !remaining.some((item) => item.domainId === selectedDomainId)
    ) {
      changeDomain(remaining[0]?.domainId ?? initialDomains[0].id);
    }
    setWorkspaceNotice(`${learner.name} removed from this session.`);
  };

  const removeCollection = (collection: ScenarioCollection) => {
    if (scenarios.some((scenario) => scenario.collectionId === collection.id)) {
      setWorkspaceNotice('Move the scenarios out of this collection before removing it.');
      return;
    }
    setCollections((current) => current.filter((item) => item.id !== collection.id));
    setLearners((current) =>
      current.map((learner) => ({
        ...learner,
        collectionIds: learner.collectionIds.filter((id) => id !== collection.id),
      })),
    );
    setWorkspaceNotice(`Collection “${collection.name}” removed from this session.`);
  };

  const addTemplateField = () => {
    const nextField: TemplateField = {
      id: makeId('field'),
      label: 'New scenario field',
      description: '',
      maxLength: 1000,
      required: false,
    };
    setTemplateFields((current) => [...current, nextField]);
    setTemplateNotice('New field added. Changes apply immediately to the scenario editor.');
  };

  const changeConversationMode = (mode: ConversationMode) => {
    activeRequestId.current += 1;
    setConversationMode(mode);
    setPracticeStatus('ready');
    setDialogue([]);
    setRevealedFactIds([]);
    setDraftMessage('');
    setAiPending(false);
    setAiError('');
  };

  const updateTemplateField = (
    fieldId: string,
    update: Partial<TemplateField>,
  ) => {
    setTemplateFields((current) =>
      current.map((field) =>
        field.id === fieldId ? { ...field, ...update } : field,
      ),
    );
    setTemplateNotice('Template changes apply immediately to the scenario editor.');
  };

  const removeTemplateField = (field: TemplateField) => {
    if (field.required && templateFields.filter((item) => item.required).length === 1) {
      setTemplateNotice('Keep at least one required field in the scenario template.');
      return;
    }
    setTemplateFields((current) =>
      current.filter((item) => item.id !== field.id),
    );
    setTemplateNotice(`“${field.label}” removed from the session template.`);
  };

  return (
    <div className="sector-sim-app">
      <header className="ss-topbar">
        <a className="ss-brand" href="#app-2" aria-label="Sector Sim Studio home">
          <span className="ss-brand-mark" aria-hidden="true">S</span>
          <span>
            <strong>Sector Sim Studio</strong>
            <small>Scenario-based communication practice</small>
          </span>
        </a>
        <div className="ss-topbar-tools">
          <span className="ss-session-badge">
            <span aria-hidden="true" /> Session-only demo
          </span>
          <label className="ss-role-switch">
            <span>View as</span>
            <select
              aria-label="Switch demo role"
              value={role}
              onChange={(event) => changeRole(event.target.value as UserRole)}
            >
              {(Object.keys(roleLabels) as UserRole[]).map((roleOption) => (
                <option key={roleOption} value={roleOption}>
                  {roleLabels[roleOption]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <nav className="ss-navigation" aria-label="Sector Sim Studio sections">
        <div className="ss-navigation-inner">
          {navigation.map((item) => (
            <button
              className={view === item.id ? 'is-current' : ''}
              key={item.id}
              type="button"
              aria-current={view === item.id ? 'page' : undefined}
              onClick={() => setView(item.id)}
            >
              {item.label}
            </button>
          ))}
          <label className="ss-domain-select">
            <span>Sample setting</span>
            <select
              aria-label="Choose sample domain"
              value={selectedDomainId}
              onChange={(event) => changeDomain(event.target.value as DomainId)}
            >
              {initialDomains.map((domain) => (
                <option key={domain.id} value={domain.id}>
                  {domain.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </nav>

      <main className="ss-main">
        <div className="ss-page-heading">
          <div>
            <p className="ss-eyebrow">PRACTICE LAB <span> / </span> {role.toUpperCase()} VIEW</p>
            <h1>
              {view === 'practice' && 'Practise the conversation.'}
              {view === 'scenarios' && 'Scenario library'}
              {view === 'reviews' && 'Performance review'}
              {view === 'workspace' && 'People & collections'}
              {view === 'template' && 'Scenario template'}
              {view === 'history' && 'Your practice history'}
            </h1>
            <p className="ss-page-subtitle">
              {view === 'practice' &&
                'Ask openly. Follow up. Check what you understood.'}
              {view === 'scenarios' &&
                'Create and maintain the practice scenarios available to your learners.'}
              {view === 'reviews' &&
                'Explore completed practice attempts, dialogue, and automated feedback.'}
              {view === 'workspace' &&
                'Organise demo learners and scenario collections for this session.'}
              {view === 'template' &&
                'Shape the fields tutors use when creating a scenario.'}
              {view === 'history' &&
                'Your completed conversations and the feedback they generated.'}
            </p>
          </div>
          <div className="ss-role-chip">
            <span className="ss-role-chip-dot" />
            {roleLabels[role]} workspace
          </div>
        </div>

        <section className="ss-domain-context" aria-label="Sample course and role">
          <div className="ss-domain-course">
            <span className="ss-context-caption">SAMPLE COURSE</span>
            <strong>{activeDomain.label}</strong>
            <span>{activeDomain.course}</span>
          </div>
          <div className="ss-domain-persona">
            <span className="ss-context-caption">{roleLabels[role].toUpperCase()} SAMPLE USER</span>
            <strong>{activePersona.name}</strong>
            <span>{activePersona.title}</span>
          </div>
        </section>

        {view === 'practice' && (
          <PracticeView
            scenarios={visibleScenarios}
            collections={collections}
            selectedScenario={selectedScenario}
            selectedScenarioId={selectedScenario?.id ?? ''}
            onSelectScenario={selectPracticeScenario}
            onStart={beginPractice}
            onSend={sendMessage}
            onFinish={finishPractice}
            onRetry={beginPractice}
            status={practiceStatus}
            dialogue={dialogue}
            draftMessage={draftMessage}
            onDraftMessage={setDraftMessage}
            currentLearner={currentLearner}
            mode={conversationMode}
            onModeChange={changeConversationMode}
            aiPending={aiPending}
            aiError={aiError}
          />
        )}

        {view === 'scenarios' && (
          <ScenarioLibrary
            scenarios={visibleScenarios}
            collections={collections}
            onAdd={() => setEditingScenario(null)}
            onEdit={setEditingScenario}
            onToggle={toggleScenario}
            onDelete={deleteScenario}
          />
        )}

        {view === 'reviews' && (
          <ReviewView
            attempts={domainAttempts}
            selectedAttempt={selectedReview}
            onSelect={(attempt) => setReviewAttemptId(attempt.id)}
          />
        )}

        {view === 'workspace' && (
          <WorkspaceView
            learners={learners}
            collections={collections}
            scenarios={scenarios}
            currentLearnerId={currentLearner?.id ?? ''}
            notice={workspaceNotice}
            collectionName={collectionName}
            newLearnerName={newLearnerName}
            onCollectionName={setCollectionName}
            onNewLearnerName={setNewLearnerName}
            onAddCollection={addCollection}
            onAddLearner={addLearner}
            onRemoveCollection={removeCollection}
            onUpdateLearnerCollections={updateLearnerCollections}
            onEditCollection={editCollection}
            onEditLearner={editLearner}
            onRemoveLearner={removeLearner}
          />
        )}

        {view === 'template' && (
          <TemplateView
            fields={templateFields}
            notice={templateNotice}
            onAdd={addTemplateField}
            onUpdate={updateTemplateField}
            onRemove={removeTemplateField}
          />
        )}

        {view === 'history' && (
          <HistoryView
            attempts={visibleAttempts}
            onPracticeAgain={(attempt) => {
              const scenario = scenarios.find((item) => item.id === attempt.scenarioId);
              if (!scenario) return;
              setSelectedScenarioId(scenario.id);
              setView('practice');
              setPracticeStatus('ready');
              setDialogue([]);
              setRevealedFactIds([]);
            }}
          />
        )}
      </main>

      <footer className="ss-footer">
        <span>SECTOR SIM STUDIO <span aria-hidden="true">·</span> INTERACTION PROTOTYPE</span>
        <span>
          {conversationMode === 'ai'
            ? 'AI replies use OpenAI · App data is not persisted'
            : 'Scripted replies stay local · App data is not persisted'}
        </span>
      </footer>

      {editingScenario !== undefined && (
        <ScenarioEditor
          key={editingScenario?.id ?? 'new-scenario'}
          scenario={editingScenario}
          templateFields={templateFields}
          collections={collections.filter(
            (collection) => collection.domainId === selectedDomainId,
          )}
          domainId={selectedDomainId}
          onClose={() => setEditingScenario(undefined)}
          onSave={saveScenario}
        />
      )}
    </div>
  );
}

function PracticeView({
  scenarios,
  collections,
  selectedScenario,
  selectedScenarioId,
  onSelectScenario,
  onStart,
  onSend,
  onFinish,
  onRetry,
  status,
  dialogue,
  draftMessage,
  onDraftMessage,
  currentLearner,
  mode,
  onModeChange,
  aiPending,
  aiError,
}: {
  scenarios: Scenario[];
  collections: ScenarioCollection[];
  selectedScenario: Scenario | undefined;
  selectedScenarioId: string;
  onSelectScenario: (scenarioId: string) => void;
  onStart: () => void;
  onSend: (event: FormEvent<HTMLFormElement>) => void;
  onFinish: () => void;
  onRetry: () => void;
  status: PracticeStatus;
  dialogue: DialogueTurn[];
  draftMessage: string;
  onDraftMessage: (value: string) => void;
  currentLearner: Learner | undefined;
  mode: ConversationMode;
  onModeChange: (mode: ConversationMode) => void;
  aiPending: boolean;
  aiError: string;
}) {
  const learnerTurns = dialogue.filter((turn) => turn.speaker === 'learner');
  const unlocked = dialogue.some((turn) => turn.revealedFact);
  const result = selectedScenario ? buildFeedback(dialogue, selectedScenario.facts) : null;
  const collectionName = collections.find(
    (collection) => collection.id === selectedScenario?.collectionId,
  )?.name;

  const selectScenario = (scenarioId: string) => {
    onSelectScenario(scenarioId);
  };

  return (
    <div className="ss-practice-layout">
      <section className="ss-practice-mode" aria-label="Roleplay response mode">
        <div className="ss-mode-heading">
          <strong>Conversation partner</strong>
          <span>Choose how replies are generated</span>
        </div>
        <div className="ss-mode-options" role="group" aria-label="Conversation partner mode">
          <button
            type="button"
            className={mode === 'ai' ? 'is-selected' : ''}
            aria-pressed={mode === 'ai'}
            disabled={status === 'playing' || aiPending}
            onClick={() => onModeChange('ai')}
          >
            <span className="ss-mode-dot ss-ai-dot" />
            AI partner
          </button>
          <button
            type="button"
            className={mode === 'scripted' ? 'is-selected' : ''}
            aria-pressed={mode === 'scripted'}
            disabled={status === 'playing' || aiPending}
            onClick={() => onModeChange('scripted')}
          >
            <span className="ss-mode-dot ss-scripted-dot" />
            Scripted demo
          </button>
        </div>
        <p className="ss-ai-disclosure">
          {mode === 'ai'
            ? 'AI mode sends this scenario and your messages to OpenAI for replies. Use sample details only; avoid real names, client records, or sensitive information.'
            : 'Scripted demo runs locally with simple question patterns and no external AI request.'}
        </p>
      </section>
      <aside className="ss-practice-rail">
        <div className="ss-rail-heading">
          <div>
            <p className="ss-eyebrow">YOUR SCENARIOS</p>
            <h2>Choose a brief</h2>
          </div>
          <span>{scenarios.length.toString().padStart(2, '0')}</span>
        </div>
        {scenarios.length === 0 ? (
          <div className="ss-empty-state">
            <span className="ss-empty-icon" aria-hidden="true">⌁</span>
            <strong>No active scenarios yet</strong>
            <p>Ask a tutor to assign a collection with an active scenario.</p>
          </div>
        ) : (
          <div className="ss-brief-list">
            {scenarios.map((scenario, index) => {
              const collection = collections.find(
                (item) => item.id === scenario.collectionId,
              );
              return (
                <button
                  type="button"
                  className={`ss-brief-card${scenario.id === selectedScenarioId ? ' is-selected' : ''}`}
                  key={scenario.id}
                  aria-pressed={scenario.id === selectedScenarioId}
                  onClick={() => selectScenario(scenario.id)}
                >
                  <span className="ss-brief-index">0{index + 1}</span>
                  <span className="ss-brief-copy">
                    <strong>{scenario.title}</strong>
                    <small>{collection?.name ?? 'Unassigned collection'}</small>
                  </span>
                  <span className="ss-brief-arrow" aria-hidden="true">↗</span>
                </button>
              );
            })}
          </div>
        )}
      </aside>

      <section className="ss-conversation-panel" aria-label="Scenario practice">
        {!selectedScenario ? (
          <div className="ss-empty-conversation">
            <span className="ss-empty-icon" aria-hidden="true">◌</span>
            <h2>Your practice room is ready.</h2>
            <p>Choose an assigned scenario to begin a conversation.</p>
          </div>
        ) : (
          <>
            <div className="ss-conversation-heading">
              <div>
                <div className="ss-conversation-meta">
                  <span className="ss-live-dot" />
                  {collectionName ?? 'Unassigned collection'}
                  <span>·</span>
                  Guided roleplay
                </div>
                <h2>{selectedScenario.title}</h2>
                <p>{selectedScenario.description}</p>
              </div>
              <span className="ss-conversation-mark" aria-hidden="true">↗</span>
            </div>

            {status === 'ready' && (
              <>
                <div className="ss-brief-summary">
                  <div className="ss-summary-topline">
                    <span>YOUR ROLE</span>
                    <span>THE OTHER PERSON</span>
                  </div>
                  <div className="ss-summary-roles">
                    <strong>{selectedScenario.fields['learner-role'] || 'Learner'}</strong>
                    <span aria-hidden="true">↔</span>
                    <strong>{selectedScenario.fields['partner-role'] || 'Conversation partner'}</strong>
                  </div>
                  <div className="ss-open-info">
                    <span className="ss-open-info-icon" aria-hidden="true">i</span>
                    <p>{selectedScenario.fields['open-information']}</p>
                  </div>
                </div>
                <div className="ss-start-row">
                  <div>
                    <strong>Ready when you are.</strong>
                    <span>
                      {mode === 'ai'
                        ? 'Start with one question. The partner will respond to your lead.'
                        : 'Try a question that helps you understand the other person’s needs.'}
                    </span>
                  </div>
                  <button
                    className="ss-primary-button"
                    type="button"
                    onClick={onStart}
                    disabled={aiPending}
                  >
                    {aiPending
                      ? 'Starting…'
                      : mode === 'ai'
                        ? 'Start AI conversation'
                        : 'Start conversation'}
                    {!aiPending && <span aria-hidden="true">→</span>}
                  </button>
                </div>
                {aiError && (
                  <p className="ss-ai-error" role="alert">{aiError}</p>
                )}
              </>
            )}

            {status !== 'ready' && (
              <>
                <div className="ss-dialogue" aria-live="polite">
                  {dialogue.map((turn) => {
                    const technique =
                      turn.speaker === 'learner' ? identifyTechnique(turn.text) : null;
                    return (
                      <article
                        className={`ss-message ${turn.speaker === 'learner' ? 'from-learner' : 'from-partner'}`}
                        key={turn.id}
                      >
                        <div className="ss-message-avatar" aria-hidden="true">
                          {turn.speaker === 'learner' ? 'Y' : 'P'}
                        </div>
                        <div className="ss-message-main">
                          <div className="ss-message-meta">
                            <strong>
                              {turn.speaker === 'learner'
                                ? currentLearner?.name.split(' · ')[0] ?? 'You'
                                : selectedScenario.fields['partner-role'] || 'Conversation partner'}
                            </strong>
                            <time>{turn.time}</time>
                          </div>
                          <p>{turn.text}</p>
                          {turn.revealedFact && (
                            <span className="ss-unlocked-label">
                              <span aria-hidden="true">✳</span> New information uncovered
                            </span>
                          )}
                          {technique && (
                            <span className="ss-technique-label">
                              {techniqueLabels[technique]}
                            </span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                  {aiPending && (
                    <div className="ss-partner-thinking" role="status">
                      <span className="ss-thinking-dots" aria-hidden="true"><i /><i /><i /></span>
                      Your conversation partner is thinking…
                    </div>
                  )}
                </div>
                {status === 'playing' && (
                  <div className="ss-chat-controls">
                    {aiError && (
                      <p className="ss-ai-error" role="alert">{aiError}</p>
                    )}
                    <div className="ss-chat-hint">
                      <span aria-hidden="true">↳</span>
                      {unlocked
                        ? 'Good discovery. Keep listening, or finish to review your feedback.'
                        : 'Try “Could you tell me more about…?” or “What would success look like?”'}
                    </div>
                    <form className="ss-composer" onSubmit={onSend}>
                      <label className="ss-sr-only" htmlFor="ss-message">
                        Your message
                      </label>
                      <textarea
                        id="ss-message"
                        value={draftMessage}
                        onChange={(event) => onDraftMessage(event.target.value)}
                        onKeyDown={(event) => {
                          if (!aiPending && event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            event.currentTarget.form?.requestSubmit();
                          }
                        }}
                        placeholder="Write what you would say…"
                        rows={2}
                        maxLength={1000}
                        disabled={aiPending}
                      />
                      <button
                        className="ss-send-button"
                        type="submit"
                        disabled={!draftMessage.trim() || aiPending}
                        aria-label="Send message"
                      >
                        <span aria-hidden="true">↑</span>
                      </button>
                    </form>
                    <div className="ss-composer-bottom">
                      <span>Enter to send <span>·</span> Shift + Enter for a new line</span>
                      {learnerTurns.length > 0 && (
                        <button
                          className="ss-end-button"
                          type="button"
                          onClick={onFinish}
                          disabled={aiPending}
                        >
                          End conversation <span aria-hidden="true">↗</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
                {status === 'complete' && result && (
                  <div className="ss-feedback-card">
                    <div className="ss-feedback-heading">
                      <div>
                        <span className="ss-feedback-kicker">CONVERSATION COMPLETE</span>
                        <h3>A moment to reflect</h3>
                      </div>
                      <div className="ss-score">
                        <strong>{result.score}<span>/3</span></strong>
                        <small>skills practised</small>
                      </div>
                    </div>
                    <ul>
                      {result.feedback.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                    <button className="ss-secondary-button" type="button" onClick={onRetry}>
                      Practise this scenario again <span aria-hidden="true">→</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function ScenarioLibrary({
  scenarios,
  collections,
  onAdd,
  onEdit,
  onToggle,
  onDelete,
}: {
  scenarios: Scenario[];
  collections: ScenarioCollection[];
  onAdd: () => void;
  onEdit: (scenario: Scenario) => void;
  onToggle: (scenarioId: string) => void;
  onDelete: (scenario: Scenario) => void;
}) {
  return (
    <section className="ss-content-panel">
      <div className="ss-panel-heading">
        <div>
          <p className="ss-eyebrow">FACILITATOR TOOLS</p>
          <h2>Designed for real practice</h2>
          <p>Draft a scenario, choose its collection, and decide when it is ready to practise.</p>
        </div>
        <button className="ss-primary-button" type="button" onClick={onAdd}>
          <span aria-hidden="true">＋</span> Add scenario
        </button>
      </div>
      <div className="ss-scenario-grid">
        {scenarios.map((scenario) => {
          const collection = collections.find(
            (item) => item.id === scenario.collectionId,
          );
          return (
            <article className="ss-scenario-card" key={scenario.id}>
              <div className="ss-scenario-card-top">
                <span className={`ss-status-pill${scenario.isActive ? ' is-active' : ''}`}>
                  <span /> {scenario.isActive ? 'Active' : 'Inactive'}
                </span>
                <button
                  className="ss-more-button"
                  type="button"
                  aria-label={`Remove ${scenario.title}`}
                  onClick={() => onDelete(scenario)}
                >
                  ×
                </button>
              </div>
              <p className="ss-card-collection">{collection?.name ?? 'No collection'}</p>
              <h3>{scenario.title}</h3>
              <p className="ss-card-description">{scenario.description}</p>
              <div className="ss-card-roles">
                <span>{scenario.fields['learner-role'] || 'Learner'}</span>
                <span aria-hidden="true">↔</span>
                <span>{scenario.fields['partner-role'] || 'Partner'}</span>
              </div>
              <div className="ss-scenario-actions">
                <button type="button" onClick={() => onEdit(scenario)}>Edit details</button>
                <button type="button" onClick={() => onToggle(scenario.id)}>
                  {scenario.isActive ? 'Set inactive' : 'Set active'}
                </button>
              </div>
            </article>
          );
        })}
        {scenarios.length === 0 && (
          <div className="ss-empty-state ss-empty-wide">
            <span className="ss-empty-icon" aria-hidden="true">⌁</span>
            <strong>No scenarios have been created.</strong>
            <p>Add the first scenario to give learners somewhere to begin.</p>
          </div>
        )}
      </div>
    </section>
  );
}

function ReviewView({
  attempts,
  selectedAttempt,
  onSelect,
}: {
  attempts: ScenarioAttempt[];
  selectedAttempt: ScenarioAttempt | undefined;
  onSelect: (attempt: ScenarioAttempt) => void;
}) {
  return (
    <div className="ss-review-layout">
      <section className="ss-content-panel ss-review-list-panel">
        <div className="ss-panel-heading compact">
          <div>
            <p className="ss-eyebrow">COMPLETED PRACTICE</p>
            <h2>Recent attempts <span className="ss-count-badge">{attempts.length}</span></h2>
          </div>
        </div>
        <div className="ss-review-list">
          {attempts.map((attempt) => (
            <button
              className={`ss-review-row${attempt.id === selectedAttempt?.id ? ' is-selected' : ''}`}
              key={attempt.id}
              type="button"
              onClick={() => onSelect(attempt)}
            >
              <span className="ss-review-avatar">
                {attempt.learnerName.slice(0, 1)}
              </span>
              <span className="ss-review-row-copy">
                <strong>{attempt.learnerName}</strong>
                <span>{attempt.scenarioTitle}</span>
                <small>{formatDate(attempt.completedAt)}</small>
              </span>
              <span className="ss-review-score">{attempt.score}/3</span>
            </button>
          ))}
          {attempts.length === 0 && (
            <div className="ss-empty-state">
              <span className="ss-empty-icon" aria-hidden="true">◷</span>
              <strong>No completed attempts yet</strong>
              <p>Finished learner sessions will appear here for review.</p>
            </div>
          )}
        </div>
      </section>
      {selectedAttempt ? (
        <section className="ss-content-panel ss-review-detail">
          <div className="ss-review-detail-heading">
            <div>
              <p className="ss-eyebrow">SESSION TRANSCRIPT</p>
              <h2>{selectedAttempt.scenarioTitle}</h2>
              <p>{selectedAttempt.learnerName} <span>·</span> {formatDate(selectedAttempt.completedAt)}</p>
            </div>
            <span className="ss-review-detail-score">{selectedAttempt.score}<small>/3</small></span>
          </div>
          <div className="ss-transcript">
            {selectedAttempt.dialogue.map((turn) => (
              <article
                className={`ss-transcript-turn ${turn.speaker === 'learner' ? 'from-learner' : 'from-partner'}`}
                key={turn.id}
              >
                <div className="ss-transcript-turn-top">
                  <strong>{turn.speaker === 'learner' ? 'Learner' : 'Scenario partner'}</strong>
                  <time>{turn.time}</time>
                </div>
                <p>{turn.text}</p>
                {turn.revealedFact && <span className="ss-unlocked-label">✳ Information uncovered</span>}
              </article>
            ))}
          </div>
          <div className="ss-review-feedback">
            <p className="ss-eyebrow">AUTOMATED FEEDBACK</p>
            <ul>{selectedAttempt.feedback.map((item) => <li key={item}>{item}</li>)}</ul>
            <small>Prototype feedback is based on simple local interaction cues.</small>
          </div>
        </section>
      ) : (
        <div className="ss-content-panel ss-review-placeholder">
          <span className="ss-empty-icon" aria-hidden="true">◷</span>
          <h2>Nothing to review yet</h2>
          <p>When a learner completes a practice conversation, its transcript and feedback appear here.</p>
        </div>
      )}
    </div>
  );
}

function WorkspaceView({
  learners,
  collections,
  scenarios,
  currentLearnerId,
  notice,
  collectionName,
  newLearnerName,
  onCollectionName,
  onNewLearnerName,
  onAddCollection,
  onAddLearner,
  onRemoveCollection,
  onUpdateLearnerCollections,
  onEditCollection,
  onEditLearner,
  onRemoveLearner,
}: {
  learners: Learner[];
  collections: ScenarioCollection[];
  scenarios: Scenario[];
  currentLearnerId: string;
  notice: string;
  collectionName: string;
  newLearnerName: string;
  onCollectionName: (value: string) => void;
  onNewLearnerName: (value: string) => void;
  onAddCollection: (event: FormEvent<HTMLFormElement>) => void;
  onAddLearner: (event: FormEvent<HTMLFormElement>) => void;
  onRemoveCollection: (collection: ScenarioCollection) => void;
  onUpdateLearnerCollections: (
    learnerId: string,
    collectionId: string,
    checked: boolean,
  ) => void;
  onEditCollection: (
    collectionId: string,
    update: Partial<ScenarioCollection>,
  ) => void;
  onEditLearner: (learnerId: string, name: string) => void;
  onRemoveLearner: (learner: Learner) => void;
}) {
  return (
    <div className="ss-workspace-layout">
      <section className="ss-content-panel">
        <div className="ss-panel-heading compact">
          <div>
            <p className="ss-eyebrow">COLLECTIONS</p>
            <h2>Organise practice</h2>
            <p>Collections group scenarios and control which learners can practise them.</p>
          </div>
        </div>
        <form className="ss-inline-add" onSubmit={onAddCollection}>
          <label className="ss-sr-only" htmlFor="ss-collection-name">New collection name</label>
          <input
            id="ss-collection-name"
            value={collectionName}
            onChange={(event) => onCollectionName(event.target.value)}
            placeholder="Name a collection…"
            maxLength={80}
            required
          />
          <button type="submit" className="ss-secondary-button">Add collection <span>＋</span></button>
        </form>
        <div className="ss-collection-list">
          {collections.map((collection) => {
            const scenarioCount = scenarios.filter(
              (scenario) => scenario.collectionId === collection.id,
            ).length;
            return (
              <article className="ss-collection-row" key={collection.id}>
                <span className="ss-collection-icon" aria-hidden="true">▤</span>
                <div className="ss-collection-edit">
                  <label>
                    <span className="ss-sr-only">Collection name</span>
                    <input
                      value={collection.name}
                      maxLength={80}
                      aria-label={`Edit collection name: ${collection.name}`}
                      onChange={(event) =>
                        onEditCollection(collection.id, { name: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    <span className="ss-sr-only">Collection description</span>
                    <input
                      value={collection.description}
                      maxLength={300}
                      aria-label={`Edit collection description: ${collection.name}`}
                      onChange={(event) =>
                        onEditCollection(collection.id, { description: event.target.value })
                      }
                    />
                  </label>
                </div>
                <span className="ss-collection-count">
                  {scenarioCount} {scenarioCount === 1 ? 'scenario' : 'scenarios'}
                </span>
                <button
                  type="button"
                  className="ss-icon-button"
                  aria-label={`Remove ${collection.name}`}
                  onClick={() => onRemoveCollection(collection)}
                >
                  ×
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="ss-content-panel">
        <div className="ss-panel-heading compact">
          <div>
            <p className="ss-eyebrow">DEMO ROSTER</p>
            <h2>Learner access</h2>
            <p>Assign a collection to make its active scenarios available in learner view.</p>
          </div>
        </div>
        <form className="ss-inline-add" onSubmit={onAddLearner}>
          <label className="ss-sr-only" htmlFor="ss-learner-name">New learner name</label>
          <input
            id="ss-learner-name"
            value={newLearnerName}
            onChange={(event) => onNewLearnerName(event.target.value)}
            placeholder="Add a demo learner…"
            maxLength={80}
            required
          />
          <button type="submit" className="ss-secondary-button">Add learner <span>＋</span></button>
        </form>
        <div className="ss-learner-list">
          {learners.map((learner) => (
            <article className="ss-learner-card" key={learner.id}>
              <div className="ss-learner-card-heading">
                <span className="ss-review-avatar">{learner.name.slice(0, 1)}</span>
                <div>
                  <label className="ss-sr-only" htmlFor={`ss-learner-${learner.id}`}>
                    Edit learner name
                  </label>
                  <input
                    id={`ss-learner-${learner.id}`}
                    className="ss-learner-name-input"
                    value={learner.name}
                    maxLength={80}
                    onChange={(event) => onEditLearner(learner.id, event.target.value)}
                  />
                  <small>
                    {learner.id === currentLearnerId ? 'Current demo learner · ' : ''}
                    {learner.profile}
                  </small>
                </div>
                <span className="ss-learner-status"><span /> Active</span>
                <button
                  type="button"
                  className="ss-icon-button"
                  aria-label={`Remove ${learner.name}`}
                  onClick={() => onRemoveLearner(learner)}
                >
                  ×
                </button>
              </div>
              <fieldset className="ss-assignment-fieldset">
                <legend>Assigned collections</legend>
                {collections.map((collection) => (
                  <label key={collection.id}>
                    <input
                      type="checkbox"
                      checked={learner.collectionIds.includes(collection.id)}
                      onChange={(event) =>
                        onUpdateLearnerCollections(
                          learner.id,
                          collection.id,
                          event.target.checked,
                        )
                      }
                    />
                    <span>{collection.name}</span>
                  </label>
                ))}
                {collections.length === 0 && (
                  <p className="ss-assignment-empty">Create a collection to assign practice.</p>
                )}
              </fieldset>
            </article>
          ))}
        </div>
        {notice && <p className="ss-inline-notice" role="status">{notice}</p>}
      </section>
    </div>
  );
}

function TemplateView({
  fields,
  notice,
  onAdd,
  onUpdate,
  onRemove,
}: {
  fields: TemplateField[];
  notice: string;
  onAdd: () => void;
  onUpdate: (fieldId: string, update: Partial<TemplateField>) => void;
  onRemove: (field: TemplateField) => void;
}) {
  return (
    <section className="ss-content-panel ss-template-panel">
      <div className="ss-panel-heading">
        <div>
          <p className="ss-eyebrow">ADMINISTRATOR CONTROLS</p>
          <h2>One template, kept focused.</h2>
          <p>Four core fields to start. Add optional fields only when a course needs them.</p>
        </div>
        <button className="ss-primary-button" type="button" onClick={onAdd}>
          <span aria-hidden="true">＋</span> Add field
        </button>
      </div>
      <div className="ss-template-list">
        {fields.map((field, index) => (
          <article className="ss-template-field" key={field.id}>
            <span className="ss-template-index">{String(index + 1).padStart(2, '0')}</span>
            <div className="ss-template-field-inputs">
              <label>
                <span>Field name</span>
                <input
                  value={field.label}
                  maxLength={100}
                  onChange={(event) => onUpdate(field.id, { label: event.target.value })}
                />
              </label>
              <label>
                <span>Helper text</span>
                <input
                  value={field.description}
                  maxLength={300}
                  onChange={(event) => onUpdate(field.id, { description: event.target.value })}
                  placeholder="Explain what belongs in this field"
                />
              </label>
            </div>
            <label className="ss-max-length">
              <span>Max characters</span>
              <input
                type="number"
                min={1}
                max={4000}
                value={field.maxLength}
                onChange={(event) =>
                  onUpdate(field.id, {
                    maxLength: Math.min(4000, Math.max(1, Number(event.target.value) || 1)),
                  })
                }
              />
            </label>
            <label className="ss-required-toggle">
              <input
                type="checkbox"
                checked={field.required}
                onChange={(event) => {
                  if (
                    !event.target.checked &&
                    fields.filter((item) => item.required).length === 1
                  ) {
                    return;
                  }
                  onUpdate(field.id, { required: event.target.checked });
                }}
              />
              <span>Required</span>
            </label>
            <button
              className="ss-icon-button"
              type="button"
              aria-label={`Remove ${field.label}`}
              onClick={() => onRemove(field)}
            >
              ×
            </button>
          </article>
        ))}
      </div>
      {notice && <p className="ss-inline-notice" role="status">{notice}</p>}
      <div className="ss-template-footnote">
        <span aria-hidden="true">ⓘ</span>
        Template edits change this session's scenario form and reset when you leave or refresh.
      </div>
    </section>
  );
}

function HistoryView({
  attempts,
  onPracticeAgain,
}: {
  attempts: ScenarioAttempt[];
  onPracticeAgain: (attempt: ScenarioAttempt) => void;
}) {
  return (
    <section className="ss-content-panel">
      <div className="ss-panel-heading compact">
        <div>
          <p className="ss-eyebrow">YOUR PRACTICE</p>
          <h2>Small steps add up</h2>
          <p>Your practice history is available only for as long as this page stays open.</p>
        </div>
      </div>
      <div className="ss-history-list">
        {attempts.map((attempt) => (
          <article className="ss-history-row" key={attempt.id}>
            <div className="ss-history-date">
              <strong>{new Date(attempt.completedAt).toLocaleDateString(undefined, { day: '2-digit' })}</strong>
              <span>{new Date(attempt.completedAt).toLocaleDateString(undefined, { month: 'short' })}</span>
            </div>
            <div className="ss-history-copy">
              <strong>{attempt.scenarioTitle}</strong>
              <span>{attempt.dialogue.filter((turn) => turn.speaker === 'learner').length} messages · {attempt.score}/3 communication skills practised</span>
            </div>
            <button
              className="ss-secondary-button"
              type="button"
              onClick={() => onPracticeAgain(attempt)}
            >
              Try again <span aria-hidden="true">→</span>
            </button>
          </article>
        ))}
        {attempts.length === 0 && (
          <div className="ss-empty-state ss-empty-wide">
            <span className="ss-empty-icon" aria-hidden="true">◷</span>
            <strong>Your first conversation is one click away.</strong>
            <p>Complete a practice scenario and it will appear here.</p>
          </div>
        )}
      </div>
    </section>
  );
}

function ScenarioEditor({
  scenario,
  templateFields,
  collections,
  domainId,
  onClose,
  onSave,
}: {
  scenario: Scenario | null;
  templateFields: TemplateField[];
  collections: ScenarioCollection[];
  domainId: DomainId;
  onClose: () => void;
  onSave: (scenario: Scenario) => void;
}) {
  const [title, setTitle] = useState(scenario?.title ?? '');
  const [description, setDescription] = useState(scenario?.description ?? '');
  const [collectionId, setCollectionId] = useState(
    scenario?.collectionId ?? collections[0]?.id ?? '',
  );
  const [isActive, setIsActive] = useState(scenario?.isActive ?? true);
  const [values, setValues] = useState<Record<string, string>>(
    scenario?.fields ?? {},
  );
  const [error, setError] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const missingFields = templateFields
      .filter((field) => field.required && !values[field.id]?.trim())
      .map((field) => field.label);

    if (!title.trim()) {
      setError('Add a title for this scenario.');
      return;
    }
    if (missingFields.length > 0) {
      setError(`Complete the required fields: ${missingFields.join(', ')}.`);
      return;
    }
    if (!collectionId) {
      setError('Create or choose a collection before saving this scenario.');
      return;
    }

    const withheldText =
      values['withheld-information'] ??
      values[
        templateFields.find((field) =>
          field.label.toLowerCase().includes('withheld'),
        )?.id ?? ''
      ] ??
      '';
    const domainPreset = initialScenarios.find(
      (item) => item.domainId === domainId,
    );
    if (!domainPreset) {
      throw new Error(`Missing sample scenario for ${domainId}.`);
    }
    onSave({
      id: scenario?.id ?? makeId('scenario'),
      domainId,
      title: title.trim(),
      description: description.trim(),
      fields: values,
      collectionId,
      isActive,
      facts: createFactsFromText(withheldText),
      sampleQuestions: scenario?.sampleQuestions ?? domainPreset.sampleQuestions,
      partnerReplies:
        scenario?.partnerReplies ?? defaultPartnerReplies[domainId],
    });
  };

  return (
    <div className="ss-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        aria-labelledby="ss-editor-title"
        aria-modal="true"
        className="ss-scenario-editor"
        role="dialog"
      >
        <div className="ss-editor-heading">
          <div>
            <p className="ss-eyebrow">{scenario ? 'SCENARIO DETAILS' : 'NEW SCENARIO'}</p>
            <h2 id="ss-editor-title">{scenario ? 'Edit scenario' : 'Create a scenario'}</h2>
          </div>
          <button className="ss-icon-button" type="button" onClick={onClose} aria-label="Close scenario editor">×</button>
        </div>
        <form className="ss-editor-form" onSubmit={submit}>
          <div className="ss-editor-basics">
            <label className="ss-form-field">
              <span>Scenario title <i>Required</i></span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Give this scenario a clear title"
                maxLength={100}
                required
              />
            </label>
            <label className="ss-form-field">
              <span>Short description</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What communication challenge will the learner practise?"
                maxLength={1000}
                rows={2}
              />
            </label>
            <div className="ss-editor-select-row">
              <label className="ss-form-field">
                <span>Collection <i>Required</i></span>
                <select
                  value={collectionId}
                  onChange={(event) => setCollectionId(event.target.value)}
                  required
                >
                  <option value="">Choose a collection</option>
                  {collections.map((collection) => (
                    <option key={collection.id} value={collection.id}>{collection.name}</option>
                  ))}
                </select>
              </label>
              <label className="ss-editor-active">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(event) => setIsActive(event.target.checked)}
                />
                <span>Active and available for practice</span>
              </label>
            </div>
          </div>

          <div className="ss-editor-fields-heading">
            <p className="ss-eyebrow">SCENARIO TEMPLATE</p>
            <span>{templateFields.length} fields</span>
          </div>
          <div className="ss-editor-fields">
            {templateFields.map((field) => (
              <label className="ss-form-field" key={field.id}>
                <span>{field.label} {field.required && <i>Required</i>}</span>
                {field.description && <small>{field.description}</small>}
                <textarea
                  value={values[field.id] ?? ''}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      [field.id]: event.target.value,
                    }))
                  }
                  maxLength={field.maxLength}
                  rows={field.id === 'withheld-information' ? 4 : 2}
                  required={field.required}
                  placeholder={
                    field.id === 'withheld-information'
                      ? 'Enter one hidden detail per line.'
                      : `Add ${field.label.toLowerCase()}…`
                  }
                />
                <small className="ss-character-count">
                  {(values[field.id] ?? '').length}/{field.maxLength}
                </small>
              </label>
            ))}
          </div>
          {error && <p className="ss-form-error" role="alert">{error}</p>}
          <div className="ss-editor-actions">
            <button className="ss-text-button" type="button" onClick={onClose}>Cancel</button>
            <button className="ss-primary-button" type="submit">
              {scenario ? 'Save changes' : 'Add scenario'} <span aria-hidden="true">→</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default SectorSimStudioApp;
