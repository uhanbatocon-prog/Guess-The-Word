import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { MCGameBoard, MCKeyboard, computeKeyboardColors, computeGuessColors } from './MCComponents';
import { ChatBox } from './ChatBox';
import { WORDS, getRandomWord } from '../words';
import { showToast } from './Toast';
import { audioManager } from '../utils/audio';
import { StressVignette } from './StressVignette';

interface MatchData {
  status: 'waiting' | 'playing' | 'finished';
  player1: string;
  player2?: string;
  player1Name: string;
  player2Name?: string;
  targetWord: string;
  player1Guesses: string[];
  player2Guesses: string[];
  winner?: string;
  numRounds?: number;
  p1Wins?: number;
  p2Wins?: number;
  roundsPlayed?: number;
  isSpectatable?: boolean;
}

export function OnlineMatch({ matchId, onBack }: { matchId: string, onBack: () => void }) {
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [currentGuess, setCurrentGuess] = useState('');
  const user = auth.currentUser;

  const isPlayer1 = matchData?.player1 === user?.uid;
  const isPlayer2 = matchData?.player2 === user?.uid;
  const isSpectator = !isPlayer1 && !isPlayer2;
  
  const myGuesses = matchData ? (isPlayer2 ? matchData.player2Guesses : matchData.player1Guesses) : [];
  const oppGuesses = matchData ? (isPlayer2 ? matchData.player1Guesses : matchData.player2Guesses) : [];
  
  const myName = matchData ? (isPlayer2 ? matchData.player2Name : matchData.player1Name) : '';
  const oppName = matchData ? (isPlayer2 ? matchData.player1Name : matchData.player2Name) : '';

  const MAX_GUESSES = 6;
  const wordLength = matchData?.targetWord?.length || 5;

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'matches', matchId), (d) => {
      if (d.exists()) {
        const data = d.data() as MatchData;
        
        // Play win/loss sound if status just changed to finished
        if (data.status === 'finished' && matchData?.status !== 'finished') {
          if (data.winner === user?.uid) {
            audioManager.playWin();
          } else if (data.winner) {
            audioManager.playLoss();
          } else if (data.roundsPlayed === data.numRounds) {
            // End of game but no winner (tie)
            audioManager.playLoss(); // or a tie sound?
          }
        }

        setMatchData(data);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `matches/${matchId}`);
    });
    return unsub;
  }, [matchId]);

  const nextRound = async () => {
    if (!matchData || !isPlayer1) return; // Only P1 initiates next round to avoid race
    try {
      await updateDoc(doc(db, 'matches', matchId), {
        status: 'playing',
        targetWord: getRandomWord(), // You could use varied length here
        player1Guesses: [],
        player2Guesses: [],
        winner: null,
      });
      setCurrentGuess('');
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `matches/${matchId}`);
    }
  };

  const updateGuesses = async (newGuesses: string[]) => {
    if (!matchData || !user || isSpectator) return;
    const field = isPlayer1 ? 'player1Guesses' : 'player2Guesses';
    const updates: any = { [field]: newGuesses };
    
    if (newGuesses[newGuesses.length - 1] === matchData.targetWord) {
      if (!matchData.winner) {
        updates.winner = user.uid;
        const newWins = isPlayer1 ? (matchData.p1Wins || 0) + 1 : (matchData.p2Wins || 0) + 1;
        const newRoundsPlayed = (matchData.roundsPlayed || 0) + 1;
        
        updates.roundsPlayed = newRoundsPlayed;
        if (isPlayer1) updates.p1Wins = newWins; else updates.p2Wins = newWins;

        if (newRoundsPlayed >= (matchData.numRounds || 1)) {
          updates.status = 'finished';
        } else {
          // In multi-round, "winner" for current round might prevent others from guessing,
          // but we want to show the "You won round" screen.
          // Let's use status 'finished' and handle "Next Round" button.
          updates.status = 'finished'; 
        }
      }
    } else if (newGuesses.length >= MAX_GUESSES) {
      const oppLen = oppGuesses?.length || 0;
      if (oppLen >= MAX_GUESSES) {
        const newRoundsPlayed = (matchData.roundsPlayed || 0) + 1;
        updates.roundsPlayed = newRoundsPlayed;
        if (newRoundsPlayed >= (matchData.numRounds || 1)) {
          updates.status = 'finished';
        } else {
          updates.status = 'finished';
        }
      }
      const colors = computeGuessColors(newGuesses[newGuesses.length-1], matchData.targetWord);
      const isSomeCorrect = colors.some(c => c === 'green' || c === 'yellow');
      if (isSomeCorrect) {
        audioManager.playCorrectGuess();
      } else {
        audioManager.playIncorrectGuess();
      }
    }

    try {
      await updateDoc(doc(db, 'matches', matchId), updates);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `matches/${matchId}`);
    }
  };

  const onKeyPress = (key: string) => {
    if (!matchData || isSpectator) return;
    if (matchData.status !== 'playing') return;
    if (matchData.winner) return;

    audioManager.playKeyPress();

    if (key === 'BACKSPACE') {
      setCurrentGuess((prev) => prev.slice(0, -1));
    } else if (key === 'ENTER') {
      if (currentGuess.length !== wordLength) {
        showToast(`VUI LÒNG NHẬP ĐỦ ${wordLength} CHỮ CÁI!`);
        return;
      }
      
      const newGuesses = [...myGuesses, currentGuess];
      setCurrentGuess('');
      updateGuesses(newGuesses);
    } else if (currentGuess.length < wordLength) {
      setCurrentGuess((prev) => prev + key);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!matchData) return;
      const key = e.key.toUpperCase();
      if (key === 'ENTER' || key === 'BACKSPACE') {
        onKeyPress(key);
      } else if (/^[A-Z]$/.test(key)) {
        onKeyPress(key);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentGuess, matchData, myGuesses]);

  if (!matchData || !user) return <div className="p-4 text-center">Đang tải...</div>;

  // Compute key statuses
  const keyStatuses = computeKeyboardColors(myGuesses, matchData.targetWord);

  return (
    <div className="flex flex-col h-full w-full max-w-lg mx-auto relative pt-4 z-20 mc-font overflow-hidden">
      {matchData.status === 'playing' && !isSpectator && (
        <StressVignette 
          intensity={Math.max(0, (isPlayer1 ? matchData.player1Guesses.length : matchData.player2Guesses.length) / MAX_GUESSES)} 
        />
      )}
      <div className="flex justify-between items-center px-4 mb-4 z-20">
        <button onClick={onBack} className="mc-block mc-btn bg-[#FF5555] border-[#AA2222] border-t-[#FFAAAA] border-l-[#FFAAAA] px-3 py-1 text-black font-bold text-lg">
          QUAY LẠI
        </button>
        <div className="font-bold text-3xl tracking-widest text-[#FF5555]" style={{textShadow: '2px 2px 0 #000'}}>
           GUESS WORD
        </div>
        <div className="flex gap-4 sm:gap-8 items-center">
          {matchData.numRounds && matchData.numRounds > 1 && (
            <div className="text-white font-bold bg-[#333] px-2 py-1 mc-block border-[#111]">
              VÁN {Math.min(matchData.roundsPlayed + 1, matchData.numRounds)}/{matchData.numRounds} | {matchData.p1Wins} - {matchData.p2Wins}
            </div>
          )}
          <div className="mc-block bg-[#888888] border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC] px-3 py-1 text-black text-sm flex items-center gap-2 font-bold">
            <div className="w-2 h-2 rounded-full bg-[#55FF55] border border-black shadow-[0_0_5px_rgba(85,255,85,0.8)]" />
            <span className="text-[16px]">VS {isSpectator ? matchData.player1Name + ' vs ' + (matchData.player2Name || '...') : (oppName || '...')}</span>
          </div>
        </div>
      </div>

      {matchData.status === 'waiting' && (
        <div className="absolute inset-0 z-30 bg-black/80 flex flex-col items-center justify-center p-4">
          <h2 className="text-4xl font-bold mb-2 animate-pulse text-white">Đang chờ đối thủ...</h2>
          <p className="text-[#AAAAAA] mb-6 text-xl text-center max-w-xs">Gửi mã phòng này cho bạn bè:</p>
          
          <div className="mc-block bg-[#333333] border-[#111111] border-t-[#555555] border-l-[#555555] p-4 mb-8 flex flex-col items-center w-full max-w-xs">
            <span className="text-xl text-[#AAAAAA] mb-2">Mã ID Phòng</span>
            <div className="flex items-center gap-3 w-full justify-between">
              <span className="text-2xl text-[#55FF55] truncate">{matchId}</span>
              <button 
                onClick={() => navigator.clipboard.writeText(matchId)}
                className="mc-block mc-btn bg-[#888888] border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC] px-3 py-1 text-black font-bold text-xl"
              >
                Copy
              </button>
            </div>
          </div>

          <button onClick={onBack} className="mc-block mc-btn bg-[#FF5555] border-[#AA2222] border-t-[#FFAAAA] border-l-[#FFAAAA] px-8 py-2 text-black font-bold text-2xl">Hủy & Quay Lại</button>
        </div>
      )}

      <AnimatePresence>
        {matchData.status === 'finished' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 bg-black/80 flex flex-col items-center justify-center p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.5, y: 100 }}
              animate={{ scale: 1, y: 0 }}
              className="flex flex-col items-center"
            >
              <motion.h2 
                animate={matchData.winner === user.uid ? {
                  scale: [1, 1.1, 1],
                  rotate: [-3, 3, -3],
                } : {
                  y: [0, -5, 0],
                }}
                transition={{ repeat: Infinity, duration: 1 }}
                className="text-5xl sm:text-7xl font-bold mb-4 text-white text-center" 
                style={{textShadow: '4px 4px 0 #000'}}
              >
                {matchData.winner === user.uid ? '🎉 BẠN THẮNG 🎉' : 
                 matchData.winner ? `💀 ${matchData.winner === matchData.player1 ? matchData.player1Name : matchData.player2Name} THẮNG 💀` : 
                 '💀 HÒA NHAU 💀'}
              </motion.h2>

              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-center"
              >
                <p className="mb-6 text-3xl text-white">Từ khóa: <strong className="text-[#55FF55]">{matchData.targetWord}</strong></p>
                
                {matchData.numRounds && matchData.roundsPlayed < matchData.numRounds ? (
                  <div className="flex flex-col items-center gap-4">
                    <p className="text-xl text-[#AAAAAA]">Tỉ số: {matchData.p1Wins} - {matchData.p2Wins}</p>
                    {isPlayer1 && (
                      <button onClick={nextRound} className="mc-block mc-btn bg-[#55FF55] border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA] px-8 py-2 text-black font-bold text-2xl">VÁN TIẾP THEO</button>
                    )}
                    {!isPlayer1 && <p className="text-white italic animate-pulse">Đang chờ chủ phòng bắt đầu ván mới...</p>}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4">
                    {matchData.numRounds && matchData.numRounds > 1 && (
                      <p className="text-2xl text-white font-bold mb-4">
                         KẾT QUẢ CHUNG CUỘC: {matchData.p1Wins} - {matchData.p2Wins}
                      </p>
                    )}
                    <button onClick={onBack} className="mc-block mc-btn bg-[#888888] border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC] px-8 py-2 text-black font-bold text-2xl">Quay Lại Sảnh</button>
                  </div>
                )}
              </motion.div>
            </motion.div>

            {matchData.winner === user.uid && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {Array.from({ length: 30 }).map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ bottom: -20, left: `${Math.random() * 100}%` }}
                    animate={{ 
                      bottom: '120%', 
                      left: [`${Math.random() * 100}%`, `${Math.random() * 100}%`],
                      rotate: 360 
                    }}
                    transition={{ 
                      duration: 2 + Math.random() * 2, 
                      repeat: Infinity,
                      ease: "linear"
                    }}
                    className="absolute w-6 h-6 bg-[#55FF55] border-2 border-[#22AA22]"
                    style={{ 
                      clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
                      opacity: 0.6
                    }}
                  />
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {isSpectator && (
         <div className="absolute bottom-4 right-4 z-40 bg-[#FFFF55] border-2 border-[#AAAA22] text-black px-4 py-2 mc-block font-bold">
            ĐANG THEO DÕI
         </div>
      )}

      <div className="flex-1 min-h-0 flex flex-col w-full max-w-lg mx-auto pb-2">
          {isSpectator ? (
            <div className="flex-1 flex flex-col gap-4 overflow-y-auto px-4 py-2">
               <div className="mc-block bg-[#333] p-4 text-center">
                  <h3 className="text-white font-bold mb-2 underline">{matchData.player1Name}</h3>
                  <MCGameBoard guesses={matchData.player1Guesses} currentGuess="" targetWord={matchData.targetWord} maxGuesses={MAX_GUESSES} wordLength={wordLength} />
               </div>
               <div className="mc-block bg-[#333] p-4 text-center">
                  <h3 className="text-white font-bold mb-2 underline">{matchData.player2Name || '...'}</h3>
                  <MCGameBoard guesses={matchData.player2Guesses} currentGuess="" targetWord={matchData.targetWord} maxGuesses={MAX_GUESSES} wordLength={wordLength} />
               </div>
            </div>
          ) : (
            <MCGameBoard 
              guesses={myGuesses} 
              currentGuess={currentGuess} 
              targetWord={matchData.targetWord} 
              maxGuesses={MAX_GUESSES} 
              wordLength={wordLength}
            />
          )}
         <div className="px-4 shrink-0 h-32 sm:h-40 overflow-hidden flex flex-col">
             <ChatBox matchId={matchId} />
         </div>
      </div>

      <MCKeyboard onKeyPress={onKeyPress} keyboardColors={isSpectator ? {} : keyStatuses} />
    </div>
  );
}
