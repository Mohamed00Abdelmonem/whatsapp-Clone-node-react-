import React, { useState, useEffect, useRef } from 'react';
import { Send } from 'lucide-react';

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [userName, setUserName] = useState('');
  
  const wsRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    let storedName = sessionStorage.getItem('chat_username');
    if (!storedName) {
      storedName = `User${Math.floor(Math.random() * 10000)}`;
      sessionStorage.setItem('chat_username', storedName);
    }
    setUserName(storedName);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!userName) return;

    let isSubscribed = true;

    const ws = new WebSocket('ws://localhost:5000');
    wsRef.current = ws;

    ws.onopen = () => {
      if (!isSubscribed) return;
      setIsConnected(true);
      
      ws.send(JSON.stringify({
        type: 'join',
        username: userName
      }));
    };

    ws.onmessage = (event) => {
      if (!isSubscribed) return;
      
      try {
        const parsedData = JSON.parse(event.data);
        
        setMessages((prev) => {
          if (parsedData.type === 'history') {
            return parsedData.data;
          }
          
          const isDuplicate = prev.some((msg) => msg.id === parsedData.id);
          if (isDuplicate) {
            return prev;
          }
          
          return [...prev, parsedData];
        });
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    ws.onclose = () => {
      if (!isSubscribed) return;
      setIsConnected(false);
    };

    return () => {
      isSubscribed = false;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    };
  }, [userName]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputValue.trim() || !isConnected) return;

    const payload = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      type: 'message',
      text: inputValue.trim(),
    };

    wsRef.current.send(JSON.stringify(payload));
    setInputValue('');
  };

  const formatTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="chat-container">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-title-wrapper">
          <div className="profile-pic"></div>
          <div className="chat-info">
            <span className="chat-title">Public Group Chat</span>
            <span className="chat-subtitle">
              {isConnected ? 'Tap here for group info' : 'Connecting...'}
            </span>
          </div>
        </div>
        <div className="status-badge">
          <div className={`status-indicator ${isConnected ? 'connected' : ''}`}></div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="messages-area">
        {messages.map((msg) => {
          if (msg.type === 'connection' || msg.type === 'disconnection') {
            return (
              <div key={msg.id} className="message-wrapper system">
                <div className="message-bubble">{msg.text}</div>
              </div>
            );
          }

          const isSelf = userName && msg.sender === userName;

          return (
            <div key={msg.id} className={`message-wrapper ${isSelf ? 'self' : 'other'}`}>
              <div className="message-bubble">
                {!isSelf && <div className="sender-name">{msg.sender}</div>}
                <div className="message-content">
                  <span className="message-text">{msg.text}</span>
                  <span className="timestamp">{formatTime(msg.timestamp)}</span>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form className="input-area" onSubmit={handleSendMessage}>
        <input
          type="text"
          className="message-input"
          placeholder={isConnected ? "Type a message" : "Connecting..."}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={!isConnected}
        />
        <button 
          type="submit" 
          className="send-button"
          disabled={!isConnected || !inputValue.trim()}
        >
          <Send size={24} />
        </button>
      </form>
    </div>
  );
};

export default Chat;
