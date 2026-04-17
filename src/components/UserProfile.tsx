import React, { useState } from 'react';
import { updateProfile } from 'firebase/auth';
import { auth } from '../firebase';
import { showToast } from './Toast';

export function UserProfile({ onBack }: { onBack: () => void }) {
  const [displayName, setDisplayName] = useState(auth.currentUser?.displayName || '');
  const [photoURL, setPhotoURL] = useState(auth.currentUser?.photoURL || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setIsSaving(true);
    try {
      await updateProfile(auth.currentUser, { displayName, photoURL });
      showToast('CẬP NHẬT HỒ SƠ THÀNH CÔNG!');
      onBack();
    } catch(e: any) {
      showToast('LỖI: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  }

  // Preset avatars via dicebear
  const setRandomAvatar = () => {
    const seed = Math.random().toString(36).substring(7);
    setPhotoURL(`https://api.dicebear.com/9.x/pixel-art/svg?seed=${seed}`);
  };

  return (
    <div className="absolute inset-0 z-50 bg-[var(--color-bg-main)] flex flex-col items-center justify-center p-4">
      <div className="bg-[var(--color-bg-card)] border border-white/5 p-6 rounded-xl w-full max-w-sm flex flex-col gap-6">
        <div className="text-center">
          <h2 className="text-2xl font-mono font-black tracking-widest text-[var(--color-text-primary)]">HỒ SƠ</h2>
        </div>

        <div className="flex flex-col items-center gap-4">
          <img 
            src={photoURL || 'https://api.dicebear.com/9.x/pixel-art/svg?seed=placeholder'} 
            alt="Avatar" 
            className="w-24 h-24 rounded-lg bg-[#222] border-2 border-[#333]" 
            referrerPolicy="no-referrer"
          />
          <button 
            onClick={setRandomAvatar}
            className="text-[12px] bg-[#222] hover:bg-[#333] px-3 py-1.5 rounded uppercase font-bold text-[var(--color-text-muted)] transition-colors"
          >
            Đổi Avatar Ngẫu Nhiên
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[10px] text-[var(--color-text-muted)] uppercase tracking-widest">Tên Hiển Thị</label>
          <input 
            type="text" 
            value={displayName} 
            onChange={(e) => setDisplayName(e.target.value)}
            className="bg-[#111] border border-[#333] rounded px-4 py-3 text-white outline-none focus:border-[var(--color-accent-green)] transition-colors text-sm"
            placeholder="Nhập tên..."
            maxLength={20}
          />
        </div>

        <div className="flex gap-4 mt-2">
          <button 
            onClick={onBack}
            className="flex-1 bg-[#222] border border-[#333] hover:bg-[#333] py-3 rounded font-bold text-sm transition-colors uppercase tracking-widest"
          >
            Hủy
          </button>
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 bg-[var(--color-accent-green)] text-[#052e16] hover:opacity-90 py-3 rounded font-bold text-sm transition-colors uppercase tracking-widest disabled:opacity-50"
          >
            {isSaving ? 'ĐANG LƯU...' : 'LƯU LẠI'}
          </button>
        </div>
      </div>
    </div>
  );
}
