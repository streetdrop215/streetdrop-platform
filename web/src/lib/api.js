const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

function setToken(token) {
  localStorage.setItem('token', token);
}

function clearToken() {
  localStorage.removeItem('token');
}

function getUser() {
  const data = localStorage.getItem('user');
  return data ? JSON.parse(data) : null;
}

function setUser(user) {
  localStorage.setItem('user', JSON.stringify(user));
}

function clearUser() {
  localStorage.removeItem('user');
}

async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

export const api = {
  getToken,
  setToken,
  clearToken,
  getUser,
  setUser,
  clearUser,

  async register(userData) {
    const data = await request('/join/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
    setToken(data.token);
    setUser(data.user);
    return data;
  },

  async login(email, password) {
    const data = await request('/join/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setToken(data.token);
    setUser(data.user);
    return data;
  },

  logout() {
    clearToken();
    clearUser();
  },

  async getProfile() {
    return request('/members/profile');
  },

  async updateProfile(data) {
    return request('/members/profile', {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  async getDeliveries() {
    return request('/members/deliveries');
  },

  async createDelivery(data) {
    return request('/members/deliveries', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async updateDeliveryStatus(id, status) {
    return request(`/members/deliveries/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  },

  async updateLocation(latitude, longitude) {
    return request('/members/location', {
      method: 'POST',
      body: JSON.stringify({ latitude, longitude })
    });
  },

  async updateStatus(status) {
    return request('/members/status', {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  },

  async getEarnings() {
    return request('/members/earnings');
  },

  async getStats() {
    return request('/public/stats');
  },

  async trackDelivery(code) {
    return request(`/public/track/${code}`);
  },

  async getCreatorStats() {
    return request('/creator/stats');
  },

  async getUsers(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    return request(`/creator/users${params ? `?${params}` : ''}`);
  },

  async updateUserStatus(userId, status) {
    return request(`/creator/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  },

  async getCreatorDeliveries() {
    return request('/creator/deliveries');
  },

  async getAvailableDrivers() {
    return request('/creator/drivers/available');
  },

  async assignDriver(deliveryId, driverId) {
    return request(`/creator/deliveries/${deliveryId}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ driverId })
    });
  }
};

export default api;
