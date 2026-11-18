export type DifficultyTier = 1 | 2 | 3 | 4 | 5

export type Operation =
  | 'addition'
  | 'multiplication'
  | 'alternating'
  | 'hybrid'
  | 'quadratic'
  | 'cubic'
  | 'recurrence'
  | 'noise-small'
  | 'noise-medium'
  | 'power'
  | 'root'
  | 'logarithm'
  | 'quartic'
  | 'hybrid-three'
  | 'hybrid-four'

export interface Puzzle {
  sequence: number[]
  answer: number
  operations: Operation[]
  score: number
  tier: DifficultyTier
  rule: string
  explanation: string
  hints: [string, string, string]
}
