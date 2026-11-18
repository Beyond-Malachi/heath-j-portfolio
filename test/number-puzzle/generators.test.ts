import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  generatePuzzle,
  scoreDifficulty,
  tierForScore,
} from '../../src/number-puzzle/domain/generators'
import type { DifficultyTier } from '../../src/number-puzzle/domain/types'

describe('difficulty score boundaries', () => {
  const scoreBoundaries = [
    [4, 1],
    [5, 2],
    [8, 2],
    [9, 3],
    [12, 3],
    [13, 4],
    [18, 4],
    [19, 5],
  ] as const

  for (const [score, expectedTier] of scoreBoundaries) {
    it(`maps score ${score} to tier ${expectedTier}`, () => {
      assert.equal(tierForScore(score), expectedTier)
    })
  }

  it('counts each operation only once when calculating a score', () => {
    assert.equal(scoreDifficulty(['addition', 'addition', 'multiplication']), 5)
  })
})

describe('puzzle generation boundaries', () => {
  for (const tier of [1, 2, 3, 4, 5] as const) {
    it(`keeps tier ${tier} puzzles valid at the minimum and maximum random inputs`, () => {
      for (const randomValue of [0, 1 - Number.EPSILON]) {
        const puzzle = generatePuzzle(tier, () => randomValue)

        assert.equal(puzzle.tier, tier)
        assert.equal(puzzle.sequence.length, 5)
        assert.equal(puzzle.sequence.every(Number.isFinite), true)
        assert.equal(Number.isFinite(puzzle.answer), true)
        assert.equal(puzzle.hints.length, 3)
      }
    })
  }

  it('switches the tier-one generator at the 0.5 selection boundary', () => {
    assert.deepEqual(generatePuzzle(1, () => 0.5 - Number.EPSILON).operations, ['addition'])
    assert.deepEqual(generatePuzzle(1, () => 0.5).operations, ['multiplication'])
  })

  for (const tier of [0, 6]) {
    it(`rejects unsupported tier boundary ${tier}`, () => {
      assert.throws(() => generatePuzzle(tier as DifficultyTier, () => 0), RangeError)
    })
  }
})
