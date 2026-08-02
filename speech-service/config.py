import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    WHISPER_MODEL = os.getenv("WHISPER_MODEL", "medium")
    WHISPER_DEVICE = os.getenv("WHISPER_DEVICE", "cpu")
    WHISPER_COMPUTE_TYPE = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
    LANGUAGE = os.getenv("LANGUAGE", "am")
    SAMPLE_RATE = int(os.getenv("SAMPLE_RATE", "16000"))
    CHUNK_DURATION = int(os.getenv("CHUNK_DURATION", "1"))
    VAD_AGGRESSIVENESS = int(os.getenv("VAD_AGGRESSIVENESS", "2"))
    SILENCE_THRESHOLD = float(os.getenv("SILENCE_THRESHOLD", "0.25"))
    HOST = os.getenv("HOST", "0.0.0.0")
    PORT = int(os.getenv("PORT", "8000"))
    LOG_LEVEL = os.getenv("LOG_LEVEL", "info")

config = Config()
