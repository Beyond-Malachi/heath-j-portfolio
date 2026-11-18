import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { calculate, formatCalculatorValue } from '../../src/number-puzzle/utils/calculator'

describe('calculator boundary values', () => {
  it('rejects division by zero but accepts the smallest positive finite divisor', () => {
    assert.throws(() => calculate(1, 0, '÷'), RangeError)
    assert.equal(calculate(Number.MIN_VALUE, Number.MIN_VALUE, '÷'), 1)
  })

  it('accepts a finite maximum result and rejects the first overflow boundary', () => {
    assert.equal(calculate(Number.MAX_VALUE, 1, '×'), Number.MAX_VALUE)
    assert.throws(() => calculate(Number.MAX_VALUE, 2, '×'), RangeError)
  })

  it('formats signed zero and the smallest positive finite value', () => {
    assert.equal(formatCalculatorValue(-0), '0')
    assert.equal(Number(formatCalculatorValue(Number.MIN_VALUE)), Number.MIN_VALUE)
  })
})
