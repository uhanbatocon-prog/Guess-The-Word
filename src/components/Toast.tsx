import React, { useState, useEffect } from 'react';

let toastCounter = 0;
type ToastType = { id: number; message: string };
let addToastFn: ((msg: string) => void) | null = null;

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastType[]>([]);

  useEffect(() => {
    addToastFn = (message: string) => {
      const id = ++toastCounter;
      setToasts((prev) => [...prev, { id, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3000);
    };
    return () => { addToastFn = null; };
  }, []);

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 w-[90%] max-w-sm pointer-events-none">
      {toasts.map((toast) => (
        <div key={toast.id} className="bg-[var(--color-bg-card)] border border-[var(--color-accent-red)] text-white px-6 py-4 rounded-xl shadow-[0_0_30px_rgba(239,68,68,0.5)] animate-[pulse_0.5s_ease-out] font-bold text-center text-sm font-mono tracking-wider">
          {toast.message}
        </div>
      ))}
    </div>
  );
}

export function showToast(message: string) {
  if (addToastFn) {
    addToastFn(message);
  } else {
    console.error('Toast:', message);
  }
}
