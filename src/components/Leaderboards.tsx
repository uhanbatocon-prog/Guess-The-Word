import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';

interface LeaderboardUser {
  id: string;
  displayName: string;
  photoURL: string;
  won: number;
  lost: number;
  level: number;
  playTime: number;
}

export function Leaderboards({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'level' | 'won' | 'lost' | 'time'>('level');
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLeaderboard() {
      setLoading(true);
      try {
        let orderField = 'level';
        if (activeTab === 'won') orderField = 'won';
        if (activeTab === 'lost') orderField = 'lost';
        if (activeTab === 'time') orderField = 'playTime';

        const q = query(collection(db, 'users'), orderBy(orderField, 'desc'), limit(50));
        const snap = await getDocs(q);
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as LeaderboardUser));
        setUsers(data);
      } catch (e) {
        handleFirestoreError(e, OperationType.LIST, 'users');
      }
      setLoading(false);
    }
    fetchLeaderboard();
  }, [activeTab]);

  return (
    <div className="flex flex-col items-center justify-center w-full h-full p-4 relative z-20 mc-font overflow-hidden">
      <div className="w-full max-w-2xl bg-[#C6C6C6] border-[#555555] border-t-[#FFFFFF] border-l-[#FFFFFF] p-2 sm:p-6 flex flex-col h-full mc-block">
        <div className="flex justify-between items-center mb-4 border-b-4 border-[#888888] pb-4 shrink-0">
          <button onClick={onBack} className="mc-block mc-btn bg-[#FF5555] border-[#AA2222] border-t-[#FFAAAA] border-l-[#FFAAAA] px-3 py-1 text-black font-bold text-lg">
            QUAY LẠI
          </button>
          <div className="text-2xl sm:text-4xl font-bold tracking-widest text-[#FF5555]" style={{textShadow: '2px 2px 0 #000'}}>
             BẢNG XẾP HẠNG
          </div>
        </div>

        <div className="flex gap-2 sm:gap-4 mb-4 shrink-0 overflow-x-auto pb-2 custom-scrollbar">
          <button onClick={() => setActiveTab('level')} className={`mc-block mc-btn px-4 py-2 font-bold text-sm sm:text-lg whitespace-nowrap ${activeTab === 'level' ? 'bg-[#55FF55]' : 'bg-[#888888]'}`}>TOP TRÌNH ĐỘ</button>
          <button onClick={() => setActiveTab('won')} className={`mc-block mc-btn px-4 py-2 font-bold text-sm sm:text-lg whitespace-nowrap ${activeTab === 'won' ? 'bg-[#55FF55]' : 'bg-[#888888]'}`}>TOP CHIẾN THẮNG</button>
          <button onClick={() => setActiveTab('lost')} className={`mc-block mc-btn px-4 py-2 font-bold text-sm sm:text-lg whitespace-nowrap ${activeTab === 'lost' ? 'bg-[#55FF55]' : 'bg-[#888888]'}`}>TOP THẤT BẠI</button>
          <button onClick={() => setActiveTab('time')} className={`mc-block mc-btn px-4 py-2 font-bold text-sm sm:text-lg whitespace-nowrap ${activeTab === 'time' ? 'bg-[#55FF55]' : 'bg-[#888888]'}`}>TOP THỜI GIAN</button>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#333333] border-[#111111] border-t-[#555555] border-l-[#555555] p-2 sm:p-4 flex flex-col gap-2 min-h-0 mc-block">
           {loading && <div className="text-white text-center font-bold text-xl my-auto animate-pulse">ĐANG TẢI...</div>}
           {!loading && users.length === 0 && <div className="text-[#AAAAAA] text-center italic my-auto text-xl">Chưa có dữ liệu.</div>}
           {!loading && users.map((u, index) => (
             <div key={u.id} className="mc-block bg-[#E6E6E6] border-[#888888] border-t-[#FFFFFF] border-l-[#FFFFFF] p-2 flex items-center gap-3 text-black">
               <div className="font-bold text-2xl w-10 text-center shrink-0" style={{ color: index === 0 ? '#AA0000' : index === 1 ? '#00AA00' : index === 2 ? '#0000AA' : '#000' }}>
                 #{index + 1}
               </div>
               <img 
                  src={u.photoURL || 'https://api.dicebear.com/9.x/pixel-art/svg?seed=placeholder'} 
                  alt="avatar" 
                  className="w-10 h-10 bg-[#222] shrink-0 border-2 border-black"
                  referrerPolicy="no-referrer"
               />
               <div className="flex-1 min-w-0">
                 <div className="font-bold text-xl text-[#0000AA] truncate">{u.displayName}</div>
                 <div className="text-sm font-semibold flex flex-wrap gap-x-4">
                   <span className="text-[#00AA00]">THẮNG: {u.won || 0}</span>
                   <span className="text-[#AA0000]">THUA: {u.lost || 0}</span>
                 </div>
               </div>
               <div className="text-right shrink-0">
                 {activeTab === 'level' && <div className="font-bold text-2xl text-[#AA00AA]">LV {u.level || 1}</div>}
                 {activeTab === 'won' && <div className="font-bold text-2xl text-[#00AA00]">{u.won || 0}</div>}
                 {activeTab === 'lost' && <div className="font-bold text-2xl text-[#AA0000]">{u.lost || 0}</div>}
                 {activeTab === 'time' && <div className="font-bold text-xl text-[#AA5500]">{Math.floor((u.playTime || 0) / 60)} PHÚT</div>}
               </div>
             </div>
           ))}
        </div>
      </div>
    </div>
  );
}
