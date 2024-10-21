import { useState } from 'react'
import './App.css'

function App() {
  const wordList = ["Lucky", "Successful", "Dynamic", "Enthusiastic", "Happy", "Joyful", "Vibrant", "Optimistic", "Confident", "Radiant", "Grateful", "Inspiring", "Passionate", 
                    "Cheerful", "Energetic", "Creative", "Motivated", "Compassionate", "Resilient", "Brilliant", "Charismatic", 
                    "Generous", "Harmonious", "Ambitious", "Courageous", "Friendly", "Hopeful", "Kind-hearted", "Positive", "Thriving"]
  let index = 0

  return (
    <>
      <div>
        Today, I feel {wordList[index]}
      </div>
    </>
  )
}

export default App
