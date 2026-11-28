import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildFeedback,
  buildPartnerReply,
  createFactsFromText,
  identifyTechnique,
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
    assert.equal(purposefulReply.fact?.id, 'inventory-roles')
    assert.match(purposefulReply.text, /only the branch supervisor can approve/)
  })

  it('reveals only one matching fact per turn and advances on a later probe', () => {
    const first = buildPartnerReply(
      scenario,
      'What is happening when a request is submitted?',
      [],
    )
    assert.equal(first.fact?.id, 'inventory-roles')

    const second = buildPartnerReply(
      scenario,
      'Why do duplicate requests happen?',
      [first.fact!.id],
    )
    assert.equal(second.fact?.id, 'inventory-duplicates')
    assert.equal(second.text.includes(scenario.facts[2].text), false)
  })

  it('identifies scope checks and builds separate facts from authored lines', () => {
    assert.equal(
      identifyTechnique('What is in scope for the first release?'),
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
})
