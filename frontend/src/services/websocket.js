class TranscriptionWebSocket {
  constructor(url) {
    this.url = url;
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 3;
    this.listeners = new Map();
    this.shouldReconnect = false;
  }

  connect() {
    // Don't connect if already connected
    if (this.ws && this.ws.readyState === WebSocket.OPEN) return;
    
    this.shouldReconnect = true;
    
    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.emit('connected', null);
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.emit('message', data);
          if (data.type) this.emit(data.type, data);
        } catch (e) {
          console.warn('Failed to parse WS message', e);
        }
      };

      this.ws.onclose = () => {
        this.emit('disconnected', null);
        if (this.shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          const delay = Math.min(5000, 1000 * Math.pow(2, this.reconnectAttempts));
          setTimeout(() => {
            if (this.shouldReconnect) this.connect();
          }, delay);
        }
      };

      this.ws.onerror = () => {
        // Silently handle - onclose will fire after this
      };
    } catch (e) {
      console.warn('WebSocket connection failed:', e);
    }
  }

  disconnect() {
    this.shouldReconnect = false;
    this.reconnectAttempts = this.maxReconnectAttempts; // Prevent any reconnection
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(typeof data === 'string' ? data : JSON.stringify(data));
      return true;
    }
    return false;
  }

  on(event, callback) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(callback);
    return () => {
      const cbs = this.listeners.get(event);
      if (cbs) this.listeners.set(event, cbs.filter(cb => cb !== callback));
    };
  }

  emit(event, data) {
    const cbs = this.listeners.get(event);
    if (cbs) cbs.forEach(cb => cb(data));
  }
}

export default TranscriptionWebSocket;
