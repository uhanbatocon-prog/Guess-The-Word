import React, { useState, useEffect } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db, auth } from './firebase';
import { LocalMatch } from './components/LocalMatch';
import { Lobby } from './components/Lobby';
import { OnlineMatch } from './components/OnlineMatch';
import { ToastContainer } from './components/Toast';
import { StatsModal } from './components/StatsModal';
import { GlobalChat } from './components/GlobalChat';
import { Leaderboards } from './components/Leaderboards';
import { WordListManager, CustomWordList } from './components/WordListManager';
import { loadStats, addPlayTime } from './utils/stats';

export default function App() {
  const [view, setView] = useState<'menu' | 'local_setup' | 'local_match' | 'lobby' | 'online' | 'global_chat' | 'leaderboards' | 'word_list_manager'>('menu');
  const [currentMatchId, setCurrentMatchId] = useState<string | null>(null);
  const [showStats, setShowStats] = useState(false);
  const [localSettings, setLocalSettings] = useState({
    wordLength: 5,
    hardmode: false,
    timeAttack: false
  });
  const [selectedCustomList, setSelectedCustomList] = useState<CustomWordList | null>(null);

  useEffect(() => {
    // Presence / Activity Tracking
    const user = auth.currentUser;
    if (user) {
      const updatePresence = async () => {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            isOnline: true,
            lastActive: new Date().toISOString()
          });
        } catch (err) {
          console.error('Error updating presence:', err);
        }
      };
      
      updatePresence();
      const interval = setInterval(updatePresence, 30000); // 30s
      return () => {
        clearInterval(interval);
        // We can't easily wait for a final update on unmount in generic React without more complex logic,
        // but 30s is a good compromise for "Online" status.
      };
    }
  }, []);

  useEffect(() => {
    // Add 60 seconds to play time every 60 seconds to avoid too many writes
    const interval = setInterval(() => {
      addPlayTime(60);
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden bg-[var(--color-bg-main)] text-[var(--color-text-primary)] font-sans relative mc-font">
      <ToastContainer />
      <div className="pointer-events-none fixed inset-0 z-10 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.4)_100%)]" />
      
      {view === 'menu' && (
        <div className="flex flex-col items-center justify-center h-full max-w-sm mx-auto p-4 gap-4 relative z-20">
          <div className="text-center mb-8">
            <h1 className="text-5xl sm:text-7xl font-bold text-[#FF5555] mb-2" style={{textShadow: '3px 3px 0 #000'}}>
              GUESS THE WORD
            </h1>
            <p className="text-xl text-white tracking-widest uppercase font-bold" style={{textShadow: '2px 2px 0 #000'}}>GAME MADE BY AI</p>
          </div>

          <div className="w-full mc-block bg-[#C6C6C6] border-[#555555] border-t-[#FFFFFF] border-l-[#FFFFFF] p-6 flex flex-col gap-4">
            <button 
              onClick={() => setView('local_setup')}
              className="mc-block mc-btn w-full bg-[#55FF55] border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA] py-3 text-black font-bold text-2xl"
            >
              CHƠI ĐƠN
            </button>
            
            <button 
              onClick={() => setView('lobby')}
              className="mc-block mc-btn w-full bg-[#55FFFF] border-[#22AAAA] border-t-[#AAFFFF] border-l-[#AAFFFF] py-3 text-black font-bold text-2xl mt-2"
            >
              ONLINE CHƠI MẠNG
            </button>

            <button 
              onClick={() => setView('global_chat')}
              className="mc-block mc-btn w-full bg-[#FFFF55] border-[#AAAA22] border-t-[#FFFFAA] border-l-[#FFFFAA] py-3 text-black font-bold text-2xl mt-2"
            >
              CHAT TOÀN CẦU
            </button>

            <button 
              onClick={() => setView('leaderboards')}
              className="mc-block mc-btn w-full bg-[#FFAA00] border-[#AA5500] border-t-[#FFCC55] border-l-[#FFCC55] py-3 text-black font-bold text-2xl mt-2"
            >
              BẢNG XẾP HẠNG
            </button>

            <button 
              onClick={() => setShowStats(true)}
              className="mc-block mc-btn w-full bg-[#888888] border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC] py-3 text-black font-bold text-2xl mt-2"
            >
              THỐNG KÊ (CÁ NHÂN)
            </button>
          </div>
        </div>
      )}

      {view === 'local_setup' && (
        <div className="flex flex-col items-center justify-center h-full w-full px-4 relative z-20 overflow-y-auto">
          <div className="mc-block bg-[#C6C6C6] border-[#555555] border-t-[#FFFFFF] border-l-[#FFFFFF] p-6 max-w-sm w-full text-black my-auto">
            <h2 className="text-4xl font-bold mb-6 text-center border-b-4 border-[#888888] pb-2">GAME SETUP</h2>
            
            <div className="mb-4">
              <label className="text-xl font-bold mb-2 block">WORD LENGTH:</label>
              <div className="flex gap-2">
                {[4, 5, 6].map(len => (
                  <button 
                    key={len}
                    onClick={() => setLocalSettings(p => ({ ...p, wordLength: len }))}
                    className={`flex-1 py-2 font-bold text-xl mc-block mc-btn transition-colors ${localSettings.wordLength === len ? 'bg-[#55FF55] border-[#22AA22]' : 'bg-[#888888] border-[#444444]'}`}
                  >
                    {len}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="text-xl font-bold mb-2 block flex justify-between items-center text-red-700">
                HARD MODE ☠️:
              </label>
              <div className="flex gap-2">
                 <button 
                  onClick={() => setLocalSettings(p => ({ ...p, hardmode: true }))}
                  className={`flex-1 py-2 font-bold text-xl md:text-2xl mc-block mc-btn ${localSettings.hardmode ? 'bg-[#55FF55] border-[#22AA22]' : 'bg-[#888888] border-[#444444]'}`}
                >
                  ON
                </button>
                <button 
                  onClick={() => setLocalSettings(p => ({ ...p, hardmode: false }))}
                  className={`flex-1 py-2 font-bold text-xl md:text-2xl mc-block mc-btn ${!localSettings.hardmode ? 'bg-[#FF5555] border-[#AA2222]' : 'bg-[#888888] border-[#444444]'}`}
                >
                  OFF
                </button>
              </div>
              <p className="text-[10px] sm:text-xs text-black/70 mt-1 italic leading-tight">
                * Keys disappear and some letters will be obscured periodically.
              </p>
            </div>

            <div className="mb-6">
              <label className="text-xl font-bold mb-2 block flex justify-between items-center">
                TIME ATTACK: 
              </label>
              <div className="flex gap-2">
                <button 
                  onClick={() => setLocalSettings(p => ({ ...p, timeAttack: true }))}
                  className={`flex-1 py-2 font-bold text-xl md:text-2xl mc-block mc-btn ${localSettings.timeAttack ? 'bg-[#55FF55] border-[#22AA22]' : 'bg-[#888888] border-[#444444]'}`}
                >
                  ON
                </button>
                <button 
                  onClick={() => setLocalSettings(p => ({ ...p, timeAttack: false }))}
                  className={`flex-1 py-2 font-bold text-xl md:text-2xl mc-block mc-btn ${!localSettings.timeAttack ? 'bg-[#FF5555] border-[#AA2222]' : 'bg-[#888888] border-[#444444]'}`}
                >
                  OFF
                </button>
              </div>
              <p className="text-[10px] sm:text-xs text-black/70 mt-1 italic">
                * Race against the clock! Time depends on word length.
              </p>
            </div>

            <div className="mb-6">
              <label className="text-xl font-bold mb-2 block flex justify-between items-center">
                WORD SOURCE: 
              </label>
              <div className="flex flex-col gap-2">
                <button 
                  onClick={() => setView('word_list_manager')}
                  className="w-full py-2 font-bold text-lg mc-block mc-btn bg-[#AAAAAA] border-[#666666] text-black flex items-center justify-center gap-2"
                >
                  <span className="truncate max-w-[150px]">{selectedCustomList ? selectedCustomList.name.toUpperCase() : 'DEFAULT DICTIONARY'}</span>
                  <span className="text-xs">⚙️</span>
                </button>
              </div>
            </div>

            <button 
              onClick={() => setView('local_match')}
              className="w-full bg-[#55FFFF] border-[#22AAAA] border-t-[#AAFFFF] border-l-[#AAFFFF] py-3 mc-block mc-btn font-bold text-2xl mb-2 text-black shadow-md"
            >
              START GAME
            </button>
            <button 
              onClick={() => setView('menu')}
              className="w-full bg-[#888888] border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC] py-2 mc-block mc-btn font-bold text-xl text-black"
            >
              BACK TO MENU
            </button>
          </div>
        </div>
      )}

      {view === 'word_list_manager' && (
        <WordListManager 
          onBack={() => setView('local_setup')} 
          onSelect={(list) => {
            setSelectedCustomList(list);
            setView('local_setup');
          }}
          selectedListId={selectedCustomList?.id || null}
        />
      )}

      {view === 'local_match' && (
        <LocalMatch 
          onBack={() => setView('menu')} 
          hardmode={localSettings.hardmode} 
          timeAttack={localSettings.timeAttack}
          wordLength={localSettings.wordLength}
          customWords={selectedCustomList?.words}
        />
      )}
      
      {view === 'lobby' && (
        <Lobby 
          onJoinMatch={(id) => {
            setCurrentMatchId(id);
            setView('online');
          }} 
          onBack={() => setView('menu')} 
        />
      )}

      {view === 'online' && currentMatchId && (
        <OnlineMatch matchId={currentMatchId} onBack={() => setView('lobby')} />
      )}

      {view === 'global_chat' && (
        <GlobalChat 
          onBack={() => setView('menu')} 
          onJoinMatch={(id) => {
            setCurrentMatchId(id);
            setView('online');
          }} 
        />
      )}

      {view === 'leaderboards' && (
        <Leaderboards onBack={() => setView('menu')} />
      )}

      {showStats && <StatsModal stats={loadStats()} onClose={() => setShowStats(false)} />}
    </div>
  );
}

