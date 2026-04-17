import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface GameBoardProps {
  guesses: string[];
  currentGuess: string;
  targetWord: string;
  maxGuesses?: number;
  glitchStates?: Record<number, boolean>;
}

export function GameBoard({ guesses, currentGuess, targetWord, maxGuesses = 5, glitchStates = {} }: GameBoardProps) {
  const wordLength = targetWord.length;
  const empties = Math.max(0, maxGuesses - guesses.length - (currentGuess !== undefined ? 1 : 0));

  return (
    <div className="flex flex-col gap-2 p-4 max-w-sm mx-auto w-full">
      {guesses.map((guess, i) => (
        <CompletedRow key={i} guess={guess} targetWord={targetWord} />
      ))}
      {currentGuess !== undefined && guesses.length < maxGuesses && (
        <CurrentRow guess={currentGuess} isGlitch={glitchStates[guesses.length]} wordLength={wordLength} />
      )}
      {Array.from({ length: empties }).map((_, i) => (
        <EmptyRow key={`empty-${i}`} wordLength={wordLength} />
      ))}
    </div>
  );
}

function CompletedRow({ guess, targetWord }: { guess: string; targetWord: string, key?: React.Key }) {
  const wordLength = targetWord?.length || 5;
  
  const getLetterStatuses = () => {
    const statuses = new Array(wordLength).fill('absent');
    const targetChars = (targetWord as any).split('');
    const guessChars = guess.split('');

    // First pass: find correct letters
    guessChars.forEach((letter, i) => {
      if (letter === targetChars[i]) {
        statuses[i] = 'correct';
        targetChars[i] = null as any; // mark used
      }
    });

    // Second pass: find present letters
    guessChars.forEach((letter, i) => {
      if (statuses[i] !== 'correct' && targetChars.includes(letter)) {
        statuses[i] = 'present';
        const index = targetChars.indexOf(letter);
        targetChars[index] = null as any; // mark used
      }
    });

    return statuses;
  };

  const statuses = getLetterStatuses();

  return (
    <div className="flex justify-center gap-2">
      {guess.split('').map((letter, i) => {
        const status = statuses[i];
        let bgClass = 'bg-[#1a1a1a] border-[#2a2a2a] text-[var(--color-text-primary)] shadow-[inset_-4px_-4px_0_rgba(0,0,0,0.5),inset_4px_4px_0_rgba(255,255,255,0.05)]';
        if (status === 'correct') bgClass = 'bg-[var(--color-accent-green)] border-[#22c55e] text-[#052e16] shadow-[inset_-4px_-4px_0_rgba(0,0,0,0.5),inset_4px_4px_0_rgba(255,255,255,0.05)]';
        else if (status === 'present') bgClass = 'bg-[var(--color-accent-yellow)] border-[#eab308] text-[#422006] shadow-[inset_-4px_-4px_0_rgba(0,0,0,0.5),inset_4px_4px_0_rgba(255,255,255,0.05)]';
        else if (status === 'absent') bgClass = 'bg-transparent opacity-40 border-[#2a2a2a] text-[var(--color-text-primary)] shadow-[inset_-4px_-4px_0_rgba(0,0,0,0.5),inset_4px_4px_0_rgba(255,255,255,0.05)]';

        return (
          <motion.div
            initial={{ rotateX: 90 }}
            animate={{ rotateX: 0 }}
            transition={{ delay: i * 0.1, duration: 0.4 }}
            key={i}
            className={`w-10 h-10 sm:w-14 sm:h-14 md:w-16 md:h-16 border-2 rounded flex items-center justify-center text-xl sm:text-2xl md:text-3xl font-[800] uppercase ${bgClass}`}
          >
            {letter}
          </motion.div>
        );
      })}
    </div>
  );
}

function CurrentRow({ guess, isGlitch, wordLength }: { guess: string, isGlitch?: boolean, wordLength: number }) {
  const splitGuess = guess.split('');
  const emptyCells = Array.from({ length: Math.max(0, wordLength - splitGuess.length) });

  return (
    <div className={`flex justify-center gap-2 ${isGlitch ? 'animate-pulse' : ''}`}>
      {splitGuess.map((letter, i) => (
        <motion.div
          key={i}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, rotate: isGlitch ? Math.random() * 10 - 5 : 0 }}
          className="w-10 h-10 sm:w-14 sm:h-14 md:w-16 md:h-16 border-2 border-[#2a2a2a] bg-[#1a1a1a] rounded flex items-center justify-center text-xl sm:text-2xl md:text-3xl font-[800] uppercase text-[var(--color-text-primary)] shadow-[inset_-4px_-4px_0_rgba(0,0,0,0.5),inset_4px_4px_0_rgba(255,255,255,0.05)]"
        >
          {letter}
        </motion.div>
      ))}
      {emptyCells.map((_, i) => (
        <div
          key={`empty-${i}`}
          className="w-10 h-10 sm:w-14 sm:h-14 md:w-16 md:h-16 border-2 border-[#2a2a2a] bg-[#1a1a1a] rounded flex items-center justify-center shadow-[inset_-4px_-4px_0_rgba(0,0,0,0.5),inset_4px_4px_0_rgba(255,255,255,0.05)]"
        />
      ))}
    </div>
  );
}

function EmptyRow({ wordLength }: { wordLength: number, key?: React.Key }) {
  return (
    <div className="flex justify-center gap-2">
      {Array.from({ length: wordLength }).map((_, i) => (
        <div
          key={i}
          className="w-10 h-10 sm:w-14 sm:h-14 md:w-16 md:h-16 border-2 border-[#2a2a2a] bg-[#1a1a1a] rounded flex items-center justify-center shadow-[inset_-4px_-4px_0_rgba(0,0,0,0.5),inset_4px_4px_0_rgba(255,255,255,0.05)]"
        />
      ))}
    </div>
  );
}
