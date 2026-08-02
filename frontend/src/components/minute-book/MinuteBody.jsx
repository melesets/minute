import React, { useRef, useEffect } from 'react';
import AudioWaveform from '../speech/AudioWaveform';

const MinuteBody = ({
  baseContent = '',
  onChange,
  speechTranscript = '',
  interimTranscript = '',
  isListening = false,
  audioLevel = 0,
  readOnly = false
}) => {
  const editorRef = useRef(null);
  const lastCombinedRef = useRef('');

  // Build display text: existing + finalized speech + live interim
  const finalizedText = [baseContent, speechTranscript].filter(Boolean).join('\n\n');
  const liveText = interimTranscript
    ? finalizedText
      ? finalizedText + '\n\n' + interimTranscript
      : interimTranscript
    : finalizedText;

  // Sync DOM in sync with liveText (real-time, always updates)
  useEffect(() => {
    if (!editorRef.current) return;
    // Always update when listening (speech is being added)
    // Only skip if user is actively typing
    if (isListening || liveText !== lastCombinedRef.current) {
      const el = editorRef.current;
      const cursorAtEnd = el.selectionStart === el.innerText.length || document.activeElement !== el;

      if (isListening || document.activeElement !== el) {
        el.innerText = liveText;
        lastCombinedRef.current = liveText;
      }
    }
  }, [liveText, isListening]);

  const handleInput = () => {
    if (readOnly) return;
    if (editorRef.current) {
      onChange(editorRef.current.innerText);
    }
  };

  return (
    <div className="relative mb-8">
      <h3 className="text-center font-bold mb-5 text-hospital-dark font-ethiopic text-lg">
        <span className="inline-block border-b-2 border-hospital-dark/30 pb-1">
          የስብሰባው ዋና ዋና ጉዳዮች
        </span>
        <span className="block text-xs font-normal text-gray-500 mt-1 font-sans tracking-wide">MAIN AGENDA & DISCUSSION</span>
      </h3>
      
      <div className="relative">
        {/* The ruled-line writing area */}
        <div 
          ref={editorRef}
          contentEditable={!readOnly}
          onInput={handleInput}
          suppressContentEditableWarning={true}
          className="minute-book-lines w-full outline-none font-ethiopic text-[15px] leading-[32px] min-h-[500px] transition-shadow duration-300 focus:ring-2 focus:ring-hospital-green/10 rounded-lg"
          style={{ 
            whiteSpace: 'pre-wrap',
            wordWrap: 'break-word',
          }}
        />
        
        {/* Empty state placeholder */}
        {!liveText && !isListening && (
          <div className="absolute top-[8px] left-[20px] text-gray-400 pointer-events-none font-ethiopic flex items-center gap-2">
            <span className="text-lg">✎</span>
            <span>የስብሰባ ደቂቃ ይጻፉ... (Write meeting minutes...)</span>
          </div>
        )}

        {/* Live speech waveform strip */}
        {isListening && (
          <div className="mt-3 flex items-center gap-3 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200/80 no-print">
            <span className="w-2 h-2 bg-red-500 rounded-full recording-pulse"></span>
            <span className="text-[11px] text-emerald-800 font-bold uppercase tracking-wider font-sans">
              ድምጽ በመስማት ላይ...
            </span>
            <div className="flex-1" />
            <AudioWaveform isActive={isListening} audioLevel={audioLevel} />
          </div>
        )}
      </div>
    </div>
  );
};

export default MinuteBody;
