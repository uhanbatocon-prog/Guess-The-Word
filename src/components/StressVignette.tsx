import React, { useEffect, useState } from 'react';

// intensity is from 0 to 1
export function StressVignette({ intensity }: { intensity: number }) {
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    if (intensity === 0) return;

    // Heartbeat speed based on intensity
    const baseInterval = 1000;
    const finalInterval = Math.max(300, baseInterval - intensity * 600);
    
    const token = setInterval(() => {
      setPulse(true);
      setTimeout(() => setPulse(false), 150);
    }, finalInterval);

    return () => clearInterval(token);
  }, [intensity]);

  const maxOpacity = Math.min(0.8, intensity * 0.5);

  return (
    <div 
      className="pointer-events-none fixed inset-0 z-50 transition-opacity duration-150"
      style={{
        background: `radial-gradient(circle at center, transparent 30%, rgba(0,0,0,0.3) 100%)`,
        opacity: Math.max(1, maxOpacity * 2)
      }}
    >
      <div 
        className="absolute inset-0 transition-opacity duration-150"
        style={{
          background: `radial-gradient(circle at center, transparent 40%, rgba(239, 68, 68, ${pulse ? maxOpacity : maxOpacity/2}) 100%)`,
        }}
      />
    </div>
  );
}
