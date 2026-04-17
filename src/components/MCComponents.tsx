import React from 'react';
import { audioManager } from '../utils/audio';

// Common helper functions for colors
export const getBlockColorClass = (color: string) => {
  switch (color) {
    case 'green': return 'bg-[#55FF55] text-black border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA]';
    case 'yellow': return 'bg-[#FFFF55] text-black border-[#AAAA22] border-t-[#FFFFAA] border-l-[#FFFFAA]';
    case 'gray': return 'bg-[#888888] text-white border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC]';
    default: return 'bg-[#333333] text-white border-[#111111] border-t-[#555555] border-l-[#555555]';
  }
};

export const getKeyboardColorClass = (color: string) => {
  switch (color) {
    case 'green': return 'bg-[#55FF55] text-black border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA]';
    case 'yellow': return 'bg-[#FFFF55] text-black border-[#AAAA22] border-t-[#FFFFAA] border-l-[#FFFFAA]';
    case 'gray': return 'bg-[#444444] text-white border-[#222222] border-t-[#666666] border-l-[#666666] opacity-50';
    default: return 'bg-[#888888] text-black border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC]';
  }
};

export function computeGuessColors(guess: string, targetWord: string): string[] {
  const guessArr = guess.split('');
  const targetArr = targetWord.split('');
  const newColors = Array(guess.length).fill('gray');
  const targetLetterCounts: any = {};

  targetArr.forEach(letter => {
    targetLetterCounts[letter] = (targetLetterCounts[letter] || 0) + 1;
  });

  guessArr.forEach((letter, i) => {
    if (letter === targetArr[i]) {
      newColors[i] = 'green';
      targetLetterCounts[letter] -= 1;
    }
  });

  guessArr.forEach((letter, i) => {
    if (newColors[i] !== 'green' && targetLetterCounts[letter] > 0) {
      newColors[i] = 'yellow';
      targetLetterCounts[letter] -= 1;
    }
  });

  return newColors;
}

export function computeKeyboardColors(guesses: string[], targetWord: string): Record<string, string> {
  const keyboardColors: Record<string, string> = {};
  guesses.forEach(guess => {
    const colors = computeGuessColors(guess, targetWord);
    guess.split('').forEach((letter, i) => {
      const color = colors[i];
      const currentColor = keyboardColors[letter];
      if (color === 'green') {
        keyboardColors[letter] = 'green';
      } else if (color === 'yellow' && currentColor !== 'green') {
        keyboardColors[letter] = 'yellow';
      } else if (color === 'gray' && currentColor !== 'green' && currentColor !== 'yellow') {
        keyboardColors[letter] = 'gray';
      }
    });
  });
  return keyboardColors;
}

const KEYBOARD = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK']
];

export function MCKeyboard({ onKeyPress, keyboardColors }: { onKeyPress: (key: string) => void, keyboardColors: Record<string, string> }) {
  return (
    <div className="w-full max-w-lg px-1 flex flex-col gap-1.5 sm:gap-2 z-20 relative select-none touch-manipulation pb-4 sm:pb-2 shrink-0">
      {KEYBOARD.map((row, rowIndex) => (
        <div key={rowIndex} className="flex justify-center gap-1 sm:gap-1.5">
          {row.map((key) => {
            const isSpecial = key === 'ENTER' || key === 'BACK';
            const color = keyboardColors[key] || 'default';
            return (
              <button
                key={key}
                onClick={(e) => {
                  e.preventDefault();
                  onKeyPress(key);
                }}
                className={`mc-block mc-btn flex justify-center items-center font-bold text-[15px] sm:text-xl cursor-pointer
                  ${isSpecial ? 'px-1 sm:px-2 flex-1 max-w-[4rem]' : 'w-[9vw] max-w-[36px] sm:max-w-[42px]'}
                  h-12 sm:h-14
                  ${getKeyboardColorClass(color)}
                `}
              >
                {key === 'BACK' ? '⌫' : key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function MCGameBoard({
  guesses, 
  currentGuess, 
  targetWord, 
  maxGuesses, 
  wordLength, 
  obscuredIndices = []
}: {
  guesses: string[], currentGuess: string, targetWord: string, maxGuesses: number, wordLength: number, obscuredIndices?: number[]
}) {
  return (
    <div className="flex-1 min-h-0 flex flex-col justify-center items-center gap-1.5 sm:gap-2 mb-2 w-full px-2 mt-2">
      {Array.from({ length: maxGuesses }).map((_, rowIndex) => {
        const isCurrentRow = rowIndex === guesses.length;
        const guessRecord = guesses[rowIndex];
        
        let letters = Array(wordLength).fill('');
        let colors = Array(wordLength).fill('none');

        if (guessRecord) {
          letters = guessRecord.split('');
          colors = computeGuessColors(guessRecord, targetWord);
        } else if (isCurrentRow) {
          const currentLetters = currentGuess.split('');
          letters = currentLetters.map((l, idx) => obscuredIndices.includes(idx) ? '?' : l);
          letters = letters.concat(Array(wordLength - currentLetters.length).fill(''));
        }

        return (
          <div key={rowIndex} className="flex gap-1.5 sm:gap-2 justify-center z-20 relative w-full h-[14%] max-h-[60px]">
            {letters.map((letter, colIndex) => (
              <div 
                key={colIndex} 
                className={`mc-block h-full aspect-square flex justify-center items-center text-3xl sm:text-4xl font-bold ${getBlockColorClass(colors[colIndex])} transition-colors duration-300`}
              >
                {letter}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}