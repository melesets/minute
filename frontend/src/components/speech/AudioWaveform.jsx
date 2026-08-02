import React, { useRef, useEffect } from 'react';

const AudioWaveform = ({ isActive, audioLevel = 0 }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      // STRICT CHECK: If inactive or no audio input (silence), render a flat silent line
      const hasRealSound = isActive && audioLevel > 2;

      if (!hasRealSound) {
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.strokeStyle = '#374151'; // dark gray flat line
        ctx.lineWidth = 1.5;
        ctx.stroke();
        return;
      }

      // STRICTLY PROPORTIONAL TO REAL MICROPHONE ENERGY
      // Amplitude is 0 when audioLevel is 0, and expands up to max height when sound is input
      const amplitude = (audioLevel / 100) * (height / 2.2);

      ctx.beginPath();
      ctx.lineWidth = 2;
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, '#10b981');   // emerald
      gradient.addColorStop(0.5, '#06b6d4'); // cyan
      gradient.addColorStop(1, '#3b82f6');   // blue
      ctx.strokeStyle = gradient;

      const time = Date.now() * 0.008;

      for (let x = 0; x < width; x++) {
        // Modulation based on actual sound volume
        const wave1 = Math.sin(x * 0.08 + time) * amplitude;
        const wave2 = Math.cos(x * 0.15 - time * 1.2) * (amplitude * 0.4);
        const y = height / 2 + wave1 + wave2;

        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    };

    render();

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [isActive, audioLevel]);

  return (
    <canvas 
      ref={canvasRef} 
      width={160} 
      height={32} 
      className="rounded-lg bg-gray-950 p-1 border border-gray-800"
    />
  );
};

export default AudioWaveform;
