import React, { useRef, useEffect, useState } from 'react';
import { Mic, Square, Pause, Play, ChevronDown } from 'lucide-react';

const NUM_BARS = 18;

const RecordingControls = ({
  isListening, isPaused, onStart, onStop, onPause, onResume,
  audioLevel = 0, duration = 0, interimTranscript = '', error,
  devices = [], selectedDeviceId, onSelectDevice,
}) => {
  const [bars, setBars] = useState(() => new Array(NUM_BARS).fill(2));
  const barsRef = useRef(new Array(NUM_BARS).fill(2));
  const frameRef = useRef(null);
  const prevLevelRef = useRef(0);
  const [showDevices, setShowDevices] = useState(false);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  useEffect(() => {
    if (!isListening || isPaused) {
      const decay = () => {
        let anyActive = false;
        const newBars = barsRef.current.map((h) => {
          const next = h * 0.88;
          if (next > 2.5) anyActive = true;
          return Math.max(2, next);
        });
        barsRef.current = newBars;
        setBars([...newBars]);
        if (anyActive) frameRef.current = requestAnimationFrame(decay);
      };
      frameRef.current = requestAnimationFrame(decay);
      return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
    }

    const animate = () => {
      const level = audioLevel / 100;
      const prevLevel = prevLevelRef.current;
      const smoothLevel = prevLevel + (level - prevLevel) * 0.3;
      prevLevelRef.current = smoothLevel;

      const newBars = barsRef.current.map((h, i) => {
        const center = NUM_BARS / 2;
        const dist = Math.abs(i - center) / center;
        const weight = 1 - dist * 0.5;
        const wave = Math.sin(Date.now() * 0.003 + i * 0.8) * 0.15 + 0.85;
        const target = Math.max(2, smoothLevel * weight * wave * 30);
        const speed = target > h ? 0.25 : 0.1;
        const next = h + (target - h) * speed;
        return Math.max(2, Math.min(32, next));
      });

      barsRef.current = newBars;
      setBars([...newBars]);
      frameRef.current = requestAnimationFrame(animate);
    };

    frameRef.current = requestAnimationFrame(animate);
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, [isListening, isPaused, audioLevel]);

  const selectedDevice = devices.find(d => d.deviceId === selectedDeviceId);
  const deviceLabel = selectedDevice?.label || 'Default Microphone';
  const hasBluetooth = devices.some(d => {
    const name = (d.label || '').toLowerCase();
    return name.includes('bluetooth') || name.includes('bt') || name.includes('airpods')
      || name.includes('headset') || name.includes('headphone');
  });

  return (
    <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-xl px-3 sm:px-4">
      {error && (
        <div className="mb-2 px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-500/30 text-red-300 text-xs text-center animate-fade-in">
          {error}
        </div>
      )}

      <div className="relative rounded-2xl bg-gray-950/95 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/60 overflow-hidden">

        {/* Device selector — only when not recording */}
        {!isListening && devices.length > 1 && (
          <div className="px-3 pt-3 pb-0">
            <div className="relative">
              <button
                onClick={() => setShowDevices(!showDevices)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 text-xs hover:border-gray-700 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {hasBluetooth ? (
                    <svg className="w-3.5 h-3.5 text-blue-400 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M14.24 12.01l2.32 2.32c.28-.72.44-1.51.44-2.33 0-.82-.16-1.59-.43-2.31l-2.33 2.33zm5.29-5.3l-1.26 1.26c.63 1.21.98 2.57.98 4.02s-.36 2.82-.98 4.02l1.2 1.2c.97-1.54 1.54-3.36 1.54-5.31-.01-1.89-.55-3.67-1.48-5.19zM7.76 16.24L6.5 17.5l5.5 5.5v-6.76l-4.24 4.24zm-4.8-6.48L4 8.26l4.24 4.24L7.76 13.74 6.5 12.48l-3.54 3.54zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
                    </svg>
                  ) : (
                    <Mic className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                  )}
                  <span className="truncate">{deviceLabel}</span>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-gray-500 shrink-0 transition-transform ${showDevices ? 'rotate-180' : ''}`} />
              </button>

              {showDevices && (
                <div className="absolute bottom-full mb-1 left-0 right-0 bg-gray-900 border border-gray-700 rounded-lg shadow-xl overflow-hidden z-50">
                  {devices.map((device) => (
                    <button
                      key={device.deviceId}
                      onClick={() => {
                        onSelectDevice(device.deviceId);
                        setShowDevices(false);
                      }}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors ${
                        device.deviceId === selectedDeviceId
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                      }`}
                    >
                      <Mic className="w-3 h-3 shrink-0" />
                      <span className="truncate">{device.label || 'Unknown Device'}</span>
                      {device.deviceId === selectedDeviceId && (
                        <span className="ml-auto text-emerald-400 text-[10px]">Active</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Spectrum */}
        {isListening && (
          <div className="flex items-end justify-center gap-[3px] h-8 px-4 pt-3 pb-0">
            {bars.map((height, i) => (
              <div
                key={i}
                className="rounded-full bg-emerald-500/60"
                style={{
                  width: '2px',
                  height: `${height}px`,
                  transition: 'height 80ms ease-out',
                }}
              />
            ))}
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3">
          {!isListening ? (
            <button
              onClick={onStart}
              className="flex-1 group flex items-center justify-center gap-2 sm:gap-3 py-3 sm:py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-emerald-600/30 active:scale-[0.97] transition-all duration-200"
            >
              <Mic className="w-5 h-5 sm:w-6 sm:h-6 group-hover:scale-110 transition-transform" />
              <span className="font-ethiopic">ቀረጻ ጀምር</span>
            </button>
          ) : (
            <>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <span className={`w-2 h-2 rounded-full ${isPaused ? 'bg-amber-400' : 'bg-red-500 recording-pulse'}`} />
                <span className="text-white/70 font-mono text-xs sm:text-sm tracking-wider">{formatTime(duration)}</span>
              </div>

              <div className="flex-1 min-w-0 overflow-hidden">
                {interimTranscript ? (
                  <p className="text-emerald-300/90 text-xs sm:text-sm font-ethiopic truncate leading-tight">
                    {interimTranscript}
                  </p>
                ) : (
                  <p className="text-gray-600 text-xs font-ethiopic italic truncate">
                    {isPaused ? 'ተቋምቷል' : 'ድምጽ በመስማት ላይ...'}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {isPaused ? (
                  <button onClick={onResume}
                    className="p-2 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 text-blue-400 transition-colors">
                    <Play className="w-4 h-4 fill-current" />
                  </button>
                ) : (
                  <button onClick={onPause}
                    className="p-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 transition-colors">
                    <Pause className="w-4 h-4" />
                  </button>
                )}

                <button onClick={onStop}
                  className="p-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 transition-colors">
                  <Square className="w-4 h-4 fill-current" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecordingControls;
