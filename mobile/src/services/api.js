import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://your-replit-url.repl.co';

class ApiService {
  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  async getToken() {
    try {
      return await SecureStore.getItemAsync('authToken');
    } catch {
      return null;
    }
  }

  async setToken(token) {
    await SecureStore.setItemAsync('authToken', token);
  }

  async removeToken() {
    await SecureStore.deleteItemAsync('authToken');
  }

  async request(endpoint, options = {}) {
    const token = await this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  }

  async login(email, password, userType) {
    const data = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, user_type: userType }),
    });
    if (data.token) {
      await this.setToken(data.token);
    }
    return data;
  }

  async register(userData) {
    const data = await this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    if (data.token) {
      await this.setToken(data.token);
    }
    return data;
  }

  async logout() {
    await this.removeToken();
  }

  async getProfile() {
    return this.request('/api/auth/me');
  }

  async getDeliveries() {
    return this.request('/api/deliveries');
  }

  async getDeliveryByTracking(code) {
    return this.request(`/api/deliveries/track/${code}`);
  }

  async createDelivery(deliveryData) {
    return this.request('/api/deliveries', {
      method: 'POST',
      body: JSON.stringify(deliveryData),
    });
  }

  async updateDeliveryStatus(id, status) {
    return this.request(`/api/deliveries/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async rateDelivery(id, rating, feedback) {
    return this.request(`/api/deliveries/${id}/rate`, {
      method: 'POST',
      body: JSON.stringify({ rating, feedback }),
    });
  }

  async getDriverDeliveries(driverId) {
    return this.request(`/api/drivers/${driverId}/deliveries`);
  }

  async updateDriverStatus(driverId, status) {
    return this.request(`/api/drivers/${driverId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async getMerchantStats(merchantId) {
    return this.request(`/api/merchants/${merchantId}/stats`);
  }

  async getMerchantDeliveries(merchantId) {
    return this.request(`/api/merchants/${merchantId}/deliveries`);
  }

  async getNotifications() {
    return this.request('/api/notifications');
  }

  async markNotificationRead(id) {
    return this.request(`/api/notifications/${id}/read`, {
      method: 'PATCH',
    });
  }
}

export default new ApiService();
