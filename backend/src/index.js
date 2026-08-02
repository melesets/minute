const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const setupWebSocketServer = require('./services/websocket.service');

dotenv.config();

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(morgan('dev'));

// Serve frontend build
const frontendPath = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendPath, { maxAge: 0, etag: false, lastModified: false }));

// API routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/users.routes'));
app.use('/api/units', require('./routes/units.routes'));
app.use('/api/meetings', require('./routes/meetings.routes'));
app.use('/api/minutes', require('./routes/minutes.routes'));
app.use('/api/signatures', require('./routes/signatures.routes'));
app.use('/api/search', require('./routes/search.routes'));
app.use('/api/action-items', require('./routes/action-items.routes'));

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// HTTP transcription endpoint
app.post('/api/transcribe', async (req, res) => {
  const { audio, format } = req.body;
  const t0 = Date.now();
  const kb = audio ? Math.round((audio.length * 0.75) / 1024) : 0; // base64 ~0.75 bytes per char
  console.log(`[transcribe] incoming: format=${format || 'undefined'}, audio_b64_len=${audio ? audio.length : 0}, ~${kb}kB decoded`);
  if (!audio) {
    console.log('[transcribe] FAIL: no "audio" field in request body');
    return res.status(400).json({ error: 'No audio data' });
  }

  const pythonUrl = (process.env.SPEECH_SERVICE_URL || 'http://localhost:8000').replace('ws://', 'http://').replace('/ws/transcribe', '');
  const pythonEndpoint = `${pythonUrl}/transcribe`;
  console.log(`[transcribe] forwarding to ${pythonEndpoint} (format=${format || 'wav'})`);

  try {
    const response = await fetch(pythonEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio, format: format || 'wav' }),
      signal: AbortSignal.timeout(120000),
    });
    const rt = Date.now() - t0;
    console.log(`[transcribe] python responded status=${response.status} in ${rt}ms`);
    if (!response.ok) {
      const bodyText = await response.text();
      console.log(`[transcribe] python error body: ${bodyText}`);
    }
    const data = await response.json();
    const text = (data.text || '').trim();
    console.log(`[transcribe] result (${rt}ms): ${text ? `"${text}"` : '(EMPTY)'}`);
    res.json({ text });
  } catch (err) {
    console.log(`[transcribe] ERROR after ${Date.now() - t0}ms:`, err.name, err.message);
    res.status(500).json({ error: err.message });
  }
});

// SPA fallback
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api') && !req.path.startsWith('/ws')) {
    res.sendFile(path.join(frontendPath, 'index.html'));
  }
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 3001;

// HTTPS server
const keyPath = path.join(__dirname, '../certs/key.pem');
const certPath = path.join(__dirname, '../certs/cert.pem');

if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
  const httpsServer = https.createServer({
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
  }, app);
  setupWebSocketServer(httpsServer);
  httpsServer.listen(PORT, '0.0.0.0', () => {
    console.log(`HTTPS server running at https://0.0.0.0:${PORT}`);
  });
} else {
  // Fallback to HTTP
  const httpServer = http.createServer(app);
  setupWebSocketServer(httpServer);
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`HTTP server running at http://0.0.0.0:${PORT}`);
  });
}
