import React, { useState, useEffect, useRef } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, limit, updateDoc, doc, arrayUnion, getDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { showToast } from './Toast';
import { getRandomWord } from '../words';

export function GlobalChat({ onBack, onJoinMatch }: { onBack: () => void, onJoinMatch: (id: string) => void }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState(auth.currentUser);
  const [friends, setFriends] = useState<any[]>([]);
  const [showFriends, setShowFriends] = useState(false);
  const [rounds, setRounds] = useState(1);
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    const unsubAuth = auth.onAuthStateChanged(async (u) => {
      setUser(u);
      if (u) {
        const userRef = doc(db, 'users', u.uid);
        const unsubUser = onSnapshot(userRef, (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            setUserProfile(data);
            setFriends(data.friends || []);
          }
        }, (err) => handleFirestoreError(err, OperationType.GET, `users/${u.uid}`));
        return () => {
          unsubUser();
        };
      }
    });
    return unsubAuth;
  }, []);

  // Listen to friends' online status
  const [friendsStatus, setFriendsStatus] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (friends.length === 0) return;
    const unsubs = friends.map(f => {
      return onSnapshot(doc(db, 'users', f.uid), (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          // Heuristic for online: marked as online AND active in last 60s
          const isActive = data.isOnline && (new Date().getTime() - new Date(data.lastActive).getTime() < 60000);
          setFriendsStatus(prev => ({ ...prev, [f.uid]: isActive }));
        }
      });
    });
    return () => unsubs.forEach(u => u());
  }, [friends]);

  useEffect(() => {
    if (!user) {
      setMessages([]); // Or keep them, but won't be able to listen without user
      return;
    }
    const q = query(
      collection(db, 'global_chat'), 
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(d => ({ id: d.id, ...d.data() })).reverse();
      setMessages(msgs);
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'global_chat');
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

  const addFriend = async (friendUid: string, friendName: string) => {
    if (!user || friendUid === user.uid) return;
    try {
      const newFriend = { uid: friendUid, name: friendName };
      await updateDoc(doc(db, 'users', user.uid), {
        friends: arrayUnion(newFriend)
      });
      setFriends(prev => [...prev.filter(f => f.uid !== friendUid), newFriend]);
      showToast(`Đã thêm ${friendName} vào bạn bè!`);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const acceptChallenge = async (matchId: string) => {
    if (!user || !matchId) return;
    try {
      await updateDoc(doc(db, 'matches', matchId), {
        status: 'playing',
        player2: user.uid,
        player2Name: user.displayName || 'Player 2'
      });
      onJoinMatch(matchId);
    } catch (e: any) {
      handleFirestoreError(e, OperationType.UPDATE, `matches/${matchId}`);
    }
  };

  const send = async () => {
    if (!text.trim() || !user) return;
    if (userProfile?.isBanned) {
      showToast('Bạn đã bị cấm khỏi chat toàn cầu do vi phạm nội quy!');
      return;
    }
    const msgText = text.trim();

    if (msgText.toLowerCase().startsWith('/pvp ')) {
      const parts = msgText.substring(5).trim().split(' ');
      const targetName = parts[0];
      const matchRounds = parseInt(parts[1]) || 1;
      
      if (!targetName) return;

      try {
        const matchRef = await addDoc(collection(db, 'matches'), {
          createdAt: serverTimestamp(),
          status: 'waiting',
          player1: user.uid,
          player1Name: user.displayName || 'Player',
          targetWord: getRandomWord(),
          player1Guesses: [],
          player2Guesses: [],
          numRounds: Math.min(Math.max(1, matchRounds), 10),
          p1Wins: 0,
          p2Wins: 0,
          roundsPlayed: 0,
          isSpectatable: true
        });

        await addDoc(collection(db, 'global_chat'), {
          type: 'pvp_challenge',
          text: `Đã gửi lời thách xắn PvP tới [${targetName}] (${matchRounds} ván)!`,
          targetName: targetName,
          matchId: matchRef.id,
          senderUid: user.uid,
          senderName: user.displayName || 'Player',
          senderAvatar: user.photoURL || '',
          numRounds: matchRounds,
          createdAt: serverTimestamp()
        });
        setText('');
        onJoinMatch(matchRef.id);
      } catch(e) {
        handleFirestoreError(e, OperationType.CREATE, 'matches or global_chat');
      }
      return;
    }

    try {
      // Simple Auto-Moderation
      const toxicWords = ['toxic', 'spam', 'chửi', 'admin ngu', 'game rác'];
      const isToxic = toxicWords.some(w => msgText.toLowerCase().includes(w));
      
      if (isToxic) {
        const newViolations = (userProfile?.violationsCount || 0) + 1;
        const updates: any = { violationsCount: newViolations };
        if (newViolations >= 3) {
          updates.isBanned = true;
          showToast('BẠN ĐÃ BỊ BAN VÌ VI PHẠM NỘI QUY QUÁ NHIỀU LẦN!');
        } else {
          showToast(`CẢNH BÁO: Không được toxic/spam! (${newViolations}/3)`);
        }
        await updateDoc(doc(db, 'users', user.uid), updates);
        if (updates.isBanned) return;
      }

      await addDoc(collection(db, 'global_chat'), {
        type: 'text',
        text: msgText.slice(0, 200),
        senderUid: user.uid,
        senderName: user.displayName || 'Player',
        senderAvatar: user.photoURL || '',
        createdAt: serverTimestamp()
      });
      setText('');
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'global_chat');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full h-full p-4 relative z-20 mc-font overflow-hidden">
      <div className="w-full max-w-2xl bg-[#C6C6C6] border-[#555555] border-t-[#FFFFFF] border-l-[#FFFFFF] p-2 sm:p-4 flex flex-col h-full mc-block">
        <div className="flex justify-between items-center mb-2 shrink-0">
          <button onClick={onBack} className="mc-block mc-btn bg-[#FF5555] border-[#AA2222] border-t-[#FFAAAA] border-l-[#FFAAAA] px-3 py-1 text-black font-bold text-lg">
            BACK
          </button>
          
          <div className="flex flex-col items-center">
            <div className="text-2xl sm:text-3xl font-bold tracking-widest text-[#FF5555] animate-pulse" style={{textShadow: '2px 2px 0 #000'}}>
              COMMUNITY CHAT
            </div>
            <div className="text-[10px] text-white font-bold bg-[#AA0000] px-2 rounded-full border border-black -mt-1 shadow-md">LIVE</div>
          </div>
          
          {user && (
            <button onClick={() => setShowFriends(!showFriends)} className="mc-block mc-btn bg-[#55FFFF] border-[#22AAAA] border-t-[#AAFFFF] border-l-[#AAFFFF] px-3 py-1 text-black font-bold text-lg">
              BẠN BÈ ({friends.length})
            </button>
          )}
        </div>
        
        <div className="text-sm font-bold text-[#0000AA] bg-[#FFFFAA] border-2 border-[#AAAA22] p-2 mb-4 shrink-0 text-center flex flex-col gap-1">
          <div>TIP: Lệnh <span className="bg-black text-white px-1">/pvp [tên] [số ván]</span> để gạ solo. Nhấp avatar để kết bạn!</div>
          <div className="text-[#AA0000] uppercase text-[10px]">LUẬT: Không spam, không toxic. Phạm lỗi quá nhiều sẽ bị BAN VĨNH VIỄN.</div>
        </div>

        {showFriends && (
          <div className="bg-[#E6E6E6] border-4 border-[#888888] mb-4 p-2 max-h-40 overflow-y-auto shrink-0 shadow-inner">
             <h3 className="font-bold text-black border-b-2 border-[#888888] pb-1 mb-2">DANH SÁCH BẠN BÈ:</h3>
             {friends.length === 0 && <p className="text-[#888888] italic">Chưa có bạn bè nào.</p>}
             {friends.map(f => (
                <div key={f.uid} className="flex justify-between items-center bg-[#CCCCCC] p-1 mb-1 border border-[#888888]">
                   <div className="flex items-center gap-2">
                     <div className={`w-3 h-3 rounded-full border border-black ${friendsStatus[f.uid] ? 'bg-[#55FF55]' : 'bg-[#888888]'}`} />
                     <span className="font-bold text-black">{f.name}</span>
                   </div>
                   <button onClick={() => setText(`/pvp ${f.name} 3`)} className="bg-[#FF5555] text-white px-2 text-xs font-bold py-1 mc-block mc-btn">THÁCH ĐẤU</button>
                </div>
             ))}
          </div>
        )}

        <div className="flex-1 bg-[#333333] border-[#111111] border-t-[#555555] border-l-[#555555] p-3 overflow-y-auto flex flex-col gap-3 min-h-0 mc-block">
           {messages.length === 0 && (
             <div className="text-center text-[#AAAAAA] italic my-auto">Chưa có tin nhắn...</div>
           )}
           {messages.map((m, idx) => {
             const isMe = m.senderUid === user?.uid;
             
             if (m.type === 'pvp_challenge') {
               const isTarget = user?.displayName === m.targetName;
               return (
                 <div key={m.id || idx} className="my-2 bg-[#FFFF55] border-2 border-[#AAAA22] text-black p-3 mc-block text-center mx-auto w-[90%] flex flex-col items-center">
                    <div className="text-xl font-bold mb-2">
                       <span className="text-[#0000AA]">{m.senderName}</span> ĐÃ THÁCH ĐẤU <span className="text-[#AA0000]">{m.targetName}</span> ({m.numRounds || 1} ván)!
                    </div>
                    <div className="flex gap-2">
                     {isTarget && (
                       <button onClick={() => acceptChallenge(m.matchId)} className="mc-block mc-btn bg-[#55FF55] border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA] px-4 py-2 font-bold text-xl drop-shadow-md">
                           CHẤP NHẬN SOLO
                       </button>
                     )}
                     <button onClick={() => onJoinMatch(m.matchId)} className="mc-block mc-btn bg-[#55FFFF] border-[#22AAAA] border-t-[#AAFFFF] border-l-[#AAFFFF] px-4 py-2 font-bold text-xl drop-shadow-md">
                         XEM TRẬN ĐẤU
                     </button>
                    </div>
                 </div>
               );
             }

             return (
               <div key={m.id || idx} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''} group`}>
                  <div className="relative shrink-0 cursor-pointer" onClick={() => addFriend(m.senderUid, m.senderName)}>
                    <img 
                      src={m.senderAvatar || 'https://api.dicebear.com/9.x/pixel-art/svg?seed=placeholder'} 
                      alt="avatar" 
                      className="w-8 h-8 sm:w-10 sm:h-10 bg-[#222] mc-block border-[#111] border-t-[#555] border-l-[#555]"
                      referrerPolicy="no-referrer"
                    />
                    {!isMe && <div className="absolute top-0 right-0 transform translate-x-full -translate-y-1/2 opacity-0 group-hover:opacity-100 bg-[#55FFFF] text-black text-xs px-1 border border-black font-bold whitespace-nowrap z-30 transition-opacity">
                      + BẠN BÈ
                    </div>}
                  </div>
                  
                  <div className={`max-w-[75%] px-3 py-2 text-lg mc-block ${isMe ? 'bg-[#55FF55] border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA] text-black text-right' : 'bg-[#E6E6E6] border-[#888888] border-t-[#FFFFFF] border-l-[#FFFFFF] text-black text-left'}`}>
                     {!isMe && <div className="text-sm font-bold text-[#0000AA] mb-1 truncate">{m.senderName}</div>}
                     <div className="break-words font-semibold leading-tight">{m.text}</div>
                  </div>
               </div>
             );
           })}
           <div ref={bottomRef} />
        </div>

        <div className="mt-4 shrink-0">
          {!user ? (
            <button 
              onClick={login}
              className="mc-block mc-btn bg-[#55FF55] border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA] text-black py-3 px-4 w-full font-bold text-xl"
            >
              ĐĂNG NHẬP ĐỂ CHAT
            </button>
          ) : (
            <div className="flex gap-2">
               <input 
                 value={text}
                 onChange={e => setText(e.target.value)}
                 onKeyDown={e => {
                    if (e.key === 'Enter') {
                       e.preventDefault();
                       send();
                    }
                 }}
                 maxLength={150}
                 placeholder="Nhập tin nhắn... Lệnh /pvp [tên]"
                 className="flex-1 bg-[#FFFFFF] border-4 border-[#888888] px-3 py-2 text-black text-lg sm:text-xl font-bold outline-none focus:border-[#55FF55]"
               />
               <button 
                 onClick={send}
                 disabled={!text.trim()}
                 className="mc-block mc-btn bg-[#55FFFF] border-[#22AAAA] border-t-[#AAFFFF] border-l-[#AAFFFF] text-black px-4 sm:px-6 py-2 font-bold text-lg sm:text-xl disabled:opacity-50"
               >
                 GỬI
               </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
