import React from 'react';

const MinuteHeader = ({ meetingData, onChange, readOnly = false }) => {
  const handleChange = (e) => {
    if (readOnly) return;
    const { name, value } = e.target;
    onChange({ ...meetingData, [name]: value });
  };

  const inputClass = `bg-transparent border-b border-gray-400 focus:border-hospital-green focus:outline-none px-1 pb-1 font-medium text-hospital-dark w-full text-sm sm:text-base ${readOnly ? 'pointer-events-none' : ''}`;

  return (
    <div className="mb-4 sm:mb-6 font-ethiopic">
      {/* Header Logo Area */}
      <div className="text-center border-double border-2 sm:border-4 border-hospital-dark p-2 sm:p-4 mb-4 sm:mb-6 rounded-sm relative">
        <div className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-16 sm:h-16 bg-hospital-light border border-hospital-green rounded-full flex items-center justify-center opacity-20">
          <span className="text-sm sm:text-2xl font-bold text-hospital-green">AGH</span>
        </div>
        <h1 className="text-base sm:text-2xl font-bold text-hospital-dark mb-0.5 sm:mb-1">አዳሬ ጠቅላላ ሆስፒታል</h1>
        <h2 className="text-sm sm:text-xl font-bold tracking-wide text-hospital-dark mb-0.5 sm:mb-1 font-sans">ADARE GENERAL HOSPITAL</h2>
        <p className="text-[10px] sm:text-sm text-gray-600">ሐዋሳ, ኢትዮጵያ / Hawassa, Ethiopia</p>
      </div>

      {/* Form Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-2 sm:gap-y-4">
        <div className="flex items-end gap-1 sm:gap-2">
          <label className="shrink-0 text-[11px] sm:text-sm font-semibold w-16 sm:w-24">
            አገልግሎት ክፍል:<br/><span className="text-[9px] sm:text-xs text-gray-500 font-sans font-normal">Department</span>
          </label>
          <input 
            type="text" 
            name="department"
            value={meetingData.department || ''}
            onChange={handleChange}
            className={inputClass}
            placeholder="_______________"
          />
        </div>
        
        <div className="flex items-end gap-1 sm:gap-2">
          <label className="shrink-0 text-[11px] sm:text-sm font-semibold w-16 sm:w-24">
            የስብሰባ ዓይነት:<br/><span className="text-[9px] sm:text-xs text-gray-500 font-sans font-normal">Meeting Type</span>
          </label>
          <input 
            type="text" 
            name="type"
            value={meetingData.type || ''}
            onChange={handleChange}
            className={inputClass}
            placeholder="_______________"
          />
        </div>

        <div className="flex items-end gap-2 sm:gap-4">
          <div className="flex-1 flex items-end gap-1">
            <label className="shrink-0 text-[11px] sm:text-sm font-semibold">
              ቀን:<br/><span className="text-[9px] sm:text-xs text-gray-500 font-sans font-normal">Date</span>
            </label>
            <input 
              type="date" 
              name="date"
              value={meetingData.date || ''}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div className="flex-1 flex items-end gap-1">
            <label className="shrink-0 text-[11px] sm:text-sm font-semibold">
              ሰዓት:<br/><span className="text-[9px] sm:text-xs text-gray-500 font-sans font-normal">Time</span>
            </label>
            <input 
              type="time" 
              name="time"
              value={meetingData.time || ''}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex items-end gap-1 sm:gap-2">
          <label className="shrink-0 text-[11px] sm:text-sm font-semibold w-16 sm:w-24">
            ቦታ:<br/><span className="text-[9px] sm:text-xs text-gray-500 font-sans font-normal">Venue</span>
          </label>
          <input 
            type="text" 
            name="venue"
            value={meetingData.venue || ''}
            onChange={handleChange}
            className={inputClass}
            placeholder="_______________"
          />
        </div>

        <div className="flex items-end gap-1 sm:gap-2">
          <label className="shrink-0 text-[11px] sm:text-sm font-semibold w-16 sm:w-24">
            ሰብሳቢ:<br/><span className="text-[9px] sm:text-xs text-gray-500 font-sans font-normal">Chairperson</span>
          </label>
          <input 
            type="text" 
            name="chairperson"
            value={meetingData.chairperson || ''}
            onChange={handleChange}
            className={inputClass}
            placeholder="_______________"
          />
        </div>

        <div className="flex items-end gap-1 sm:gap-2">
          <label className="shrink-0 text-[11px] sm:text-sm font-semibold w-16 sm:w-24">
            ጸሐፊ:<br/><span className="text-[9px] sm:text-xs text-gray-500 font-sans font-normal">Secretary</span>
          </label>
          <input 
            type="text" 
            name="secretary"
            value={meetingData.secretary || ''}
            onChange={handleChange}
            className={inputClass}
            placeholder="_______________"
          />
        </div>
      </div>
      
      <div className="flex items-end mt-3 sm:mt-4 gap-1 sm:gap-2">
        <label className="shrink-0 text-[11px] sm:text-sm font-semibold w-16 sm:w-24">
          ተሳታፊዎች:<br/><span className="text-[9px] sm:text-xs text-gray-500 font-sans font-normal">Participants</span>
        </label>
        <input 
          type="text" 
          name="participants"
          value={meetingData.participants || ''}
          onChange={handleChange}
          className={inputClass}
          placeholder="______________________________________________________________"
        />
      </div>
    </div>
  );
};

export default MinuteHeader;
