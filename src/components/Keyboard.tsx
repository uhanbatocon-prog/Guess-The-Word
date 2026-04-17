import React from 'react';

const KEYS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE']
];

type KeyStatus = 'correct' | 'present' | 'absent' | 'unused';

interface KeyboardProps {
  onKeyPress: (key: string) => void;
  keyStatuses: Record<string, KeyStatus>;
}

export function Keyboard({ onKeyPress, keyStatuses }: KeyboardProps) {
  return (
    <div className="w-full max-w-lg mx-auto flex flex-col gap-2 p-2">
      {KEYS.map((row, i) => (
        <div key={i} className="flex justify-center gap-1 sm:gap-2">
          {row.map((key) => {
            const status = keyStatuses[key] || 'unused';
            let bgClass = 'bg-[#222] border-[#333] text-[var(--color-text-primary)] hover:bg-[#333]';
            if (status === 'correct') bgClass = 'bg-[var(--color-accent-green)] border-[#22c55e] text-[#052e16]';
            else if (status === 'present') bgClass = 'bg-[var(--color-accent-yellow)] border-[#eab308] text-[#422006]';
            else if (status === 'absent') bgClass = 'bg-transparent opacity-40 border-[#333] text-[var(--color-text-primary)]';

            const isSpecial = key === 'ENTER' || key === 'BACKSPACE';

            return (
              <button
                key={key}
                onClick={() => onKeyPress(key)}
                className={`
                  ${bgClass} border
                  ${isSpecial ? 'px-2 sm:px-4 text-[11px] bg-[#111]' : 'w-8 sm:w-10 text-[14px]'}
                  h-12 sm:h-14 rounded font-bold uppercase transition-colors select-none
                `}
              >
                {key === 'BACKSPACE' ? '⌫' : key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
