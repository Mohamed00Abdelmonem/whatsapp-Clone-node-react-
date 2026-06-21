/**
 * Creates a standard message object to be broadcasted to all clients.
 * @param {string} type - The type of message (e.g., 'message', 'connection', 'disconnection').
 * @param {string} text - The content of the message.
 * @param {string} sender - The name or identifier of the sender.
 * @returns {object} The formatted message object.
 */
function createMessage(type, text, sender = 'System') {
  return {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    type,
    text,
    sender,
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  createMessage
};
