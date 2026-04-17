import React, { useState, useEffect, useRef } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';

export function ChatBox({ matchId }: { matchId: string }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const user = auth.currentUser;

  useEffect(() => {
    if (!matchId) return;
    const q = query(collection(db, 'matches', matchId, 'messages'), orderBy('createdAt', 'asc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setMessages(msgs);
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `matches/${matchId}/messages`);
    });
    return unsub;
  }, [matchId]);

  const send = async () => {
    if (!text.trim() || !user) return;
    try {
      await addDoc(collection(db, 'matches', matchId, 'messages'), {
        text: text.trim().slice(0, 200),
        senderUid: user.uid,
        senderName: user.displayName || 'Player',
        senderAvatar: user.photoURL || '',
        createdAt: serverTimestamp()
      });
      setText('');
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, `matches/${matchId}/messages`);
    }
  };

  return (
    <div className="flex flex-col h-48 bg-[#151515] border border-[#2a2a2a] rounded-xl overflow-hidden mt-4 shadow-[0_4px_20px_rgba(0,0,0,0.5)] z-20 relative">
      <div className="bg-[#111] border-b border-[#2a2a2a] px-3 py-1.5 flex justify-between items-center text-xs text-[var(--color-text-muted)] font-mono uppercase tracking-widest">
        <span>Comm Link</span>
        <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"/> SECURE</span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3 font-mono text-[11px] sm:text-xs">
        {messages.length === 0 && (
          <div className="text-center text-[#555] italic my-auto">No messages yet...</div>
        )}
        {messages.map(m => {
          const isMe = m.senderUid === user?.uid;
          return (
            <div key={m.id} className={`flex gap-2 ${isMe ? 'justify-end flex-row-reverse' : 'justify-start'}`}>
              <img 
                src={m.senderAvatar || 'https://api.dicebear.com/9.x/pixel-art/svg?seed=placeholder'} 
                alt="avatar" 
                className="w-6 h-6 sm:w-8 sm:h-8 rounded bg-[#222] border-t border-[#333] shrink-0"
                referrerPolicy="no-referrer"
              />
              <div className={`max-w-[70%] rounded px-2.5 py-1.5 ${isMe ? 'bg-[#222] border border-[#333] text-[var(--color-text-primary)]' : 'bg-[#1a1a1a] border border-[#222] text-[#ccc]'}`}>
                {!isMe && <div className="text-[9px] text-[var(--color-accent-green)] mb-0.5 opacity-80 truncate">{m.senderName}</div>}
                <div className="break-words leading-relaxed">{m.text}</div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="p-2 border-t border-[#2a2a2a] bg-[#111] flex gap-2">
        <input 
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => {
             // Ko the enter duoc, nguoi dung phai bam Send
             if (e.key === 'Enter') {
                e.preventDefault();
             }
          }}
          placeholder="Nhập tin nhắn..."
          className="flex-1 bg-[#1a1a1a] border border-[#333] rounded px-3 py-1.5 text-xs text-white outline-none focus:border-[var(--color-accent-green)]"
        />
        <button 
          onClick={send}
          disabled={!text.trim()}
          className="bg-[var(--color-accent-green)] disabled:opacity-50 text-[#052e16] px-4 rounded font-bold text-xs uppercase tracking-widest hover:opacity-90 transition-opacity"
        >
          Gửi
        </button>
      </div>
    </div>
  );
}
