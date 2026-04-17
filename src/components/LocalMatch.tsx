import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { getRandomWord, WORDS } from '../words';
import { showToast } from './Toast';
import { MCGameBoard, MCKeyboard, computeKeyboardColors, computeGuessColors } from './MCComponents';
import { recordWin, recordLoss, loadStats, GameStats } from '../utils/stats';
import { StatsModal } from './StatsModal';
import { audioManager } from '../utils/audio';
import { StressVignette } from './StressVignette';

interface LocalMatchProps {
  onBack: () => void;
  hardmode: boolean;
  timeAttack: boolean;
  wordLength: number;
  customWords?: string[];
}

export function LocalMatch({ onBack, hardmode, timeAttack, wordLength, customWords }: LocalMatchProps) {
  const [targetWord, setTargetWord] = useState('');
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [obscuredIndices, setObscuredIndices] = useState<number[]>([]);
  const [dynamicKeyboardColors, setDynamicKeyboardColors] = useState<Record<string, string>>({});
  const [showStats, setShowStats] = useState(false);
  const [stats, setStats] = useState<GameStats | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);

  const MAX_GUESSES = 6;

  const initGame = useCallback(() => {
    if (customWords && customWords.length > 0) {
      const filtered = customWords.filter(w => w.length === wordLength);
      const list = filtered.length > 0 ? filtered : customWords;
      setTargetWord(list[Math.floor(Math.random() * list.length)]);
    } else {
      setTargetWord(getRandomWord(wordLength));
    }
    
    setGuesses([]);
    setCurrentGuess('');
    setGameStatus('playing');
    setObscuredIndices([]);
    setDynamicKeyboardColors({});
    setShowStats(false);
    if (timeAttack) {
      if (wordLength === 4) setTimeLeft(45);
      else if (wordLength === 5) setTimeLeft(60);
      else if (wordLength === 6) setTimeLeft(90);
      else setTimeLeft(60);
    }
  }, [wordLength, timeAttack]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  useEffect(() => {
    let interval: any = null;
    if (timeAttack && gameStatus === 'playing') {
      interval = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setGameStatus('lost');
            recordLoss();
            setStats(loadStats());
            audioManager.playLoss();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timeAttack, gameStatus]);

  // Hardmode gray key disappearance
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (!hardmode || gameStatus !== 'playing') return;
    const interval = setInterval(() => {
      setDynamicKeyboardColors(prev => {
        const grays = Object.keys(prev).filter(k => prev[k] === 'gray');
        if (grays.length > 0) {
          const randomKey = grays[Math.floor(Math.random() * grays.length)];
          const next = { ...prev };
          delete next[randomKey]; 
          
          setShake(true);
          setTimeout(() => setShake(false), 500);

          return next;
        }
        return prev;
      });
    }, 4000);
    return () => clearInterval(interval);
  }, [hardmode, gameStatus]);

  const onKeyPress = useCallback((key: string) => {
    if (gameStatus !== 'playing') return;
    audioManager.playKeyPress();

    if (key === 'BACK' || key === 'BACKSPACE') {
      setCurrentGuess((prev) => prev.slice(0, -1));
      setObscuredIndices(prev => prev.filter(i => i !== currentGuess.length - 1));
      return;
    }

    if (key === 'ENTER') {
      if (currentGuess.length !== wordLength) {
        showToast('CHƯA ĐỦ CHỮ CÁI!');
        return;
      }
      
      const newGuesses = [...guesses, currentGuess];
      setGuesses(newGuesses);
      setCurrentGuess('');
      setObscuredIndices([]);

      const computedColors = computeKeyboardColors(newGuesses, targetWord);
      setDynamicKeyboardColors(computedColors);

      if (currentGuess === targetWord) {
        setGameStatus('won');
        recordWin(newGuesses.length);
        setStats(loadStats());
        audioManager.playWin();
      } else if (newGuesses.length >= MAX_GUESSES) {
        setGameStatus('lost');
        recordLoss();
        setStats(loadStats());
        audioManager.playLoss();
      } else {
        // Check if at least one letter was correct (green) or present (yellow)
        const colors = computeGuessColors(currentGuess, targetWord);
        const isSomeCorrect = colors.some(c => c === 'green' || c === 'yellow');
        if (isSomeCorrect) {
          audioManager.playCorrectGuess();
        } else {
          audioManager.playIncorrectGuess();
        }
      }
      return;
    }

    if (currentGuess.length < wordLength && /^[A-Z]$/.test(key)) {
      const newLen = currentGuess.length;
      setCurrentGuess((prev) => prev + key);
      
      if (hardmode && Math.random() < 0.3) {
         setObscuredIndices(prev => [...prev, newLen]);
      }
    }
  }, [currentGuess, gameStatus, wordLength, hardmode, guesses, targetWord]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      if (key === 'ENTER' || key === 'BACKSPACE' || /^[A-Z]$/.test(key)) {
        onKeyPress(key);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onKeyPress]);

  return (
    <div className={`flex flex-col h-full w-full mx-auto relative pt-4 z-20 transition-colors duration-1000 mc-font ${shake ? 'animate-shake' : ''}`} style={{ userSelect: 'none' }}>
      
      {gameStatus === 'playing' && (
        <StressVignette 
          intensity={
            timeAttack 
              ? Math.max(0, 1 - (timeLeft / (wordLength === 4 ? 45 : wordLength === 5 ? 60 : 90)))
              : Math.max(0, (guesses.length) / MAX_GUESSES)
          } 
        />
      )}

      {/* Header */}
      <div className="w-full flex justify-between items-center px-4 mb-2 z-20 shrink-0 h-[60px]">
        <button onClick={onBack} className="mc-block mc-btn bg-[#FF5555] border-[#AA2222] border-t-[#FFAAAA] border-l-[#FFAAAA] px-3 py-1 text-black font-bold text-[16px] sm:text-lg">
          QUAY LẠI
        </button>
        <div className="flex gap-4 items-center">
          {timeAttack && (
            <div className={`text-2xl font-bold ${timeLeft <= 10 ? 'text-[#FF5555] animate-pulse' : 'text-white'}`} style={{textShadow: '2px 2px 0 #000'}}>
              ⏱ {timeLeft}s
            </div>
          )}
          <div className={`text-xl sm:text-3xl font-bold tracking-widest ${hardmode ? 'text-[#FF5555]' : 'text-white'}`} style={{textShadow: '2px 2px 0 #000'}}>
            CRAFTDLE {hardmode && '☠️'}
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 w-full max-w-lg mx-auto flex flex-col items-center pb-2">
         <MCGameBoard 
           guesses={guesses} 
           currentGuess={currentGuess} 
           targetWord={targetWord} 
           maxGuesses={MAX_GUESSES} 
           wordLength={wordLength}
           obscuredIndices={obscuredIndices}
         />

        {gameStatus === 'playing' ? (
          <MCKeyboard onKeyPress={onKeyPress} keyboardColors={dynamicKeyboardColors} />
        ) : (
          <AnimatePresence>
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className={`mc-block bg-[#C6C6C6] border-[#555555] border-t-[#FFFFFF] border-l-[#FFFFFF] p-6 max-w-sm w-[90%] text-center flex flex-col items-center gap-4 mb-8 mx-auto z-50 mt-auto relative`}
            >
              {gameStatus === 'won' && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden rounded">
                  {Array.from({ length: 20 }).map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ left: '50%', top: '50%', scale: 0 }}
                      animate={{ 
                        left: `${Math.random() * 100}%`,
                        top: `${Math.random() * 100}%`,
                        scale: [0, 1.5, 0],
                        rotate: [0, 180, 360]
                      }}
                      transition={{ 
                        duration: 1 + Math.random(),
                        repeat: Infinity,
                        delay: Math.random() * 0.5
                      }}
                      className="absolute w-4 h-4 bg-[#FFFF55] border-2 border-[#AA5500]"
                      style={{ clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' }}
                    />
                  ))}
                </div>
              )}

              <motion.h2 
                animate={gameStatus === 'won' ? {
                  scale: [1, 1.2, 1],
                  rotate: [-2, 2, -2]
                } : {
                  x: [0, -5, 5, -5, 5, 0]
                }}
                transition={{ repeat: Infinity, duration: 0.5 }}
                className={`text-3xl sm:text-4xl font-bold ${gameStatus === 'won' ? 'text-[#00AA00]' : 'text-[#AA0000]'}`}
              >
                {gameStatus === 'won' ? 'CHIẾN THẮNG!' : 'THẤT BẠI!'}
              </motion.h2>

              <p className="text-xl sm:text-2xl text-black">
                Từ đúng là: <span className="font-bold text-[#AA0000]">{targetWord}</span>
              </p>

              {gameStatus === 'lost' && (
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  className="h-1 bg-[#AA0000] mb-2"
                />
              )}

              <div className="flex flex-col w-full gap-2 mt-2">
                <button 
                  onClick={initGame}
                  className="mc-block mc-btn bg-[#55FF55] text-black border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA] px-6 py-3 text-2xl font-bold w-full"
                >
                  {gameStatus === 'won' ? 'CHƠI TIẾP' : 'THỬ LẠI'}
                </button>
                <button 
                  onClick={() => setShowStats(true)}
                  className="mc-block mc-btn bg-[#888888] text-black border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC] px-6 py-2 text-xl font-bold w-full"
                >
                  XEM THỐNG KÊ
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {showStats && stats && <StatsModal stats={stats} onClose={() => setShowStats(false)} />}
    </div>
  );
}