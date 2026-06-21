const { WebSocket } = require('ws');
const { createMessage } = require('../utils/helpers');

// In-memory store for chat messages
const messages = [];

// Keep track of connected clients (ws -> username)
const clients = new Map();

/**
 * Sets up WebSocket events.
 * @param {WebSocketServer} wss - The WebSocket server instance.
 */
function setupWebSocket(wss) {
  wss.on('connection', (ws) => {
    console.log('New WebSocket connection established.');
    
    // Add client with a null username initially
    clients.set(ws, null);

    // Send the history of messages to the newly connected user
    ws.send(JSON.stringify({ type: 'history', data: messages }));

    // Listen for incoming messages from the client
    ws.on('message', (data) => {
      try {
        const parsedData = JSON.parse(data);
        
        // Handle user join event
        if (parsedData.type === 'join' && parsedData.username) {
          const { username } = parsedData;
          
          // Only broadcast if this connection hasn't formally joined yet
          if (!clients.get(ws)) {
            clients.set(ws, username);
            console.log(`${username} joined.`);
            
            const connectMessage = createMessage('connection', `${username} joined the chat.`);
            messages.push(connectMessage);
            broadcast(connectMessage);
          }
        }
        
        // Handle standard chat messages
        else if (parsedData.type === 'message' && parsedData.text) {
          // If the user hasn't explicitly joined, fallback to "Anonymous"
          const sender = clients.get(ws) || 'Anonymous';
          
          // Use the client-provided ID if available to help deduplication, else generate one
          const newMsg = createMessage('message', parsedData.text, sender);
          if (parsedData.id) {
            newMsg.id = parsedData.id;
          }
          
          // Store the message in memory
          messages.push(newMsg);
          
          // Keep only the last 100 messages to prevent memory overflow
          if (messages.length > 100) {
            messages.shift();
          }

          // Broadcast the new message to all clients
          broadcast(newMsg);
        }
      } catch (err) {
        console.error('Error parsing message:', err);
      }
    });

    // Handle client disconnection
    ws.on('close', () => {
      const username = clients.get(ws);
      console.log(`Connection closed for ${username || 'Unknown User'}.`);
      
      clients.delete(ws);

      // Only broadcast disconnection if they had formally joined
      if (username) {
        const disconnectMessage = createMessage('disconnection', `${username} left the chat.`);
        messages.push(disconnectMessage);
        broadcast(disconnectMessage);
      }
    });
  });

  /**
   * Broadcasts a message object to all connected and open clients.
   * @param {object} messageObj - The message object to broadcast.
   */
  function broadcast(messageObj) {
    const payload = JSON.stringify(messageObj);
    for (const [client] of clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }
}

module.exports = {
  setupWebSocket
};
