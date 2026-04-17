import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { handleFirestoreError, OperationType } from './firebaseErrors';

export interface GameStats {
  played: number;
  won: number;
  lost: number;
  currentStreak: number;
  maxStreak: number;
  guessDistribution: number[];
  playTime: number; // in seconds
  lastLogin?: number;
}

const defaultStats: GameStats = {
  played: 0,
  won: 0,
  lost: 0,
  currentStreak: 0,
  maxStreak: 0,
  guessDistribution: [0, 0, 0, 0, 0, 0],
  playTime: 0
};

export const calculateLevel = (stats: GameStats) => {
  const score = (stats.won * 10) - (stats.lost * 3) + (stats.maxStreak * 5) + Math.floor(stats.playTime / 60);
  const lvl = Math.floor(Math.max(0, score) / 50) + 1;
  return lvl;
};

export function loadStats(): GameStats {
  const s = localStorage.getItem('blockguesser_stats');
  if (s) {
    try {
      const parsed = JSON.parse(s);
      return { ...defaultStats, ...parsed };
    } catch (e) {}
  }
  return { ...defaultStats, guessDistribution: [...defaultStats.guessDistribution] };
}

export function saveStats(stats: GameStats) {
  localStorage.setItem('blockguesser_stats', JSON.stringify(stats));
  syncWithServer(stats);
}

// Ensure the local stats are mapped to Firebase whenever updated
export async function syncWithServer(stats: GameStats) {
  const user = auth.currentUser;
  if (!user) return;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const dataToSave = {
      uid: user.uid,
      displayName: user.displayName || 'Player',
      photoURL: user.photoURL || '',
      ...stats,
      level: calculateLevel(stats),
      updatedAt: Date.now()
    };
    
    if (snap.exists()) {
      // update
      await updateDoc(userRef, dataToSave);
    } else {
      // create
      // Add default values for required fields in firestore.rules
      await setDoc(userRef, {
        ...dataToSave,
        friends: [],
        role: 'user'
      });
    }
  } catch (e) {
    handleFirestoreError(e, OperationType.WRITE, `users/${user.uid}`);
  }
}

export function recordWin(guessesCount: number) {
  const stats = loadStats();
  stats.played += 1;
  stats.won += 1;
  stats.currentStreak += 1;
  if (stats.currentStreak > stats.maxStreak) {
    stats.maxStreak = stats.currentStreak;
  }
  if (guessesCount >= 1 && guessesCount <= 6) {
    stats.guessDistribution[guessesCount - 1] += 1;
  }
  saveStats(stats);
}

export function recordLoss() {
  const stats = loadStats();
  stats.played += 1;
  stats.lost += 1;
  stats.currentStreak = 0;
  saveStats(stats);
}

export function addPlayTime(seconds: number) {
  const stats = loadStats();
  stats.playTime = (stats.playTime || 0) + seconds;
  saveStats(stats);
}
