import io
import logging
import numpy as np
import webrtcvad
from pydub import AudioSegment

logger = logging.getLogger(__name__)

class AudioProcessor:
    def __init__(self, sample_rate=16000, vad_aggressiveness=2):
        self.sample_rate = sample_rate
        self.vad = webrtcvad.Vad(vad_aggressiveness)
        logger.info(f"AudioProcessor: SR={self.sample_rate}, VAD={vad_aggressiveness}")

    def decode_audio(self, raw_bytes, format='webm'):
        try:
            audio = AudioSegment.from_file(io.BytesIO(raw_bytes), format=format)
            if audio.frame_rate != self.sample_rate:
                audio = audio.set_frame_rate(self.sample_rate)
            if audio.channels != 1:
                audio = audio.set_channels(1)
            samples = np.array(audio.get_array_of_samples(), dtype=np.float32)
            samples = samples / (2**15)
            return samples
        except Exception as e:
            logger.error(f"Error decoding audio: {e}")
            return np.array([], dtype=np.float32)

    def apply_vad(self, audio_data):
        try:
            int16_data = (audio_data * (2**15)).astype(np.int16)
            raw_bytes = int16_data.tobytes()
            frame_duration_ms = 20
            frame_size = int(self.sample_rate * frame_duration_ms / 1000) * 2
            voiced_frames = bytearray()
            for i in range(0, len(raw_bytes), frame_size):
                frame = raw_bytes[i:i+frame_size]
                if len(frame) < frame_size:
                    break
                if self.vad.is_speech(frame, self.sample_rate):
                    voiced_frames.extend(frame)
            if not voiced_frames:
                return np.array([], dtype=np.float32)
            voiced_data = np.frombuffer(voiced_frames, dtype=np.int16).astype(np.float32) / (2**15)
            return voiced_data
        except Exception as e:
            logger.error(f"Error in VAD: {e}")
            return audio_data

    def detect_silence(self, audio_data, threshold_db=-45, min_duration=0.3):
        frame_length = int(self.sample_rate * 0.03)
        threshold_linear = 10 ** (threshold_db / 20)
        silence_segments = []
        is_silent = False
        start_idx = 0
        for i in range(0, len(audio_data), frame_length):
            frame = audio_data[i:i+frame_length]
            if len(frame) == 0:
                break
            rms = np.sqrt(np.mean(frame**2))
            if rms < threshold_linear:
                if not is_silent:
                    is_silent = True
                    start_idx = i
            else:
                if is_silent:
                    is_silent = False
                    duration = (i - start_idx) / self.sample_rate
                    if duration >= min_duration:
                        silence_segments.append((start_idx / self.sample_rate, i / self.sample_rate))
        return silence_segments

    def normalize_audio(self, audio_data):
        if len(audio_data) == 0:
            return audio_data
        max_amp = np.max(np.abs(audio_data))
        if max_amp > 0:
            normalized = audio_data / max_amp
            return normalized * 0.95
        return audio_data

    def amplify_audio(self, audio_data, gain=2.0):
        if len(audio_data) == 0:
            return audio_data
        amplified = audio_data * gain
        max_amp = np.max(np.abs(amplified))
        if max_amp > 1.0:
            amplified = amplified / max_amp * 0.95
        return amplified

    def high_pass_filter(self, audio_data, cutoff_hz=80):
        """Remove low-frequency rumble below speech range."""
        if len(audio_data) < 4:
            return audio_data
        rc = 1.0 / (2 * np.pi * cutoff_hz)
        dt = 1.0 / self.sample_rate
        alpha = rc / (rc + dt)
        filtered = np.zeros_like(audio_data)
        filtered[0] = audio_data[0]
        for i in range(1, len(audio_data)):
            filtered[i] = alpha * (filtered[i-1] + audio_data[i] - audio_data[i-1])
        return filtered

    def noise_gate(self, audio_data, threshold_db=-40):
        """Zero out audio below noise floor to clean up background."""
        threshold_linear = 10 ** (threshold_db / 20)
        frame_length = int(self.sample_rate * 0.02)
        result = audio_data.copy()
        for i in range(0, len(audio_data), frame_length):
            frame = audio_data[i:i+frame_length]
            if len(frame) == 0:
                break
            rms = np.sqrt(np.mean(frame**2))
            if rms < threshold_linear:
                result[i:i+frame_length] = 0.0
        return result

    def dynamic_range_compression(self, audio_data, threshold=0.3, ratio=4.0):
        """Compress dynamic range so quiet speech is louder and loud speech is controlled."""
        if len(audio_data) == 0:
            return audio_data
        compressed = audio_data.copy()
        abs_audio = np.abs(compressed)
        mask = abs_audio > threshold
        if np.any(mask):
            excess = abs_audio[mask] - threshold
            compressed_excess = excess / ratio
            sign = np.sign(compressed[mask])
            compressed[mask] = sign * (threshold + compressed_excess)
        return compressed

    def pre_emphasis(self, audio_data, coeff=0.95):
        """Apply pre-emphasis filter to boost higher frequencies (consonants)."""
        if len(audio_data) < 2:
            return audio_data
        result = np.zeros_like(audio_data)
        result[0] = audio_data[0]
        for i in range(1, len(audio_data)):
            result[i] = audio_data[i] - coeff * audio_data[i-1]
        return result

    def trim_silence(self, audio_data, threshold_db=-45):
        threshold_linear = 10 ** (threshold_db / 20)
        start_idx = 0
        for i in range(len(audio_data)):
            if abs(audio_data[i]) > threshold_linear:
                start_idx = i
                break
        end_idx = len(audio_data)
        for i in range(len(audio_data)-1, -1, -1):
            if abs(audio_data[i]) > threshold_linear:
                end_idx = i + 1
                break
        if start_idx >= end_idx:
            return np.array([], dtype=np.float32)
        return audio_data[start_idx:end_idx]

    def compute_rms_level(self, audio_data):
        if len(audio_data) == 0:
            return 0.0
        rms = np.sqrt(np.mean(audio_data**2))
        level = min(1.0, rms * 4.0)
        return level

    def resample(self, audio_data, orig_sr, target_sr=16000):
        if orig_sr == target_sr:
            return audio_data
        try:
            duration = len(audio_data) / orig_sr
            target_length = int(duration * target_sr)
            x_orig = np.linspace(0, duration, len(audio_data))
            x_target = np.linspace(0, duration, target_length)
            return np.interp(x_target, x_orig, audio_data).astype(np.float32)
        except Exception as e:
            logger.error(f"Error resampling: {e}")
            return audio_data

    def full_preprocess(self, audio_data):
        """Complete preprocessing pipeline for maximum transcription accuracy."""
        if len(audio_data) == 0:
            return audio_data

        # 1. High-pass filter: remove low rumble
        audio_data = self.high_pass_filter(audio_data, cutoff_hz=80)

        # 2. Pre-emphasis: boost consonants
        audio_data = self.pre_emphasis(audio_data, coeff=0.95)

        # 3. Dynamic range compression: boost quiet speech
        audio_data = self.dynamic_range_compression(audio_data, threshold=0.2, ratio=3.0)

        # 4. Amplify
        audio_data = self.amplify_audio(audio_data, gain=2.0)

        # 5. Noise gate: remove background noise
        audio_data = self.noise_gate(audio_data, threshold_db=-38)

        # 6. Normalize
        audio_data = self.normalize_audio(audio_data)

        return audio_data
