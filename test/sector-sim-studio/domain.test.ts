import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildFeedback,
  buildPartnerReply,
  createDemoAttempt,
  createFactsFromText,
  defaultTemplateFields,
  identifyTechnique,
  initialDomains,
  initialLearners,
  initialScenarios,
} from '../../src/sector-sim-studio/domain'
import type { DialogueTurn } from '../../src/sector-sim-studio/domain'

const scenario = initialScenarios[0]

describe('Sector Sim Studio local roleplay', () => {
  it('unlocks a withheld detail only after a purposeful elicitation question', () => {
    const vagueReply = buildPartnerReply(scenario, 'Okay, I see.', [])
    assert.equal(vagueReply.fact, undefined)
    assert.equal(vagueReply.text.includes(scenario.facts[0].text), false)

    const purposefulReply = buildPartnerReply(
      scenario,
      'Who is involved in approving these requests?',
      [],
    )
    assert.equal(purposefulReply.fact?.id, 'sports-users')
    assert.match(purposefulReply.text, /families register more than one child/)
  })

  it('answers direct yes/no questions with the matching stakeholder fact', () => {
    const reply = buildPartnerReply(
      scenario,
      'Are any events or sporting groups categorised by age?',
      [],
    )

    assert.equal(reply.fact?.id, 'sports-age-groups')
    assert.match(reply.text, /junior and adult age groups/)
    assert.equal(
      identifyTechnique('Are any events or sporting groups categorised by age?'),
      'closed',
    )
    assert.equal(
      buildFeedback(
        [
          {
            id: 'closed-question',
            speaker: 'learner',
            text: 'Are any events or sporting groups categorised by age?',
            time: '10:00 AM',
          },
        ],
        scenario.facts,
      ).score,
      0,
    )
  })

  it('reveals only one matching fact per turn and advances on a later probe', () => {
    const first = buildPartnerReply(
      scenario,
      'What is happening when a request is submitted?',
      [],
    )
    assert.equal(first.fact?.id, 'sports-users')

    const second = buildPartnerReply(
      scenario,
      'Why do duplicate requests happen?',
      [first.fact!.id],
    )
    assert.equal(second.fact?.id, 'sports-event-signups')
    const unrevealedScopeFact = scenario.facts.find(
      (fact) => fact.id === 'sports-scope',
    )
    assert.ok(unrevealedScopeFact)
    assert.equal(second.text.includes(unrevealedScopeFact.text), false)
  })

  it('identifies scope checks and builds separate facts from authored lines', () => {
    assert.equal(
      identifyTechnique('What is in scope for the first release?'),
      'scope',
    )
    assert.equal(
      identifyTechnique('How much risk feels comfortable for you?'),
      'probe',
    )
    assert.equal(
      identifyTechnique('What should I record for the vet to review?'),
      'scope',
    )
    assert.deepEqual(
      createFactsFromText('First detail\nSecond detail').map((fact) => [
        fact.text,
        fact.technique,
      ]),
      [
        ['First detail', 'open'],
        ['Second detail', 'probe'],
      ],
    )
  })

  it('scores distinct communication techniques in completed dialogue', () => {
    const dialogue: DialogueTurn[] = [
      {
        id: 'one',
        speaker: 'learner',
        text: 'Could you describe the current process?',
        time: '10:00 AM',
      },
      {
        id: 'two',
        speaker: 'learner',
        text: 'Why does that happen?',
        time: '10:01 AM',
      },
      {
        id: 'three',
        speaker: 'learner',
        text: 'What is in scope for the first release?',
        time: '10:02 AM',
      },
    ]

    const result = buildFeedback(dialogue, scenario.facts)
    assert.equal(result.score, 3)
    assert.equal(result.feedback.length, 4)
  })

  it('provides three distinct sample domains with matching role and learner contexts', () => {
    assert.deepEqual(
      initialDomains.map((domain) => domain.id),
      ['software-engineering', 'vet-nursing', 'financial-english'],
    )
    for (const domain of initialDomains) {
      const scenarioForDomain = initialScenarios.find(
        (item) => item.domainId === domain.id,
      )
      const learnerForDomain = initialLearners.find(
        (item) => item.domainId === domain.id,
      )
      assert.equal(scenarioForDomain?.collectionId, domain.collectionId)
      assert.equal(learnerForDomain?.collectionIds.includes(domain.collectionId), true)
      assert.ok(domain.personas.admin.title.length > 0)
      assert.ok(domain.personas.tutor.title.length > 0)
      assert.ok(domain.personas.learner.title.length > 0)
    }
    const sportsScenario = initialScenarios.find(
      (item) => item.domainId === 'software-engineering',
    )
    assert.equal(sportsScenario?.fields['partner-role'], 'Pat Robins')
    assert.match(sportsScenario?.description ?? '', /Interview Pat Robins, a centre manager/)
  })

  it('seeds a role-matched conversation and review in each teaching context', () => {
    for (const scenarioForDomain of initialScenarios) {
      const learner = initialLearners.find(
        (item) => item.domainId === scenarioForDomain.domainId,
      )
      assert.ok(learner)

      const attempt = createDemoAttempt(scenarioForDomain, learner)
      const transcript = attempt.dialogue.map((turn) => turn.text).join('\n')
      assert.equal(attempt.learnerId, learner.id)
      assert.equal(attempt.domainId, scenarioForDomain.domainId)
      assert.ok(transcript.includes(scenarioForDomain.sampleQuestions[0]))
      assert.equal(
        attempt.dialogue.filter((turn) => turn.revealedFact).length,
        3,
      )
    }
  })

  it('keeps the default scenario template to the four essential fields', () => {
    assert.deepEqual(
      defaultTemplateFields.map((field) => [field.label, field.required]),
      [
        ['Learner role', true],
        ['Partner role', true],
        ['Open information', true],
        ['Withheld information', true],
      ],
    )
  })
})
