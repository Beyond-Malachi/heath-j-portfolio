import { useState } from 'react'
import { generatePuzzle } from './domain/generators'
import type { DifficultyTier, Operation, Puzzle } from './domain/types'
import { loadProgress, recordAttempt, saveProgress } from './domain/progress'
import type { Progress } from './domain/progress'
import Calculator from './components/Calculator'
import './NumberPuzzle.css'

type PuzzleState = 'playing' | 'answered' | 'revealed'

const tiers: { id: DifficultyTier; name: string; description: string; level: string }[] = [
  { id: 1, name: 'Very easy', description: 'One simple operation', level: '01' },
  { id: 2, name: 'Easy', description: 'A little more to spot', level: '02' },
  { id: 3, name: 'Medium', description: 'Multi-step patterns', level: '03' },
  { id: 4, name: 'Hard', description: 'Complex, layered rules', level: '04' },
  { id: 5, name: 'Very hard', description: 'Deep, layered reasoning', level: '05' },
]

const operationLabels: Partial<Record<Operation, string>> = {
  quadratic: 'quadratic polynomial',
  cubic: 'cubic polynomial',
  quartic: 'quartic polynomial',
  'noise-small': 'small noise',
  'noise-medium': 'medium noise',
  hybrid: 'two-operation hybrid',
  'hybrid-three': 'three-operation hybrid',
  'hybrid-four': 'four-operation hybrid',
}

function NumberPuzzleApp({ theme }: { theme: 'light' | 'dark' }) {
  const [tier, setTier] = useState<DifficultyTier>(1)
  const [expandedTier, setExpandedTier] = useState<DifficultyTier | null>(null)
  const [puzzle, setPuzzle] = useState<Puzzle>(() => generatePuzzle(1))
  const [puzzleState, setPuzzleState] = useState<PuzzleState>('playing')
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState('')
  const [hintCount, setHintCount] = useState(0)
  const [progress, setProgress] = useState<Progress>(loadProgress)

  const startPuzzle = (nextTier: DifficultyTier) => {
    setTier(nextTier)
    setPuzzle(generatePuzzle(nextTier))
    setPuzzleState('playing')
    setAnswer('')
    setFeedback('')
    setHintCount(0)
  }

  const submitAnswer = () => {
    const guess = Number(answer.trim())
    if (!answer.trim() || !Number.isFinite(guess)) {
      setFeedback('Enter a number to check your answer.')
      return
    }

    const correct = guess === puzzle.answer
    setPuzzleState('answered')
    setFeedback(correct ? 'That’s right. Nice pattern spotting!' : 'Not quite — take a look at the rule.')
    updateProgress(puzzle, correct)
  }

  const revealAnswer = () => {
    if (puzzleState === 'playing') updateProgress(puzzle, false)
    setPuzzleState('revealed')
    setHintCount(puzzle.hints.length)
    setFeedback('Here’s how this sequence works.')
  }

  const updateProgress = (currentPuzzle: Puzzle, correct: boolean) => {
    const nextProgress = recordAttempt(progress, currentPuzzle, correct)
    setProgress(nextProgress)
    saveProgress(nextProgress)
  }

  const nextPuzzle = () => startPuzzle(tier)
  const isComplete = puzzleState !== 'playing'

  return (
    <div className="number-puzzle-app" data-theme={theme}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">∑</span>
          <span>Psychometric Pattern Pilot</span>
        </div>
        <div className="header-actions">
          <div className="offline-note"><span className="status-dot" /> Your progress stays on this device</div>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <div className="eyebrow">YOUR PRACTICE</div>
          <h1>Find your<br />next number.</h1>
          <p className="sidebar-copy">A little pattern practice goes a long way. Choose a level and see what you can spot.</p>

          <div className="tier-list" aria-label="Choose a difficulty">
            {tiers.map((item) => {
              const isExpanded = expandedTier === item.id
              const descriptionId = `tier-description-${item.id}`

              return (
                <div className={`tier-option ${tier === item.id ? 'selected' : ''}`} key={item.id}>
                  <button
                    className="tier-card"
                    onClick={() => startPuzzle(item.id)}
                    aria-pressed={tier === item.id}
                  >
                    <span className="tier-number">{item.level}</span>
                    <span className="tier-copy">
                      <strong>{item.name}</strong>
                      <small id={descriptionId} hidden={!isExpanded}>{item.description}</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="tier-disclosure"
                    onClick={() => setExpandedTier(isExpanded ? null : item.id)}
                    aria-label={`${isExpanded ? 'Hide' : 'Show'} ${item.name} description`}
                    aria-expanded={isExpanded}
                    aria-controls={descriptionId}
                  >
                    <span aria-hidden="true">{isExpanded ? '⌃' : '⌄'}</span>
                  </button>
                </div>
              )
            })}
          </div>

          <section className="progress-card" aria-label="Your progress">
            <div className="progress-title"><span>YOUR PROGRESS</span><span aria-hidden="true">↗</span></div>
            <div className="progress-stats">
              <div><strong>{progress.correct}</strong><span>solved</span></div>
              <div><strong>{progress.streak}</strong><span>current streak</span></div>
            </div>
            {progress.history.length > 0 && (
              <div className="recent-result">
                <span className="recent-dots" aria-hidden="true">
                  {progress.history.slice(0, 8).map((item, index) => (
                    <i className={item.correct ? 'dot-correct' : 'dot-incorrect'} key={`${item.timestamp}-${index}`} />
                  ))}
                </span>
                <span>recent tries</span>
              </div>
            )}
          </section>

          <p className="sidebar-footnote">One pattern at a time.</p>
        </aside>

        <section className="puzzle-area" aria-labelledby="puzzle-title">
          <div className="puzzle-topline">
            <div><span className="eyebrow">A FRESH CHALLENGE</span><span className="puzzle-count">No. {String(progress.history.length + 1).padStart(2, '0')}</span></div>
            <span className={`difficulty-pill tier-${puzzle.tier}`}>LEVEL {puzzle.tier} <i /> {tiers[puzzle.tier - 1].name.toUpperCase()}</span>
          </div>

          <h2 id="puzzle-title">What comes next?</h2>
          <p className="puzzle-instruction">Look for the rule connecting these numbers.</p>

          <div className="sequence-row" aria-label={`Sequence: ${puzzle.sequence.join(', ')}, what comes next?`}>
            {puzzle.sequence.map((number, index) => (
              <div className="sequence-item" key={`${index}-${number}`}>
                <span className="sequence-index">0{index + 1}</span>
                <span className="sequence-number">{number}</span>
              </div>
            ))}
            <div className={`sequence-item next-number ${isComplete ? 'revealed-number' : ''}`}>
              <span className="sequence-index">0{puzzle.sequence.length + 1}</span>
              <span className="sequence-number">{isComplete ? puzzle.answer : '?'}</span>
            </div>
          </div>

          <div className="answer-panel">
            <label htmlFor="answer">YOUR ANSWER</label>
            <div className="answer-controls">
              <input
                id="answer"
                type="number"
                inputMode="numeric"
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter' && !isComplete) submitAnswer() }}
                placeholder="Type a number"
                disabled={isComplete}
              />
              {isComplete ? (
                <button className="primary-button" onClick={nextPuzzle}>Next puzzle <span aria-hidden="true">→</span></button>
              ) : (
                <button className="primary-button" onClick={submitAnswer}>Check answer <span aria-hidden="true">→</span></button>
              )}
            </div>
            <div className={`feedback ${feedback && puzzleState === 'playing' ? 'feedback-error' : ''}`} aria-live="polite">
              {feedback || <span>Take your time. You can ask for a hint if you get stuck.</span>}
            </div>
          </div>

          <div className="learning-tools">
            <button className="text-button" onClick={() => setHintCount((count) => Math.min(count + 1, puzzle.hints.length))} disabled={hintCount === puzzle.hints.length || isComplete}>
              <span className="hint-icon" aria-hidden="true">✳</span>
              Reveal next hint
              <span className="hint-count">{hintCount}/{puzzle.hints.length}</span>
            </button>
            <button className="text-button show-button" onClick={revealAnswer} disabled={isComplete}>
              Reveal answer and all hints <span aria-hidden="true">↗</span>
            </button>
          </div>

          {hintCount > 0 && (
            <div className="hint-list" aria-label="Hints">
              {puzzle.hints.slice(0, hintCount).map((hint, index) => (
                <div className="hint-item" key={hint}><span>{index + 1}</span>{hint}</div>
              ))}
            </div>
          )}

          {isComplete && (
            <div className="explanation-card">
              <span className="explanation-label">THE PATTERN</span>
              <strong>{puzzle.rule}</strong>
              <p>{puzzle.explanation}</p>
              <div className="operation-tags">
                {puzzle.operations.map((operation) => <span key={operation}>{operationLabels[operation] ?? operation}</span>)}
                <span>{puzzle.score} pts · Level {puzzle.tier}</span>
              </div>
            </div>
          )}
        </section>

        <Calculator />

        <footer className="puzzle-footer">
          <span>Built by Heath Jeffrey</span>
          <a href="https://github.com/Beyond-Malachi/psych-pattern-puzzle" target="_blank" rel="noopener noreferrer">
            View the project on GitHub <span aria-hidden="true">↗</span>
          </a>
        </footer>
      </div>
    </div>
  )
}

export default NumberPuzzleApp
