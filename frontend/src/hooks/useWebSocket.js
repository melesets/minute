import { useState, useRef, useCallback, useEffect } from 'react';
import TranscriptionWebSocket from '../services/websocket';

export const useWebSocket = (url = `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws/transcribe`) => {
  const [isConnected, setIsConnected] = useState(false);
  const [partialText, setPartialText] = useState('');
  const [finalText, setFinalText] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [error, setError] = useState(null);
  
  const wsRef = useRef(null);

  const connect = useCallback(() => {
    if (!url) return;
    if (!wsRef.current) {
      wsRef.current = new TranscriptionWebSocket(url);
      
      wsRef.current.on('connected', () => { setIsConnected(true); setError(null); });
      wsRef.current.on('disconnected', () => { setIsConnected(false); });
      wsRef.current.on('partial_result', (data) => {
        setPartialText(data.text);
        if (data.confidence) setConfidence(data.confidence);
      });
      wsRef.current.on('final_result', (data) => {
        setFinalText(data.text);
        setPartialText('');
        if (data.confidence) setConfidence(data.confidence);
      });
    }
    wsRef.current.connect();
  }, [url]);

  const disconnect = useCallback(() => {
    if (wsRef.current) wsRef.current.disconnect();
  }, []);

  const sendAudioChunk = useCallback((base64Audio) => {
    if (wsRef.current && isConnected) {
      wsRef.current.send({ type: 'audio_chunk', data: base64Audio });
    }
  }, [isConnected]);

  const startTranscription = useCallback(() => {
    if (wsRef.current && isConnected) {
      wsRef.current.send({ type: 'start', config: { language: 'am' } });
      setPartialText('');
      setFinalText('');
    }
  }, [isConnected]);

  const stopTranscription = useCallback(() => {
    if (wsRef.current && isConnected) {
      wsRef.current.send({ type: 'stop' });
    }
  }, [isConnected]);

  useEffect(() => {
    return () => { if (wsRef.current) wsRef.current.disconnect(); };
  }, []);

  return { connect, disconnect, startTranscription, stopTranscription, sendAudioChunk, isConnected, partialText, finalText, confidence, error };
};
