import type { Puzzle } from './types'

const storageKey = 'sequence-lab-progress'

export interface ProgressEntry {
  correct: boolean
  tier: number
  timestamp: number
}

export interface Progress {
  attempts: number
  correct: number
  streak: number
  history: ProgressEntry[]
}

const emptyProgress: Progress = { attempts: 0, correct: 0, streak: 0, history: [] }

export function loadProgress(): Progress {
  try {
    const stored = localStorage.getItem(storageKey)
    if (!stored) return emptyProgress
    const parsed: unknown = JSON.parse(stored)
    if (typeof parsed !== 'object' || parsed === null) throw new TypeError('Saved progress is not an object.')
    const value = parsed as Partial<Progress>
    if (
      typeof value.attempts !== 'number'
      || typeof value.correct !== 'number'
      || typeof value.streak !== 'number'
      || !Array.isArray(value.history)
    ) throw new TypeError('Saved progress has an invalid format.')
    return { attempts: value.attempts, correct: value.correct, streak: value.streak, history: value.history }
  } catch (error) {
    console.error('Unable to load saved puzzle progress.', error)
    return emptyProgress
  }
}

export function recordAttempt(progress: Progress, puzzle: Puzzle, correct: boolean): Progress {
  return {
    attempts: progress.attempts + 1,
    correct: progress.correct + Number(correct),
    streak: correct ? progress.streak + 1 : 0,
    history: [{ correct, tier: puzzle.tier, timestamp: Date.now() }, ...progress.history].slice(0, 20),
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress))
  } catch (error) {
    console.error('Unable to save puzzle progress.', error)
  }
}
