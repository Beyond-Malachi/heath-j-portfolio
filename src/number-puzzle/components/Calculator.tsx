import { useState } from 'react'
import { calculate, formatCalculatorValue } from '../utils/calculator'
import type { CalculatorOperator } from '../utils/calculator'

function Calculator() {
  const [display, setDisplay] = useState('0')
  const [storedValue, setStoredValue] = useState<number | null>(null)
  const [pendingOperator, setPendingOperator] = useState<CalculatorOperator | null>(null)
  const [replaceDisplay, setReplaceDisplay] = useState(false)

  const enterDigit = (digit: string) => {
    setDisplay((current) => {
      if (replaceDisplay || current === 'Error') return digit
      return current === '0' ? digit : current.length < 16 ? current + digit : current
    })
    setReplaceDisplay(false)
  }

  const enterDecimal = () => {
    setDisplay((current) => {
      if (replaceDisplay || current === 'Error') return '0.'
      return current.includes('.') ? current : `${current}.`
    })
    setReplaceDisplay(false)
  }

  const clear = () => {
    setDisplay('0')
    setStoredValue(null)
    setPendingOperator(null)
    setReplaceDisplay(false)
  }

  const enterOperator = (operator: CalculatorOperator) => {
    if (display === 'Error') return

    let value = Number(display)
    if (storedValue !== null && pendingOperator !== null && !replaceDisplay) {
      try {
        value = calculate(storedValue, value, pendingOperator)
        setDisplay(formatCalculatorValue(value))
      } catch (error) {
        if (!(error instanceof RangeError)) throw error
        setDisplay('Error')
        setStoredValue(null)
        setPendingOperator(null)
        setReplaceDisplay(true)
        return
      }
    }

    setStoredValue(value)
    setPendingOperator(operator)
    setReplaceDisplay(true)
  }

  const showResult = () => {
    if (storedValue === null || pendingOperator === null || display === 'Error') return

    try {
      const result = calculate(storedValue, Number(display), pendingOperator)
      setDisplay(formatCalculatorValue(result))
      setStoredValue(null)
      setPendingOperator(null)
      setReplaceDisplay(true)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      setDisplay('Error')
      setStoredValue(null)
      setPendingOperator(null)
      setReplaceDisplay(true)
    }
  }

  const deleteDigit = () => {
    if (replaceDisplay || display === 'Error') {
      setDisplay('0')
      setReplaceDisplay(false)
      return
    }
    setDisplay((current) => current.length > 1 ? current.slice(0, -1) : '0')
  }

  const changeSign = () => {
    if (display === 'Error' || Number(display) === 0) return
    setDisplay((current) => String(-Number(current)))
    setReplaceDisplay(false)
  }

  const keys: { label: string; action: () => void; className?: string; ariaLabel?: string }[] = [
    { label: 'AC', action: clear, className: 'calculator-utility', ariaLabel: 'Clear calculator' },
    { label: '⌫', action: deleteDigit, className: 'calculator-utility', ariaLabel: 'Delete last digit' },
    { label: '±', action: changeSign, className: 'calculator-utility', ariaLabel: 'Change sign' },
    { label: '÷', action: () => enterOperator('÷'), className: 'calculator-operator', ariaLabel: 'Divide' },
    { label: '7', action: () => enterDigit('7') },
    { label: '8', action: () => enterDigit('8') },
    { label: '9', action: () => enterDigit('9') },
    { label: '×', action: () => enterOperator('×'), className: 'calculator-operator', ariaLabel: 'Multiply' },
    { label: '4', action: () => enterDigit('4') },
    { label: '5', action: () => enterDigit('5') },
    { label: '6', action: () => enterDigit('6') },
    { label: '−', action: () => enterOperator('−'), className: 'calculator-operator', ariaLabel: 'Subtract' },
    { label: '1', action: () => enterDigit('1') },
    { label: '2', action: () => enterDigit('2') },
    { label: '3', action: () => enterDigit('3') },
    { label: '+', action: () => enterOperator('+'), className: 'calculator-operator', ariaLabel: 'Add' },
    { label: '0', action: () => enterDigit('0'), className: 'calculator-zero' },
    { label: '.', action: enterDecimal, ariaLabel: 'Decimal point' },
    { label: '=', action: showResult, className: 'calculator-equals', ariaLabel: 'Equals' },
  ]

  return (
    <section className="calculator-panel" aria-label="On-screen calculator">
      <div className="calculator-heading">
        <div><span className="eyebrow">WORK IT OUT</span><h3>Calculator</h3></div>
        <span className="calculator-caption">Basic arithmetic</span>
      </div>
      <output className="calculator-display" aria-label="Calculator display" aria-live="polite">{display}</output>
      <div className="calculator-keypad">
        {keys.map((key) => (
          <button
            type="button"
            className={`calculator-key ${key.className ?? ''}`}
            key={key.label}
            onClick={key.action}
            aria-label={key.ariaLabel ?? key.label}
          >
            {key.label}
          </button>
        ))}
      </div>
    </section>
  )
}

export default Calculator
