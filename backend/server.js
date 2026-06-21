const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const cors = require('cors');
const { setupWebSocket } = require('./websocket/handlers');

const app = express();
const server = http.createServer(app);

// Use CORS for any necessary REST API routes
app.use(cors());
app.use(express.json());

// Initialize WebSocket server
const wss = new WebSocketServer({ server });

// Setup WebSocket event handlers
setupWebSocket(wss);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`WebSocket server is running on ws://localhost:${PORT}`);
});
