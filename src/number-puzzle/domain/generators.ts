import type { DifficultyTier, Operation, Puzzle } from './types'

type RandomSource = () => number

const operationPoints: Partial<Record<Operation, number>> = {
  addition: 2,
  multiplication: 3,
  alternating: 4,
  hybrid: 2,
  quadratic: 3,
  cubic: 5,
  recurrence: 5,
  'noise-small': 2,
  'noise-medium': 4,
  power: 5,
  root: 6,
  logarithm: 7,
  quartic: 7,
  'hybrid-three': 4,
  'hybrid-four': 7,
}

export function scoreDifficulty(operations: Operation[]): number {
  return [...new Set(operations)].reduce((score, operation) => score + (operationPoints[operation] ?? 0), 0)
}

export function tierForScore(score: number): DifficultyTier {
  if (score <= 4) return 1
  if (score <= 8) return 2
  if (score <= 12) return 3
  if (score <= 18) return 4
  return 5
}

function integerBetween(min: number, max: number, random: RandomSource): number {
  return Math.floor(random() * (max - min + 1)) + min
}

function makePuzzle(
  sequence: number[],
  answer: number,
  operations: Operation[],
  rule: string,
  explanation: string,
  hints: [string, string, string],
): Puzzle {
  const score = scoreDifficulty(operations)
  return { sequence, answer, operations, score, tier: tierForScore(score), rule, explanation, hints }
}

function arithmetic(random: RandomSource): Puzzle {
  const first = integerBetween(4, 30, random)
  const step = integerBetween(2, 9, random) * (random() < 0.35 ? -1 : 1)
  const sequence = Array.from({ length: 5 }, (_, index) => first + step * index)
  const action = step > 0 ? 'add' : 'subtract'
  const amount = Math.abs(step)

  return makePuzzle(
    sequence,
    first + step * sequence.length,
    ['addition'],
    `${action[0].toUpperCase()}${action.slice(1)} ${amount} each time`,
    `Each number changes by ${step}. Continue the same step after ${sequence[sequence.length - 1]}.`,
    ['Compare each number with the one before it.', `The gap between numbers stays the same.`, `The sequence ${action}s ${amount} each time.`],
  )
}

function geometric(random: RandomSource): Puzzle {
  const first = integerBetween(1, 6, random)
  const ratio = integerBetween(2, 3, random)
  const sequence = Array.from({ length: 5 }, (_, index) => first * ratio ** index)

  return makePuzzle(
    sequence,
    first * ratio ** sequence.length,
    ['multiplication'],
    `Multiply by ${ratio} each time`,
    `Every term is ${ratio} times the previous one. Multiply ${sequence[sequence.length - 1]} by ${ratio} to continue.`,
    ['Look at how each number changes.', 'The numbers grow by a repeated factor, not a fixed amount.', `Multiply each term by ${ratio}.`],
  )
}

function alternating(random: RandomSource): Puzzle {
  const first = integerBetween(1, 8, random)
  const firstStep = integerBetween(2, 5, random)
  let secondStep = integerBetween(1, 4, random)
  while (secondStep === firstStep) secondStep = (secondStep % 4) + 1
  const sequence = [first]

  for (let index = 0; index < 5; index += 1) {
    const step = index % 2 === 0 ? firstStep : secondStep
    sequence.push(sequence[index] + step)
  }

  return makePuzzle(
    sequence.slice(0, 5),
    sequence[5],
    ['addition', 'alternating'],
    `Alternate +${firstStep} and +${secondStep}`,
    `The steps alternate between adding ${firstStep} and adding ${secondStep}. The next step is +${firstStep}.`,
    ['Find the differences between neighboring terms.', 'There are two different step sizes.', `The steps alternate: +${firstStep}, then +${secondStep}.`],
  )
}

function linearFunction(random: RandomSource): Puzzle {
  const multiplier = integerBetween(2, 4, random)
  const offset = integerBetween(1, 5, random)
  const sequence = Array.from({ length: 5 }, (_, index) => multiplier * (index + 1) + offset)

  return makePuzzle(
    sequence,
    multiplier * (sequence.length + 1) + offset,
    ['multiplication', 'addition', 'hybrid'],
    `Double-step function: ${multiplier}n + ${offset}`,
    `Number each position starting from 1, multiply it by ${multiplier}, then add ${offset}. For position 6: ${multiplier} × 6 + ${offset} = ${multiplier * 6 + offset}.`,
    ['The position of each term may matter.', 'Try multiplying the position by a fixed number, then adding a constant.', `At position n, the rule is ${multiplier}n + ${offset}.`],
  )
}

function quadratic(random: RandomSource): Puzzle {
  const leading = integerBetween(1, 3, random)
  const linear = integerBetween(-2, 4, random)
  const constant = integerBetween(0, 8, random)
  const termAt = (position: number) => leading * position ** 2 + linear * position + constant
  const sequence = Array.from({ length: 5 }, (_, index) => termAt(index + 1))
  const linearSign = linear < 0 ? '-' : '+'
  const constantSign = constant < 0 ? '-' : '+'
  const rule = `f(n) = ${leading}n^2 ${linearSign} ${Math.abs(linear)}n ${constantSign} ${Math.abs(constant)}`

  return makePuzzle(
    sequence,
    termAt(6),
    ['addition', 'multiplication', 'quadratic', 'hybrid'],
    rule,
    `The second differences are constant at ${2 * leading}. Apply the same rule at position 6 to get ${termAt(6)}.`,
    ['Compare the differences between neighboring terms.', 'Now compare the differences of those differences.', 'A constant second difference points to a quadratic rule.'],
  )
}

function alternatingHybrid(random: RandomSource): Puzzle {
  const first = integerBetween(2, 6, random)
  const multiplier = integerBetween(2, 3, random)
  const offset = integerBetween(1, 5, random)
  const terms = [first]

  for (let index = 0; index < 5; index += 1) {
    const previous = terms[index]
    terms.push(index % 2 === 0 ? previous * multiplier : previous + offset)
  }

  return makePuzzle(
    terms.slice(0, 5),
    terms[5],
    ['addition', 'multiplication', 'alternating', 'hybrid'],
    `Alternate x${multiplier} and +${offset}`,
    `The operations alternate: multiply by ${multiplier}, then add ${offset}. The next step is ${terms[4]} x ${multiplier} = ${terms[5]}.`,
    ['Compare both the differences and the ratios between terms.', 'Two different operations repeat in order.', `Multiply by ${multiplier}, then add ${offset}; repeat.`],
  )
}

function recurrence(random: RandomSource): Puzzle {
  const first = integerBetween(1, 4, random)
  const second = integerBetween(1, 4, random)
  const increment = integerBetween(1, 3, random)
  const terms = [first, second]

  for (let index = 2; index < 6; index += 1) {
    terms.push(terms[index - 1] + terms[index - 2] + increment)
  }

  return makePuzzle(
    terms.slice(0, 5),
    terms[5],
    ['addition', 'recurrence', 'hybrid'],
    `Add the previous two terms and ${increment}`,
    `Each term is the sum of the previous two, plus ${increment}. The next term is ${terms[4]} + ${terms[3]} + ${increment} = ${terms[5]}.`,
    ['Look back more than one term.', 'Try adding the previous two numbers.', `Add the previous two terms, then add ${increment}.`],
  )
}

function cubicWithNoise(random: RandomSource): Puzzle {
  const cubic = integerBetween(1, 2, random)
  const quadratic = integerBetween(0, 2, random)
  const linear = integerBetween(0, 3, random)
  const constant = integerBetween(1, 4, random)
  const noise = integerBetween(1, 3, random)
  const termAt = (position: number) => {
    const base = cubic * position ** 3 + quadratic * position ** 2 + linear * position + constant
    return base + (position % 2 === 1 ? noise : -noise)
  }
  const sequence = Array.from({ length: 5 }, (_, index) => termAt(index + 1))

  return makePuzzle(
    sequence,
    termAt(6),
    ['cubic', 'alternating', 'noise-small', 'hybrid'],
    `Cubic growth with alternating +/-${noise}`,
    `The underlying rule is ${cubic}n^3 + ${quadratic}n^2 + ${linear}n + ${constant}, with ${noise} added on odd positions and subtracted on even ones. At position 6 the result is ${termAt(6)}.`,
    ['Build a table of first and second differences.', 'The sequence grows like a cubic, with a small regular variation.', `Use the cubic rule, then subtract ${noise} at the even position 6.`],
  )
}

function noisyRecurrence(random: RandomSource): Puzzle {
  const first = integerBetween(2, 5, random)
  const second = integerBetween(3, 8, random)
  const noise = integerBetween(1, 3, random)
  const terms = [first, second]

  for (let index = 2; index < 6; index += 1) {
    const adjustment = index % 2 === 0 ? noise : -noise
    terms.push(terms[index - 1] + terms[index - 2] + adjustment)
  }

  return makePuzzle(
    terms.slice(0, 5),
    terms[5],
    ['addition', 'recurrence', 'alternating', 'noise-small', 'hybrid'],
    `Add the previous two terms and alternate +/-${noise}`,
    `Each term combines the previous two and an alternating adjustment of ${noise}. The next step subtracts ${noise}: ${terms[4]} + ${terms[3]} - ${noise} = ${terms[5]}.`,
    ['Check whether each term relates to the two before it.', 'The previous two terms nearly add up to the next one.', `Add the previous two, then apply the alternating +/-${noise} adjustment.`],
  )
}

function noisyQuartic(random: RandomSource): Puzzle {
  const quadratic = integerBetween(1, 3, random)
  const linear = integerBetween(1, 4, random)
  const constant = integerBetween(1, 6, random)
  const noise = integerBetween(4, 8, random)
  const termAt = (position: number) => (
    position ** 4
    + quadratic * position ** 2
    + linear * position
    + constant
    + (position % 2 === 1 ? noise : -noise)
  )
  const sequence = Array.from({ length: 5 }, (_, index) => termAt(index + 1))

  return makePuzzle(
    sequence,
    termAt(6),
    ['quartic', 'multiplication', 'addition', 'alternating', 'noise-medium', 'hybrid-four'],
    `Quartic growth with alternating +/-${noise}`,
    `The base rule is n^4 + ${quadratic}n^2 + ${linear}n + ${constant}, with ${noise} added at odd positions and subtracted at even positions. At position 6 the result is ${termAt(6)}.`,
    ['Compare the first and higher-order differences.', 'The sequence grows like a fourth-degree polynomial with a medium-size alternating adjustment.', `Use the quartic rule at position 6, then subtract ${noise}.`],
  )
}

function rootAndLogarithm(random: RandomSource): Puzzle {
  const cubic = integerBetween(2, 4, random)
  const rootFactor = integerBetween(1, 3, random)
  const termAt = (position: number) => (
    cubic * position ** 3
    + rootFactor * Math.floor(Math.sqrt(position))
    + Math.floor(Math.log2(position))
  )
  const sequence = Array.from({ length: 5 }, (_, index) => termAt(index + 1))

  return makePuzzle(
    sequence,
    termAt(6),
    ['power', 'root', 'logarithm', 'addition', 'hybrid-three'],
    `Combine ${cubic}n^3, ${rootFactor}floor(sqrt(n)), and floor(log2(n))`,
    `For position n, calculate ${cubic}n^3 + ${rootFactor}floor(sqrt(n)) + floor(log2(n)). At position 6: ${cubic} x 216 + ${rootFactor} x 2 + 2 = ${termAt(6)}.`,
    ['A polynomial-like rule is combined with slower-growing terms.', 'Check where the square root and logarithm each increase by 1.', `At n = 6, combine ${cubic} x 6^3, ${rootFactor} x floor(sqrt(6)), and floor(log2(6)).`],
  )
}

function complexRecurrence(random: RandomSource): Puzzle {
  const first = integerBetween(2, 5, random)
  const second = integerBetween(3, 7, random)
  const multiplier = integerBetween(2, 3, random)
  const noise = integerBetween(4, 8, random)
  const terms = [first, second]

  for (let index = 2; index < 6; index += 1) {
    const adjustment = index % 2 === 0 ? noise : -noise
    terms.push(multiplier * terms[index - 1] + terms[index - 2] + adjustment)
  }

  return makePuzzle(
    terms.slice(0, 5),
    terms[5],
    ['addition', 'multiplication', 'recurrence', 'alternating', 'noise-medium', 'hybrid-four'],
    `Multiply the previous term by ${multiplier}, add the term before it, and alternate +/-${noise}`,
    `Each term is ${multiplier} times the previous term plus the term before that, with an alternating ${noise} adjustment. The next term subtracts ${noise}: ${multiplier} x ${terms[4]} + ${terms[3]} - ${noise} = ${terms[5]}.`,
    ['Compare each term with both of the previous terms.', 'The recurrence multiplies the latest term and alternates a medium-size adjustment.', `Calculate ${multiplier} x the previous term + the term before it, then subtract ${noise} on this step.`],
  )
}

export function generatePuzzle(tier: DifficultyTier, random: RandomSource = Math.random): Puzzle {
  if (tier === 1) {
    return random() < 0.5 ? arithmetic(random) : geometric(random)
  }
  if (tier === 2) {
    return random() < 0.5 ? alternating(random) : linearFunction(random)
  }
  if (tier === 3) {
    const generators = [quadratic, alternatingHybrid, recurrence]
    return generators[Math.min(Math.floor(random() * generators.length), generators.length - 1)](random)
  }
  if (tier === 4) {
    const generators = [cubicWithNoise, noisyRecurrence]
    return generators[Math.min(Math.floor(random() * generators.length), generators.length - 1)](random)
  }
  if (tier === 5) {
    const generators = [noisyQuartic, rootAndLogarithm, complexRecurrence]
    return generators[Math.min(Math.floor(random() * generators.length), generators.length - 1)](random)
  }
  throw new RangeError(`Difficulty tier ${tier} is not available yet.`)
}
