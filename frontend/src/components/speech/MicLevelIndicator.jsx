import React from 'react';

const MicLevelIndicator = ({ level = 0, show = false }) => {
  if (!show) return null;
  
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-100 border border-gray-200">
      <div className="flex items-end gap-[2px] h-4">
        {[...Array(12)].map((_, i) => {
          const threshold = (i / 12) * 100;
          const isActive = level > threshold;
          return (
            <div
              key={i}
              className={`w-[3px] rounded-full transition-all duration-75 ${
                isActive 
                  ? i < 4 ? 'bg-emerald-500' : i < 8 ? 'bg-yellow-500' : 'bg-red-500'
                  : 'bg-gray-300'
              }`}
              style={{ height: isActive ? `${Math.max(4, (level / 100) * 16)}px` : '4px' }}
            />
          );
        })}
      </div>
      <span className="text-xs text-gray-500 font-mono">{Math.round(level)}%</span>
    </div>
  );
};

export default MicLevelIndicator;
