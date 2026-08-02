import { useState, useRef, useCallback, useEffect } from 'react';

const API_BASE = window.location.origin;
const SAMPLE_RATE = 16000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;

function isMobile() {
  return /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    || (navigator.maxTouchPoints > 0 && window.innerWidth < 1024);
}

function floatTo16BitPCM(float32Array) {
  const buffer = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    buffer[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return buffer;
}

function encodeWAV(samples, sampleRate = SAMPLE_RATE) {
  const numChannels = CHANNELS;
  const bitsPerSample = BITS_PER_SAMPLE;
  const byteRate = sampleRate * numChannels * bitsPerSample / 8;
  const blockAlign = numChannels * bitsPerSample / 8;
  const dataSize = samples.length * bitsPerSample / 8;
  const headerSize = 44;
  const totalSize = headerSize + dataSize;
  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);
  function writeString(offset, str) {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  }
  writeString(0, 'RIFF');
  view.setUint32(4, totalSize - 8, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);
  const pcm = new Int16Array(buffer, headerSize);
  pcm.set(samples);
  return buffer;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function isBluetoothDevice(device) {
  const name = (device.label || '').toLowerCase();
  return name.includes('bluetooth') || name.includes('bt') || name.includes('airpods')
    || name.includes('samsung') || name.includes('jbl') || name.includes('sony')
    || name.includes('jabra') || name.includes('plantronics') || name.includes('bose')
    || name.includes('beats') || name.includes('anker') || name.includes('qcy')
    || name.includes('mic') || name.includes('headset') || name.includes('headphone');
}

function isInputDevice(device) {
  return device.kind === 'audioinput';
}

export const useSpeechRecognition = () => {
  const [isListening, setIsListening] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [error, setError] = useState(null);
  const [duration, setDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [mode, setMode] = useState(null);
  const [manualMode, setManualMode] = useState(false);
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState(null);

  const recognitionRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const scriptProcessorRef = useRef(null);
  const rafRef = useRef(null);
  const timerRef = useRef(null);
  const chunkTimerRef = useRef(null);
  const accumulatedTextRef = useRef('');
  const isPausedRef = useRef(false);
  const isStoppedRef = useRef(false);
  const pcmBufferRef = useRef([]);
  const contextSampleRateRef = useRef(SAMPLE_RATE);

  // Enumerate audio input devices
  const enumerateDevices = useCallback(async () => {
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const inputDevices = allDevices.filter(isInputDevice);
      setDevices(inputDevices);

      // Auto-select: prefer Bluetooth, then first input
      if (!selectedDeviceId) {
        const btDevice = inputDevices.find(isBluetoothDevice);
        if (btDevice) {
          setSelectedDeviceId(btDevice.deviceId);
        } else if (inputDevices.length > 0) {
          setSelectedDeviceId(inputDevices[0].deviceId);
        }
      }
    } catch (e) {
      console.warn('enumerateDevices failed:', e);
    }
  }, [selectedDeviceId]);

  // Listen for device changes (Bluetooth connect/disconnect)
  useEffect(() => {
    enumerateDevices();
    if (navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', enumerateDevices);
    }
    return () => {
      if (navigator.mediaDevices.removeEventListener) {
        navigator.mediaDevices.removeEventListener('devicechange', enumerateDevices);
      }
    };
  }, [enumerateDevices]);

  const sendWavForTranscription = useCallback(async (wavBuffer) => {
    if (wavBuffer.byteLength < 1000) return;
    try {
      setInterimTranscript('...');
      const base64 = arrayBufferToBase64(wavBuffer);
      const res = await fetch(`${API_BASE}/api/transcribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: base64, format: 'wav' }),
      });
      if (!res.ok) throw new Error(`Transcription failed (${res.status})`);
      const data = await res.json();
      if (isStoppedRef.current) return;
      if (data && data.text && data.text.trim()) {
        const sep = accumulatedTextRef.current ? ' ' : '';
        accumulatedTextRef.current += sep + data.text.trim();
        setTranscript(accumulatedTextRef.current);
        setConfidence(90);
      }
      if (!isStoppedRef.current) setInterimTranscript('');
    } catch (e) {
      console.warn('Transcription failed:', e);
      if (!isStoppedRef.current) setInterimTranscript('');
    }
  }, []);

  const flushPcmBuffer = useCallback(() => {
    if (pcmBufferRef.current.length === 0) return;
    const totalSamples = pcmBufferRef.current.reduce((sum, chunk) => sum + chunk.length, 0);
    if (totalSamples < SAMPLE_RATE * 0.5) return;
    const merged = new Float32Array(totalSamples);
    let offset = 0;
    for (const chunk of pcmBufferRef.current) { merged.set(chunk, offset); offset += chunk.length; }
    pcmBufferRef.current = [];
    let sumSq = 0;
    for (let i = 0; i < merged.length; i++) sumSq += merged[i] * merged[i];
    const rms = Math.sqrt(sumSq / merged.length);
    if (rms < 0.003) return;
    const int16 = floatTo16BitPCM(merged);
    const wavBuffer = encodeWAV(int16, contextSampleRateRef.current);
    sendWavForTranscription(wavBuffer);
  }, [sendWavForTranscription]);

  const startTimer = useCallback(() => {
    setDuration(0);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setDuration((p) => p + 1), 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const stopAllAudio = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (scriptProcessorRef.current) { try { scriptProcessorRef.current.disconnect(); } catch (e) {} }
    scriptProcessorRef.current = null;
    if (audioContextRef.current) { try { audioContextRef.current.close(); } catch (e) {} }
    audioContextRef.current = null;
    analyserRef.current = null;
    if (streamRef.current) { try { streamRef.current.getTracks().forEach((t) => t.stop()); } catch (e) {} }
    streamRef.current = null;
    pcmBufferRef.current = [];
    setAudioLevel(0);
  }, []);

  // Build audio constraints with selected device
  const getAudioConstraints = useCallback(() => {
    const base = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
    if (selectedDeviceId) {
      return { ...base, deviceId: { exact: selectedDeviceId } };
    }
    return base;
  }, [selectedDeviceId]);

  const startListening = useCallback(async () => {
    setError(null);
    isStoppedRef.current = false;
    isPausedRef.current = false;
    accumulatedTextRef.current = '';
    setTranscript('');
    setInterimTranscript('');

    try {
      // 1) Get mic stream with selected device
      const constraints = getAudioConstraints();
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: constraints });
      } catch (e) {
        // Fallback: if exact device fails, try any device
        console.warn('Selected device failed, trying default:', e);
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Re-enumerate to update device list
        enumerateDevices();
      }
      streamRef.current = stream;

      // Get actual track settings to show which device is active
      const activeTrack = stream.getAudioTracks()[0];
      const activeSettings = activeTrack ? activeTrack.getSettings() : {};
      console.log('Active mic:', activeSettings);

      // 2) Create AudioContext + AnalyserNode for spectrum
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioContext = new AudioCtx();
      audioContextRef.current = audioContext;
      contextSampleRateRef.current = audioContext.sampleRate || SAMPLE_RATE;

      const source = audioContext.createMediaStreamSource(stream);

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.7;
      analyserRef.current = analyser;
      source.connect(analyser);

      // 3) Spectrum animation
      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const updateSpectrum = () => {
        if (isStoppedRef.current) return;
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 1; i < freqData.length; i++) sum += freqData[i];
        const avg = sum / (freqData.length - 1 || 1);
        const level = Math.min(100, Math.round(((freqData[1] * 0.5 + freqData[2] * 0.3 + avg * 0.2) / 128) * 100));
        setAudioLevel(level);
        rafRef.current = requestAnimationFrame(updateSpectrum);
      };
      rafRef.current = requestAnimationFrame(updateSpectrum);

      // 4) Speech recognition
      if (!isMobile()) {
        // DESKTOP: Web Speech API
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
          setError('Browser does not support speech recognition');
          stopAllAudio();
          return;
        }

        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.lang = 'am-ET';
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onresult = (event) => {
          let interim = '';
          let final = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            if (result.isFinal) final += result[0].transcript;
            else interim += result[0].transcript;
          }
          if (interim) setInterimTranscript(interim);
          if (final) {
            const sep = accumulatedTextRef.current ? ' ' : '';
            accumulatedTextRef.current += sep + final.trim();
            setTranscript(accumulatedTextRef.current);
            setInterimTranscript('');
            setConfidence(95);
          }
        };

        recognition.onerror = (event) => {
          if (event.error === 'not-allowed') setError('Please allow microphone access');
          else if (event.error !== 'no-speech' && event.error !== 'aborted') setError(`Speech error: ${event.error}`);
        };

        recognition.onend = () => {
          if (!isStoppedRef.current && recognitionRef.current) {
            try { recognitionRef.current.start(); } catch (e) {}
          }
        };

        recognition.start();
        setMode('native');
      } else {
        // MOBILE: WAV chunks → Whisper
        const bufferSize = 4096;
        const scriptProcessor = audioContext.createScriptProcessor(bufferSize, 1, 1);
        scriptProcessorRef.current = scriptProcessor;

        scriptProcessor.onaudioprocess = (e) => {
          if (isStoppedRef.current || isPausedRef.current) return;
          const input = e.inputBuffer.getChannelData(0);
          const float32 = new Float32Array(input);
          for (let i = 0; i < float32.length; i++) float32[i] *= 3.0;
          pcmBufferRef.current.push(float32);
        };

        source.connect(scriptProcessor);
        const muteGain = audioContext.createGain();
        muteGain.gain.value = 0;
        scriptProcessor.connect(muteGain);
        muteGain.connect(audioContext.destination);

        if (chunkTimerRef.current) clearInterval(chunkTimerRef.current);
        chunkTimerRef.current = setInterval(() => {
          if (!isStoppedRef.current && !isPausedRef.current) flushPcmBuffer();
        }, 3000);

        setMode('wav');
      }

      setIsListening(true);
      startTimer();
    } catch (err) {
      console.warn('Microphone error:', err);
      if (err.name === 'NotAllowedError') {
        setError('Please allow microphone access');
      } else if (err.name === 'NotFoundError') {
        setError('No microphone found. Please connect a mic.');
      } else if (err.name === 'NotReadableError') {
        setError('Microphone is in use by another app.');
      } else {
        setError(`Microphone error: ${err.message}`);
      }
      setIsListening(false);
    }
  }, [startTimer, flushPcmBuffer, stopAllAudio, getAudioConstraints, enumerateDevices]);

  const stopListening = useCallback(() => {
    isStoppedRef.current = true;
    isPausedRef.current = false;

    if (chunkTimerRef.current) { clearInterval(chunkTimerRef.current); chunkTimerRef.current = null; }
    if (recognitionRef.current) { try { recognitionRef.current.stop(); } catch (e) {} }
    recognitionRef.current = null;

    flushPcmBuffer();
    stopAllAudio();
    stopTimer();
    setIsListening(false);
    setIsPaused(false);
    setInterimTranscript('');
  }, [stopTimer, flushPcmBuffer, stopAllAudio]);

  const pauseListening = useCallback(() => {
    isPausedRef.current = true;
    setIsPaused(true);
    stopTimer();
    setAudioLevel(0);
    if (recognitionRef.current) { try { recognitionRef.current.stop(); } catch (e) {} }
  }, [stopTimer]);

  const resumeListening = useCallback(() => {
    isPausedRef.current = false;
    setIsPaused(false);
    startTimer();
    setAudioLevel(0);

    if (analyserRef.current) {
      const freqData = new Uint8Array(analyserRef.current.frequencyBinCount);
      const updateSpectrum = () => {
        if (isStoppedRef.current || isPausedRef.current) return;
        analyserRef.current.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 1; i < freqData.length; i++) sum += freqData[i];
        const avg = sum / (freqData.length - 1 || 1);
        const level = Math.min(100, Math.round(((freqData[1] * 0.5 + freqData[2] * 0.3 + avg * 0.2) / 128) * 100));
        setAudioLevel(level);
        rafRef.current = requestAnimationFrame(updateSpectrum);
      };
      rafRef.current = requestAnimationFrame(updateSpectrum);
    }

    if (!isMobile() && recognitionRef.current) {
      try { recognitionRef.current.start(); } catch (e) {}
    } else if (isMobile()) {
      pcmBufferRef.current = [];
    }
  }, [startTimer]);

  const resetTranscript = useCallback(() => {
    accumulatedTextRef.current = '';
    setTranscript('');
    setInterimTranscript('');
  }, []);

  const simulateAmharicSpeech = useCallback((sampleText) => {
    setInterimTranscript(sampleText);
    setTimeout(() => {
      const sep = accumulatedTextRef.current ? ' ' : '';
      accumulatedTextRef.current += sep + sampleText;
      setTranscript(accumulatedTextRef.current);
      setInterimTranscript('');
      setConfidence(95);
    }, 1200);
  }, []);

  const addManualText = useCallback((text) => {
    if (!text.trim()) return;
    const sep = accumulatedTextRef.current ? ' ' : '';
    accumulatedTextRef.current += sep + text.trim();
    setTranscript(accumulatedTextRef.current);
    setInterimTranscript('');
    setConfidence(100);
  }, []);

  const toggleManualMode = useCallback(() => {
    setManualMode((prev) => !prev);
  }, []);

  useEffect(() => {
    return () => {
      isStoppedRef.current = true;
      if (recognitionRef.current) { try { recognitionRef.current.stop(); } catch (e) {} }
      if (timerRef.current) clearInterval(timerRef.current);
      if (chunkTimerRef.current) clearInterval(chunkTimerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (scriptProcessorRef.current) { try { scriptProcessorRef.current.disconnect(); } catch (e) {} }
      if (audioContextRef.current) { try { audioContextRef.current.close(); } catch (e) {} }
      if (streamRef.current) { try { streamRef.current.getTracks().forEach((t) => t.stop()); } catch (e) {} }
    };
  }, []);

  return {
    isListening, isPaused, transcript, interimTranscript,
    confidence, error, duration, audioLevel, mode, manualMode,
    devices, selectedDeviceId, setSelectedDeviceId,
    startListening, stopListening, pauseListening, resumeListening,
    resetTranscript, simulateAmharicSpeech, addManualText, toggleManualMode,
  };
};
