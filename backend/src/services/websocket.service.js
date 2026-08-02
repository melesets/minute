const WebSocket = require('ws');

const setupWebSocketServer = (server) => {
  const wss = new WebSocket.Server({ server, path: '/ws/transcribe' });

  wss.on('connection', (ws) => {
    console.log('Client connected for transcription');

    let pythonWs = null;
    let pythonReady = false;

    const connectToPython = () => {
      try {
        pythonWs = new WebSocket(process.env.SPEECH_SERVICE_URL || 'ws://localhost:8000/ws/transcribe');

        const connectTimeout = setTimeout(() => {
          if (!pythonReady) {
            console.warn('Python speech service connection timeout');
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'error', message: 'Speech service unavailable' }));
            }
            if (pythonWs) { try { pythonWs.close(); } catch (e) {} }
          }
        }, 5000);

        pythonWs.on('open', () => {
          pythonReady = true;
          clearTimeout(connectTimeout);
          console.log('Connected to Python speech service');
        });

        pythonWs.on('message', (data) => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(data.toString());
          }
        });

        pythonWs.on('error', (err) => {
          console.error('Python WS error:', err.message || err);
          pythonReady = false;
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'error', message: 'Speech service connection error' }));
          }
        });

        pythonWs.on('close', () => {
          console.log('Python speech service disconnected');
          pythonReady = false;
        });
      } catch (e) {
        console.error('Failed to connect to Python service:', e.message);
        pythonReady = false;
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'error', message: 'Speech service unavailable' }));
        }
      }
    };

    connectToPython();

    ws.on('message', (message) => {
      if (pythonWs && pythonReady && pythonWs.readyState === WebSocket.OPEN) {
        pythonWs.send(message);
      }
    });

    ws.on('close', () => {
      console.log('Client disconnected from transcription');
      if (pythonWs) {
        try { pythonWs.close(); } catch (e) {}
        pythonWs = null;
      }
    });

    ws.on('error', (err) => {
      console.error('Client WS error:', err);
    });
  });

  return wss;
};

module.exports = setupWebSocketServer;
