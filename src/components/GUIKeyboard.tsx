import React from 'react';

const KEYS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE']
];

type KeyStatus = 'correct' | 'present' | 'absent' | 'unused';

interface GUIKeyboardProps {
  onKeyPress: (key: string) => void;
  keyStatuses: Record<string, KeyStatus>;
  currentGuessLength: number;
}

export function GUIKeyboard({ onKeyPress, keyStatuses, currentGuessLength }: GUIKeyboardProps) {
  return (
    <div className="w-full max-w-lg mx-auto flex flex-col gap-2 p-2 pb-16 sm:pb-6 mt-auto select-none touch-manipulation relative z-50">
      {KEYS.map((row, i) => (
        <div key={i} className="flex justify-center gap-1.5 sm:gap-2">
          {row.map((key) => {
            const status = keyStatuses[key] || 'unused';
            let bgClass = 'bg-[#333] shadow-[0_4px_0_#111] text-[var(--color-text-primary)] hover:brightness-110';
            
            if (status === 'correct') {
              bgClass = 'bg-[var(--color-accent-green)] shadow-[0_4px_0_#052e16] text-[#052e16]';
            } else if (status === 'present') {
              bgClass = 'bg-[var(--color-accent-yellow)] shadow-[0_4px_0_#422006] text-[#422006]';
            } else if (status === 'absent') {
              bgClass = 'bg-black/50 shadow-[0_4px_0_#000] text-gray-600';
            }

            const isEnter = key === 'ENTER';
            const isBackspace = key === 'BACKSPACE';
            const isSpecial = isEnter || isBackspace;

            return (
              <button
                key={key}
                onClick={(e) => {
                  e.preventDefault();
                  onKeyPress(key);
                }}
                className={`
                  relative flex items-center justify-center font-bold transition-all duration-75
                  ${bgClass}
                  rounded-lg active:translate-y-1 active:shadow-[0_0px_0_transparent]
                  ${isSpecial ? 'px-2 sm:px-4 text-[11px] sm:text-[14px] flex-1 max-w-[4rem]' : 'w-[8.5vw] max-w-[40px] text-[16px]'}
                  h-14 sm:h-16
                `}
              >
                {isBackspace ? '⌫' : key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
