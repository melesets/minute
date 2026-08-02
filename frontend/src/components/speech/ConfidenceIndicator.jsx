import React from 'react';

const ConfidenceIndicator = ({ confidence = 0, show = false }) => {
  if (!show || confidence <= 0) return null;
  
  const color = confidence > 80 ? 'text-emerald-600 border-emerald-200 bg-emerald-50' 
               : confidence > 60 ? 'text-amber-600 border-amber-200 bg-amber-50'
               : 'text-red-600 border-red-200 bg-red-50';
  
  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${color} transition-all duration-300`}>
      <svg className="w-3 h-3" viewBox="0 0 36 36">
        <path
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          fill="none" stroke="currentColor" strokeWidth="3" strokeOpacity="0.2"
        />
        <path
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          fill="none" stroke="currentColor" strokeWidth="3"
          strokeDasharray={`${confidence}, 100`}
          strokeLinecap="round"
        />
      </svg>
      {confidence}%
    </div>
  );
};

export default ConfidenceIndicator;
