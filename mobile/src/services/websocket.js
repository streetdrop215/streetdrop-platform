import * as SecureStore from 'expo-secure-store';

const WS_BASE_URL = process.env.EXPO_PUBLIC_WS_URL || 'wss://your-replit-url.repl.co/ws';

class WebSocketService {
  constructor() {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000;
    this.listeners = new Map();
  }

  async connect() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      const token = await SecureStore.getItemAsync('authToken');
      const url = token ? `${WS_BASE_URL}?token=${token}` : WS_BASE_URL;
      
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        console.log('WebSocket connected');
        this.reconnectAttempts = 0;
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.notifyListeners(data.type, data);
        } catch (e) {
          console.log('Failed to parse WebSocket message');
        }
      };

      this.ws.onclose = () => {
        console.log('WebSocket disconnected');
        this.attemptReconnect();
      };

      this.ws.onerror = (error) => {
        console.log('WebSocket error:', error.message);
      };
    } catch (error) {
      console.log('Failed to connect WebSocket:', error);
    }
  }

  attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => this.connect(), this.reconnectDelay);
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  sendGPSUpdate(driverId, latitude, longitude) {
    this.send({
      type: 'gps_update',
      driver_id: driverId,
      latitude,
      longitude,
      timestamp: new Date().toISOString(),
    });
  }

  subscribeToDelivery(deliveryId) {
    this.send({
      type: 'subscribe_tracking',
      delivery_id: deliveryId,
    });
  }

  addEventListener(type, callback) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, []);
    }
    this.listeners.get(type).push(callback);
  }

  removeEventListener(type, callback) {
    if (this.listeners.has(type)) {
      const listeners = this.listeners.get(type);
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  notifyListeners(type, data) {
    if (this.listeners.has(type)) {
      this.listeners.get(type).forEach((callback) => callback(data));
    }
  }
}

export default new WebSocketService();
