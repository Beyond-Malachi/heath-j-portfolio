import { useState } from 'react'
import './App.css'

function ReinforcePositiveAttitude() {
  const wordList = ["Lucky", "Successful", "Dynamic", "Enthusiastic", "Happy", 
                    "Joyful",  "Vibrant", "Optimistic", "Confident", "Radiant", 
                    "Grateful", "Inspiring", "Passionate", "Cheerful", "Energetic", 
                    "Creative", "Motivated", "Compassionate", "Resilient", "Brilliant", 
                    "Charismatic", "Generous", "Harmonious", "Ambitious", "Courageous", 
                    "Friendly", "Hopeful", "Kind-hearted", "Positive", "Thriving"];

  const [index, setIndex] = useState(0);

  const MoveToNextWord = () => {
    setIndex(index+1);
    if (index == wordList.length) 
      { setIndex(0) };
  };
  
  return (
    <>
      <div>
        Today, I feel {wordList[index]}
      </div>
    </>
  );
}



export default ReinforcePositiveAttitude

