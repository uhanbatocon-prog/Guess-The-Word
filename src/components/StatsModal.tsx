import React from 'react';
import { GameStats, calculateLevel } from '../utils/stats';

export function StatsModal({ stats, onClose }: { stats: GameStats, onClose: () => void }) {
  const maxDistribution = Math.max(...stats.guessDistribution, 1);
  const currentLevel = calculateLevel(stats);
  const score = (stats.won * 10) - (stats.lost * 3) + (stats.maxStreak * 5) + Math.floor((stats.playTime || 0) / 60);
  const nextLevelScore = currentLevel * 50;
  const currentLevelScoreThreshold = (currentLevel - 1) * 50;
  
  const progressPercent = Math.max(0, Math.min(100, ((score - currentLevelScoreThreshold) / (nextLevelScore - currentLevelScoreThreshold)) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 mc-font">
      <div className="mc-block bg-[#C6C6C6] border-[#555555] border-t-[#FFFFFF] border-l-[#FFFFFF] p-4 sm:p-6 w-full max-w-sm text-black">
        <div className="flex justify-between items-center border-b-4 border-[#888888] pb-2 mb-4 shrink-0">
          <h2 className="text-3xl font-bold text-[#AA0000]">HỒ SƠ CÁ NHÂN</h2>
          <button onClick={onClose} className="mc-block mc-btn bg-[#FF5555] border-[#AA2222] border-t-[#FFAAAA] border-l-[#FFAAAA] px-3 py-1 font-bold text-xl">X</button>
        </div>

        <div className="mb-4 text-center">
           <div className="text-3xl font-bold text-[#0000AA] mb-1">TRÌNH ĐỘ LEVEL {currentLevel}</div>
           <div className="w-full h-8 bg-[#333333] border-4 border-[#111111] relative">
              <div 
                className="h-full bg-[#55FF55] border-t-4 border-[#AAFFAA] transition-all duration-1000" 
                style={{ width: `${progressPercent}%` }}
              />
              <div className="absolute inset-0 flex items-center justify-center font-bold text-white text-lg">
                 {Math.max(0, score)} / {nextLevelScore} EXP
              </div>
           </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 mb-4">
          <div className="text-center bg-[#888888] p-2 border-2 border-[#444444]">
            <div className="text-2xl font-bold text-white">{stats.played}</div>
            <div className="text-xs font-bold text-black">ĐÃ CHƠI</div>
          </div>
          <div className="text-center bg-[#888888] p-2 border-2 border-[#444444]">
            <div className="text-2xl font-bold text-white">{stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0}%</div>
            <div className="text-xs font-bold text-black">TỈ LỆ THẮNG</div>
          </div>
          <div className="text-center bg-[#888888] p-2 border-2 border-[#444444]">
            <div className="text-2xl font-bold text-white">{stats.currentStreak}</div>
            <div className="text-xs font-bold text-black">CHUỖI HT</div>
          </div>
          <div className="text-center bg-[#888888] p-2 border-2 border-[#444444]">
            <div className="text-2xl font-bold text-white">{stats.maxStreak}</div>
            <div className="text-xs font-bold text-black">CHUỖI MAX</div>
          </div>
        </div>

        <div className="mb-2 shrink-0">
          <h3 className="text-xl font-bold mb-2">PHÂN BỐ LẦN ĐOÁN (CHIẾN THẮNG)</h3>
          <div className="flex flex-col gap-1">
            {stats.guessDistribution.map((count, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="font-bold w-4 text-right text-xl">{i + 1}</span>
                <div className="flex-1 bg-[#888888] h-6 flex border-2 border-[#555555]">
                  <div 
                    className="bg-[#FFFF55] h-full flex items-center justify-end px-2 font-bold text-sm text-black border-t-2 border-[#FFFFAA]"
                    style={{ width: `${Math.max((count / maxDistribution) * 100, 8)}%` }}
                  >
                    {count}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
