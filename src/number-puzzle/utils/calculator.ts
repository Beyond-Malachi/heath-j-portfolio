export type CalculatorOperator = '+' | '−' | '×' | '÷'

export function calculate(left: number, right: number, operator: CalculatorOperator): number {
  let result: number

  switch (operator) {
    case '+':
      result = left + right
      break
    case '−':
      result = left - right
      break
    case '×':
      result = left * right
      break
    case '÷':
      if (right === 0) throw new RangeError('Cannot divide by zero.')
      result = left / right
      break
    default: {
      const exhaustive: never = operator
      throw new RangeError(`Unsupported calculator operation: ${exhaustive}`)
    }
  }

  if (!Number.isFinite(result)) throw new RangeError('The result is too large to display.')
  return result
}

export function formatCalculatorValue(value: number): string {
  if (!Number.isFinite(value)) throw new RangeError('The result is too large to display.')
  const rounded = Number(value.toPrecision(10))
  return Object.is(rounded, -0) ? '0' : String(rounded)
}
