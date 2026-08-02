import asyncio
import base64
import json
import logging
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from typing import Dict

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import config
from audio_processor import AudioProcessor
from transcriber import Transcriber

logging.basicConfig(level=config.LOG_LEVEL.upper(), format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = FastAPI(title="Amharic Speech Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

executor = ThreadPoolExecutor(max_workers=1)

global_transcriber = None
http_audio_processor = None

@app.on_event("startup")
async def startup_event():
    global global_transcriber, http_audio_processor
    logger.info("Starting up Amharic Speech Service...")
    global_transcriber = Transcriber(config)
    http_audio_processor = AudioProcessor(sample_rate=config.SAMPLE_RATE, vad_aggressiveness=config.VAD_AGGRESSIVENESS)

@app.get("/")
async def root():
    return {"status": "ok", "service": "Amharic Speech Service"}

@app.post("/transcribe")
async def transcribe_http(request_body: dict):
    audio_b64 = request_body.get("audio")
    audio_format = request_body.get("format", "wav")
    if not audio_b64:
        return {"text": "", "error": "No audio data"}

    try:
        raw_audio = base64.b64decode(audio_b64)
        logger.info(f"[transcribe] received {len(raw_audio)} bytes (format={audio_format})")
        audio_data = http_audio_processor.decode_audio(raw_audio, format=audio_format)
        logger.info(f"[transcribe] decoded -> {len(audio_data)} float samples ({len(audio_data)/config.SAMPLE_RATE:.2f}s @ {config.SAMPLE_RATE})")
        if len(audio_data) == 0:
            logger.warning("[transcribe] audio decoded to 0 samples")
            return {"text": ""}

        # Full preprocessing pipeline
        audio_data = http_audio_processor.full_preprocess(audio_data)

        loop = asyncio.get_running_loop()
        result = await loop.run_in_executor(
            executor,
            global_transcriber.transcribe_chunk,
            audio_data
        )
        logger.info(f"[transcribe] model returned: text={result.get('text','')!r} confidence={result.get('confidence',0):.2f}")
        return {"text": result.get("text", "")}
    except Exception as e:
        logger.error(f"HTTP transcribe error: {e}", exc_info=True)
        return {"text": "", "error": str(e)}

@app.get("/health")
async def health():
    if global_transcriber:
        return {"status": "healthy", "model_info": global_transcriber.get_model_info()}
    return {"status": "unhealthy", "reason": "Model not loaded"}

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

manager = ConnectionManager()

@app.websocket("/ws/transcribe")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)

    audio_processor = AudioProcessor(sample_rate=config.SAMPLE_RATE, vad_aggressiveness=config.VAD_AGGRESSIVENESS)
    session_text = ""
    overlap_buffer = np.array([], dtype=np.float32)

    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                msg_type = msg.get("type")

                if msg_type == "start":
                    if global_transcriber:
                        global_transcriber.reset()
                        session_text = ""
                        await websocket.send_json({
                            "type": "ready",
                            "model_info": global_transcriber.get_model_info()
                        })
                    else:
                        await websocket.send_json({"type": "error", "message": "Transcriber not initialized"})

                elif msg_type == "audio_chunk":
                    if not global_transcriber:
                        continue

                    audio_b64 = msg.get("data")
                    if not audio_b64:
                        continue

                    audio_format = msg.get("format", "wav")
                    skip_vad = msg.get("skip_vad", False)
                    raw_audio = base64.b64decode(audio_b64)

                    audio_data = audio_processor.decode_audio(raw_audio, format=audio_format)
                    if len(audio_data) == 0:
                        continue

                    # Full preprocessing pipeline
                    audio_data = audio_processor.full_preprocess(audio_data)

                    mic_level = audio_processor.compute_rms_level(audio_data)
                    await websocket.send_json({"type": "mic_level", "level": float(mic_level)})

                    # Add overlap from previous chunk for word-boundary continuity
                    if overlap_buffer is not None and len(overlap_buffer) > 0:
                        audio_data = np.concatenate([overlap_buffer, audio_data])
                        overlap_buffer = None

                    # Keep last 0.3s as overlap for next chunk
                    overlap_samples = int(config.SAMPLE_RATE * 0.3)
                    if len(audio_data) > overlap_samples:
                        overlap_buffer = audio_data[-overlap_samples:].copy()
                        audio_data = audio_data[:-overlap_samples]

                    if skip_vad:
                        voiced_data = audio_data
                    else:
                        voiced_data = audio_processor.apply_vad(audio_data)

                    if len(voiced_data) > 0:
                        loop = asyncio.get_running_loop()
                        result = await loop.run_in_executor(
                            executor,
                            global_transcriber.transcribe_chunk,
                            voiced_data
                        )

                        if result['text']:
                            await websocket.send_json({
                                "type": "partial_result",
                                "text": result['text'],
                                "confidence": result['confidence'],
                            })

                            session_text = global_transcriber.merge_segments(result['text'], session_text)
                            await websocket.send_json({
                                "type": "final_result",
                                "text": session_text,
                                "segments": result['segments'],
                                "confidence": result['confidence']
                            })

                elif msg_type == "stop":
                    # Flush overlap buffer
                    if overlap_buffer is not None and len(overlap_buffer) > 0:
                        rms = float(np.sqrt(np.mean(np.square(overlap_buffer.astype(np.float32)))))
                        if rms > 0.004:
                            loop = asyncio.get_running_loop()
                            result = await loop.run_in_executor(
                                executor,
                                global_transcriber.transcribe_chunk,
                                overlap_buffer
                            )
                            if result['text']:
                                session_text = global_transcriber.merge_segments(result['text'], session_text)

                    await websocket.send_json({
                        "type": "final_result",
                        "text": session_text,
                        "segments": [],
                        "confidence": 1.0
                    })
                    await websocket.send_json({"type": "stopped"})
                    break

            except json.JSONDecodeError:
                await websocket.send_json({"type": "error", "message": "Invalid JSON format"})
            except Exception as e:
                logger.error(f"Error processing message: {e}")
                await websocket.send_json({"type": "error", "message": str(e)})

    except WebSocketDisconnect:
        manager.disconnect(websocket)
        logger.info("WebSocket disconnected")
    except Exception as e:
        manager.disconnect(websocket)
        logger.error(f"WebSocket error: {e}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=config.HOST, port=config.PORT, log_level=config.LOG_LEVEL)
