const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const path = require('path');
const { createServer } = require('http');
const { WebSocketServer } = require('ws');
const { initDatabase, pool } = require('./db');
const { verifyToken, findUserById } = require('./auth');

const publicRoutes = require('./routes/public');
const joinRoutes = require('./routes/join');
const membersRoutes = require('./routes/members');
const creatorRoutes = require('./routes/creator');

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use(cors());
app.use(cookieParser());
app.use(express.json());

app.use('/api/public', publicRoutes);
app.use('/api/join', joinRoutes);
app.use('/api/members', membersRoutes);
app.use('/api/creator', creatorRoutes);

const webDistPath = path.join(__dirname, '../web/dist');
app.use(express.static(webDistPath));

app.get('/{*path}', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(webDistPath, 'index.html'));
  }
});

const clients = new Map();

wss.on('connection', async (ws, req) => {
  const url = new URL(req.url, 'http://localhost');
  const token = url.searchParams.get('token');
  let user = null;

  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      user = await findUserById(decoded.id);
    }
  }

  const clientId = user?.id || `anon_${Date.now()}`;
  clients.set(clientId, { ws, user });

  ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data);

      if (message.type === 'gps_update' && user) {
        await pool.query(
          'UPDATE users SET latitude = $1, longitude = $2, updated_at = NOW() WHERE id = $3',
          [message.latitude, message.longitude, user.id]
        );

        broadcast({
          type: 'driver_location',
          driverId: user.id,
          driverName: user.name,
          latitude: message.latitude,
          longitude: message.longitude,
          timestamp: new Date().toISOString()
        });
      }

      if (message.type === 'subscribe_tracking') {
        ws.trackingDeliveryId = message.deliveryId;
      }
    } catch (error) {
      console.error('WebSocket message error:', error);
    }
  });

  ws.on('close', () => {
    clients.delete(clientId);
  });
});

function broadcast(message) {
  const data = JSON.stringify(message);
  clients.forEach(({ ws }) => {
    if (ws.readyState === ws.OPEN) {
      ws.send(data);
    }
  });
}

const PORT = process.env.PORT || 3000;

async function start() {
  await initDatabase();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`StreetDrop server running on http://0.0.0.0:${PORT}`);
  });
}

start().catch(console.error);
