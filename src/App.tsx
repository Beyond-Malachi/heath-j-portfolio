import { useState } from 'react';
import './App.css';

function ReinforcePositiveAttitude() {
  const wordList = [
    "Lucky", "Successful", "Dynamic", "Enthusiastic", "Happy",
    "Joyful", "Vibrant", "Optimistic", "Confident", "Radiant",
    "Grateful", "Inspiring", "Passionate", "Cheerful", "Energetic",
    "Creative", "Motivated", "Compassionate", "Resilient", "Brilliant",
    "Charismatic", "Generous", "Harmonious", "Ambitious", "Courageous",
    "Friendly", "Hopeful", "Kind-hearted", "Positive", "Thriving"
  ];

  const [index, setIndex] = useState(0);

  const moveToNextWord = () => {
    setIndex((prevIndex) => (prevIndex + 1) % wordList.length);
  };

  return (
    <>
      <div>
        Today, I feel {wordList[index]}
      </div>
      <button onClick={moveToNextWord}>Next Word</button>
    </>
  );
}

export default ReinforcePositiveAttitude
