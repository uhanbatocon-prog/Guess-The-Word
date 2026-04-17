import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { showToast } from './Toast';
import { audioManager } from '../utils/audio';

export interface CustomWordList {
  id: string;
  name: string;
  words: string[];
  userId: string;
  createdAt: any;
}

interface WordListManagerProps {
  onBack: () => void;
  onSelect: (list: CustomWordList | null) => void;
  selectedListId: string | null;
}

export function WordListManager({ onBack, onSelect, selectedListId }: WordListManagerProps) {
  const [lists, setLists] = useState<CustomWordList[]>([]);
  const [newName, setNewName] = useState('');
  const [newWords, setNewWords] = useState('');
  const [loading, setLoading] = useState(true);
  const user = auth.currentUser;

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'word_lists'), where('userId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() } as CustomWordList));
      setLists(docs);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'word_lists');
      setLoading(false);
    });
    return unsub;
  }, [user]);

  const handleCreate = async () => {
    if (!user) return;
    if (!newName.trim()) {
      showToast('NAME IS REQUIRED!');
      return;
    }
    const wordsArray = newWords
      .split(/[,|\n]/)
      .map(w => w.trim().toUpperCase())
      .filter(w => w.length >= 4 && w.length <= 6);

    if (wordsArray.length === 0) {
      showToast('PLEASE ADD AT LEAST ONE WORD (4-6 LETTERS)!');
      return;
    }

    try {
      audioManager.playKeyPress();
      await addDoc(collection(db, 'word_lists'), {
        userId: user.uid,
        name: newName.trim(),
        words: wordsArray,
        createdAt: serverTimestamp()
      });
      setNewName('');
      setNewWords('');
      showToast('WORD LIST SAVED!');
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'word_lists');
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      audioManager.playKeyPress();
      await deleteDoc(doc(db, 'word_lists', id));
      if (selectedListId === id) onSelect(null);
      showToast('WORD LIST DELETED!');
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `word_lists/${id}`);
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-lg mx-auto p-4 z-20 mc-font overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <button onClick={onBack} className="mc-block mc-btn bg-[#FF5555] border-[#AA2222] border-t-[#FFAAAA] border-l-[#FFAAAA] px-4 py-2 text-black font-bold text-xl">
          BACK
        </button>
        <h2 className="text-3xl font-bold text-white" style={{textShadow: '2px 2px 0 #000'}}>WORD LISTS</h2>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
        <div className="mc-block bg-[#C6C6C6] border-[#555555] border-t-[#FFFFFF] border-l-[#FFFFFF] p-4 mb-6 text-black">
          <h3 className="font-bold text-xl mb-3 border-b-2 border-[#888888]">CREATE NEW LIST</h3>
          <div className="flex flex-col gap-3">
            <input 
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="LIST NAME (e.g. My Favorites)"
              className="w-full bg-white border-4 border-[#888888] px-3 py-2 text-lg outline-none focus:border-[#55FF55]"
            />
            <textarea 
              value={newWords}
              onChange={(e) => setNewWords(e.target.value)}
              placeholder="WORDS (Separated by comma or new line)..."
              rows={3}
              className="w-full bg-white border-4 border-[#888888] px-3 py-2 text-lg outline-none focus:border-[#55FF55] resize-none"
            />
            <p className="text-[10px] text-gray-600 italic leading-tight">
              * Only words with 4-6 letters will be saved.
            </p>
            <button 
              onClick={handleCreate}
              className="mc-block mc-btn bg-[#55FF55] border-[#22AA22] border-t-[#AAFFAA] border-l-[#AAFFAA] py-3 font-bold text-xl"
            >
              SAVE LIST
            </button>
          </div>
        </div>

        <div className="mc-block bg-[#C6C6C6] border-[#555555] border-t-[#FFFFFF] border-l-[#FFFFFF] p-4 text-black">
          <h3 className="font-bold text-xl mb-3 border-b-2 border-[#888888]">YOUR LISTS</h3>
          {loading ? (
            <p className="italic text-center py-4">Loading stats...</p>
          ) : lists.length === 0 ? (
            <p className="italic text-center py-4 text-gray-600">No custom lists yet.</p>
          ) : (
            <div className="flex flex-col gap-3">
              <div 
                onClick={() => onSelect(null)}
                className={`mc-block p-3 cursor-pointer flex justify-between items-center border-4 ${selectedListId === null ? 'bg-[#55FF55] border-[#22AA22]' : 'bg-[#AAAAAA] border-[#666666]'}`}
              >
                <div className="flex flex-col">
                  <span className="font-bold text-lg">DEFAULT LIST</span>
                  <span className="text-xs italic">System dictionary</span>
                </div>
              </div>

              {lists.map(list => (
                <div 
                  key={list.id}
                  onClick={() => onSelect(list)}
                  className={`mc-block p-3 cursor-pointer flex justify-between items-center border-4 ${selectedListId === list.id ? 'bg-[#55FF55] border-[#22AA22]' : 'bg-[#AAAAAA] border-[#666666]'}`}
                >
                  <div className="flex flex-col">
                    <span className="font-bold text-lg uppercase truncate max-w-[150px]">{list.name}</span>
                    <span className="text-xs italic">{list.words.length} words</span>
                  </div>
                  <button 
                    onClick={(e) => handleDelete(list.id, e)}
                    className="mc-block mc-btn bg-[#FF5555] border-[#AA2222] border-t-[#FFAAAA] border-l-[#FFAAAA] px-2 py-1 text-black font-bold text-xs"
                  >
                    DEL
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
