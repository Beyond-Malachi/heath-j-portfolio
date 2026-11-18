import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { loadProgress, recordAttempt, saveProgress } from '../../src/number-puzzle/domain/progress'
import { generatePuzzle } from '../../src/number-puzzle/domain/generators'
import type { Progress } from '../../src/number-puzzle/domain/progress'

const puzzle = generatePuzzle(1, () => 0)
const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')

describe('puzzle progress boundaries', () => {
  let storedValue: string | null

  beforeEach(() => {
    storedValue = null
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => storedValue,
        setItem: (_key: string, value: string) => {
          storedValue = value
        },
      },
    })
  })

  afterEach(() => {
    if (originalLocalStorage) {
      Object.defineProperty(globalThis, 'localStorage', originalLocalStorage)
    } else {
      Reflect.deleteProperty(globalThis, 'localStorage')
    }
  })

  for (const historyLength of [19, 20, 21]) {
    it(`caps history at 20 entries when the existing history has ${historyLength} records`, () => {
      const progress: Progress = {
        attempts: historyLength,
        correct: 0,
        streak: 0,
        history: Array.from({ length: historyLength }, (_, timestamp) => ({
          correct: false,
          tier: 1,
          timestamp,
        })),
      }

      const updated = recordAttempt(progress, puzzle, true)

      assert.equal(updated.attempts, historyLength + 1)
      assert.equal(updated.history.length, 20)
      assert.equal(updated.history[0].correct, true)
      assert.equal(updated.history[19].timestamp, 18)
    })
  }

  it('increments correct answers and resets the streak after an incorrect answer', () => {
    const progress: Progress = {
      attempts: 2,
      correct: 1,
      streak: 1,
      history: [],
    }

    const correctAttempt = recordAttempt(progress, puzzle, true)
    assert.equal(correctAttempt.attempts, 3)
    assert.equal(correctAttempt.correct, 2)
    assert.equal(correctAttempt.streak, 2)

    const incorrectAttempt = recordAttempt(progress, puzzle, false)
    assert.equal(incorrectAttempt.attempts, 3)
    assert.equal(incorrectAttempt.correct, 1)
    assert.equal(incorrectAttempt.streak, 0)
  })

  it('loads empty progress when storage is empty and round-trips saved progress', () => {
    assert.deepEqual(loadProgress(), {
      attempts: 0,
      correct: 0,
      streak: 0,
      history: [],
    })

    const progress: Progress = {
      attempts: 1,
      correct: 1,
      streak: 1,
      history: [{ correct: true, tier: 1, timestamp: 123 }],
    }
    saveProgress(progress)

    assert.deepEqual(loadProgress(), progress)
  })
})
