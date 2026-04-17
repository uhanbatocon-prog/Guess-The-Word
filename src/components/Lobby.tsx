import React, { useState, useEffect } from 'react';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { addDoc, collection, query, where, onSnapshot, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { getRandomWord } from '../words';
import { showToast } from './Toast';
import { UserProfile } from './UserProfile';

export function Lobby({ onJoinMatch, onBack }: { onJoinMatch: (matchId: string) => void, onBack: () => void }) {
  const [user, setUser] = useState(auth.currentUser);
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    const unsubAuth = auth.onAuthStateChanged((u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    if (!user) return;
    
    // Only fetch waiting matches
    const q = query(collection(db, 'matches'), where('status', '==', 'waiting'));
    const unsub = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setMatches(docs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'matches');
    });

    return unsub;
  }, [user]);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (e: any) {
      console.error(e);
      showToast('Đăng nhập thất bại: ' + e.message);
    }
  };

  const [joinId, setJoinId] = useState('');

  const createMatch = async () => {
    if (!user) return;
    try {
      const docRef = await addDoc(collection(db, 'matches'), {
        createdAt: serverTimestamp(),
        status: 'waiting',
        player1: user.uid,
        player1Name: user.displayName || 'Player 1',
        targetWord: getRandomWord(),
        player1Guesses: [],
        player2Guesses: [],
      });
      onJoinMatch(docRef.id);
    } catch (e: any) {
      handleFirestoreError(e, OperationType.CREATE, 'matches');
    }
  };

  const joinMatch = async (matchId: string) => {
    if (!user || !matchId) return;
    const cleanId = matchId.trim();
    try {
      await updateDoc(doc(db, 'matches', cleanId), {
        status: 'playing',
        player2: user.uid,
        player2Name: user.displayName || 'Player 2'
      });
      onJoinMatch(cleanId);
    } catch (e: any) {
      handleFirestoreError(e, OperationType.UPDATE, `matches/${cleanId}`);
    }
  };

  const quickJoin = async () => {
    if (matches.length > 0) {
      await joinMatch(matches[0].id);
    } else {
      await createMatch();
    }
  };

  if (loading) return <div className="text-center mt-20">Loading...</div>;

  if (showProfile) {
    return <UserProfile onBack={() => setShowProfile(false)} />;
  }

  return (
    <div className="flex flex-col items-center justify-center w-full h-full p-4 relative z-20 mc-font overflow-y-auto">
      <h1 className="text-4xl sm:text-6xl font-bold mb-8 text-[#FF5555] text-center w-full mt-4" style={{textShadow: '3px 3px 0 #000'}}>
        CRAFTDLE
      </h1>
      
      {!user ? (
        <div className="mc-block bg-[#C6C6C6] border-[#555555] border-t-[#FFFFFF] border-l-[#FFFFFF] p-6 w-full max-w-sm text-center mx-auto mb-auto">
          <p className="mb-6 text-black text-xl font-bold">YÊU CẦU ĐĂNG NHẬP</p>
          <button 
            onClick={login}
            className="mc-block mc-btn bg-[#55FF55] border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA] text-black py-3 px-4 w-full font-bold text-xl mb-4"
          >
            ĐĂNG NHẬP GOOGLE
          </button>
          <button onClick={onBack} className="mc-block mc-btn bg-[#888888] border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC] py-2 px-4 w-full text-black font-bold text-lg">HUỶ VÀ QUAY LẠI</button>
        </div>
      ) : (
        <div className="mc-block bg-[#C6C6C6] border-[#555555] border-t-[#FFFFFF] border-l-[#FFFFFF] p-4 sm:p-6 w-full max-w-sm mx-auto mb-auto">
          <div className="flex justify-between items-center mb-6 border-b-4 border-[#888888] pb-4">
            <div>
              <p className="text-black font-bold text-lg mb-1">NGƯỜI CHƠI:</p>
              <div className="flex items-center gap-2">
                <img 
                  src={user.photoURL || 'https://api.dicebear.com/9.x/pixel-art/svg?seed=placeholder'} 
                  alt="avatar" 
                  className="w-8 h-8 sm:w-10 sm:h-10 border-2 border-black bg-[#222]"
                  referrerPolicy="no-referrer"
                />
                <p className="font-bold text-xl text-[#0000AA] truncate max-w-[120px] sm:max-w-[150px]">{user.displayName || 'Khách'}</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={() => setShowProfile(true)} className="mc-block mc-btn bg-[#55FF55] border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA] text-black px-2 sm:px-4 py-1 font-bold text-sm sm:text-lg">HỒ SƠ</button>
              <button onClick={() => signOut(auth)} className="mc-block mc-btn bg-[#888888] border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC] text-black px-2 sm:px-4 py-1 font-bold text-sm sm:text-lg">THOÁT</button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mb-6">
            <button 
              onClick={quickJoin}
              className="mc-block mc-btn flex-1 bg-[#55FF55] border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA] text-black py-2 sm:py-3 font-bold text-lg sm:text-xl shadow-[2px_2px_0_0_#00AA00]"
            >
              TÌM NGẪU NHIÊN
            </button>
            <button 
              onClick={createMatch}
              className="mc-block mc-btn flex-1 bg-[#888888] border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC] text-black py-2 sm:py-3 font-bold text-lg sm:text-xl"
            >
              TẠO PHÒNG MỚI
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-6">
            <input 
              value={joinId}
              onChange={(e) => setJoinId(e.target.value)}
              placeholder="MÃ PHÒNG (ID)..." 
              className="flex-1 bg-[#FFFFFF] border-4 border-[#888888] px-3 py-2 text-black text-lg outline-none focus:border-[#55FF55]"
            />
            <button 
              onClick={() => joinMatch(joinId)}
              className="mc-block mc-btn bg-[#55FFFF] border-[#22AAAA] border-t-[#AAFFFF] border-l-[#AAFFFF] text-black px-4 py-2 sm:py-0 font-bold text-lg sm:text-xl"
            >
              VÀO NGAY
            </button>
          </div>

          <span className="text-black font-bold text-lg mb-2 block border-b-2 border-[#888888]">CÁC PHÒNG ĐANG CHỜ</span>
          <div className="flex flex-col gap-2 max-h-[150px] overflow-y-auto mb-4">
            {matches.length === 0 && <p className="text-[#333333] text-lg italic bg-[#AAAAAA] p-2 border-2 border-[#888888]">Không có phòng trống.</p>}
            {matches.map(m => (
              <div key={m.id} className="mc-block bg-[#888888] border-[#444444] border-t-[#CCCCCC] border-l-[#CCCCCC] p-2 flex justify-between items-center text-black">
                <span className="text-lg truncate max-w-[120px] sm:max-w-[150px]">Phòng của <strong className="text-[#0000AA]">{m.player1Name}</strong></span>
                {m.player1 === user.uid ? (
                  <button onClick={() => onJoinMatch(m.id)} className="mc-block mc-btn bg-[#55FFFF] border-[#22AAAA] border-t-[#AAFFFF] border-l-[#AAFFFF] px-3 py-1 font-bold text-lg text-black ml-2 whitespace-nowrap hidden sm:block">QUAY LẠI PHÒNG THỜI</button>
                ) : (
                  <button onClick={() => joinMatch(m.id)} className="mc-block mc-btn bg-[#55FF55] border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA] px-3 py-1 font-bold text-lg text-black ml-2 whitespace-nowrap">THAM GIA</button>
                )}
                {m.player1 === user.uid && <button onClick={() => onJoinMatch(m.id)} className="mc-block mc-btn bg-[#55FFFF] border-[#22AAAA] border-t-[#AAFFFF] border-l-[#AAFFFF] px-3 py-1 font-bold text-lg text-black ml-2 whitespace-nowrap sm:hidden">VÀO</button>}
              </div>
            ))}
          </div>

          <button onClick={onBack} className="mc-block mc-btn w-full bg-[#FF5555] border-[#AA2222] border-t-[#FFAAAA] border-l-[#FFAAAA] py-2 text-black font-bold text-xl mt-2">QUAY LẠI MENU CHÍNH</button>
        </div>
      )}
    </div>
  );
}
