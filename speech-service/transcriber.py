import logging
import numpy as np
from faster_whisper import WhisperModel
import difflib

logger = logging.getLogger(__name__)

AMHARIC_PROMPT = (
    "የኢትዮጵያ መንግሥት ሠራተኞች ስብሰባ ደቂቃ ማዕከላዊ መስርያ ባለሥልጣናት "
    "ሚኒስትር መምህር ዶክተር ፕሮፌሰር ቀን በዓል መስረካ ተወላጅ አስተዳደር "
    "የሕዝብ ተቋም የፌዴራሉ ክልል ወረዳ ክፍል መሪ ኃላፊ ተጠያቂ ማስረኛ "
    "ስራ ዘዴ በመረራ በመቀጠል በተጨማሪ በቃ በአሁኑ ጊዜ እንደተደረገ በሁሉም "
    "ባለሙያዎች ተሳትፈዋል ውሳኔ ተቀምጧል መርሃ ግብር ተዘርግቷል ድርጊት ተከናውኗል "
    "ግምገማ ተደርጓል ሀገሪቷ ሕዝባችን ህብረት ሕлюmony ልማት ልዩነት ግንኙነት "
    "ሰላም አስር ማዕከል መስሪያ ቤት ቤተሰብ ዘርፍ አጋማሽ ማኑ멘ት ሲስተም "
    "ፕሮጀክት በጀት ሪፖርት ተግባር ሂደት ዝርዝር ማጠቃለያ መረጃ ማዕከል"
)

class Transcriber:
    def __init__(self, config):
        self.config = config
        self.language = config.LANGUAGE

        logger.info(f"Loading WhisperModel: {config.WHISPER_MODEL} on {config.WHISPER_DEVICE} ({config.WHISPER_COMPUTE_TYPE})")
        try:
            self.model = WhisperModel(
                config.WHISPER_MODEL,
                device=config.WHISPER_DEVICE,
                compute_type=config.WHISPER_COMPUTE_TYPE,
                download_root="./models"
            )
            logger.info("Model loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load model: {e}")
            raise

        self.reset()

    def reset(self):
        self.segment_buffer = []
        self.previous_text = ""

    def transcribe_chunk(self, audio_data):
        if len(audio_data) < self.config.SAMPLE_RATE * 0.1:
            return {'text': '', 'segments': [], 'confidence': 0.0, 'language': self.language}

        try:
            rms = float(np.sqrt(np.mean(np.square(audio_data.astype(np.float32)))))
            if rms < 0.004:
                logger.info(f"[transcriber] skipped {len(audio_data)} samples: too quiet (rms={rms:.4f})")
                return {'text': '', 'segments': [], 'confidence': 0.0, 'language': self.language}
        except Exception:
            pass

        try:
            segments_iter, info = self.model.transcribe(
                audio_data,
                language=self.language,
                beam_size=8,
                best_of=5,
                vad_filter=True,
                vad_parameters=dict(
                    min_silence_duration_ms=200,
                    speech_pad_ms=400,
                    threshold=0.4,
                ),
                condition_on_previous_text=True,
                previous_text=self.previous_text[-200:] if self.previous_text else "",
                without_timestamps=True,
                temperature=[0.0, 0.1, 0.2, 0.3],
                compression_ratio_threshold=2.0,
                logprob_threshold=-0.8,
                no_speech_threshold=0.5,
                no_repeat_ngram_size=4,
                initial_prompt=AMHARIC_PROMPT,
                prefix=None,
                suppress_blank=True,
                suppress_tokens=[-1],
            )

            segments = []
            full_text = ""
            total_confidence = 0.0
            count = 0

            for segment in segments_iter:
                seg_text = segment.text.strip()
                if not seg_text:
                    continue
                seg_dict = {
                    'text': seg_text,
                    'start': float(segment.start),
                    'end': float(segment.end),
                    'confidence': float(1 - segment.no_speech_prob)
                }
                segments.append(seg_dict)
                full_text += seg_text + " "
                total_confidence += float(1 - segment.no_speech_prob)
                count += 1

            avg_confidence = float(total_confidence / count) if count > 0 else 0.0
            full_text = full_text.strip()

            if full_text:
                self.previous_text = full_text

            return {
                'text': full_text,
                'segments': segments,
                'confidence': avg_confidence,
                'language': info.language
            }

        except Exception as e:
            logger.error(f"Transcription error: {e}")
            return {'text': '', 'segments': [], 'confidence': 0.0, 'language': self.language}

    def merge_segments(self, new_text, previous_text):
        if not previous_text:
            return new_text
        if not new_text:
            return previous_text

        min_overlap = 2
        max_overlap = min(len(previous_text), len(new_text))
        best_overlap_idx = 0

        for i in range(min_overlap, max_overlap + 1):
            suffix = previous_text[-i:]
            prefix = new_text[:i]
            matcher = difflib.SequenceMatcher(None, suffix, prefix)
            ratio = matcher.ratio()
            if ratio > 0.75:
                best_overlap_idx = i

        if best_overlap_idx > 0:
            return previous_text + " " + new_text[best_overlap_idx:].strip()

        return previous_text + " " + new_text

    def get_model_info(self):
        return {
            "model": self.config.WHISPER_MODEL,
            "device": self.config.WHISPER_DEVICE,
            "compute_type": self.config.WHISPER_COMPUTE_TYPE
        }
