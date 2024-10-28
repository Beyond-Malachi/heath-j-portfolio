import { useState } from 'react';
import './App.css';

function ReinforcePositiveAttitude() {
  const wordList = [
    "lucky", "successful", "dynamic", "enthusiastic", "happy",
    "joyful", "vibrant", "optimistic", "confident", "radiant",
    "grateful", "inspired", "passionate", "cheerful", "energetic",
    "creative", "motivated", "compassionate", "resilient", "brilliant",
    "charismatic", "generous", "harmonious", "focused", "courageous",
    "friendly", "hopeful", "kind-hearted", "positive", "driven"
  ];

  const [index, setIndex] = useState(0);

  const moveToNextWord = () => {
    setIndex((prevIndex) => (prevIndex + 1) % wordList.length);
  };

  return (
    <>
      <div>
        <p>version Abate</p>
        Today, I feel {wordList[index]}
      </div>
      <p/>
      <button onClick={moveToNextWord}>Refresh Mood</button>
    </>
  );
}

export default ReinforcePositiveAttitude
