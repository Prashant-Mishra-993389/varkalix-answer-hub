
import React, { useState } from 'react';
import { Send, Sparkles, Paperclip } from 'lucide-react';
import InteractiveBackground from './InteractiveBackground';

const ChatInterface: React.FC = () => {
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      // Handle message submission here
      console.log('Submitting message:', message);
      setMessage('');
    }
  };

  return (
    <>
      <InteractiveBackground />
      
      <div className="flex flex-col h-full relative z-10">
        {/* Header greeting */}
        <div className="flex-1 flex flex-col items-center justify-center">
          <h1 className="text-4xl font-bold mb-8 text-foreground">Hey! Raf</h1>
          
          {/* Conversation starters */}
          <div className="conversation-starters grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl w-full px-4">
            <div className="starter-card">
              <h3 className="starter-title">Content Help</h3>
              <p className="starter-description">Help with me create a Presentation</p>
            </div>
            
            <div className="starter-card">
              <h3 className="starter-title">Suggestions</h3>
              <p className="starter-description">Help with me Ideas</p>
            </div>
            
            <div className="starter-card">
              <h3 className="starter-title">Job Application</h3>
              <p className="starter-description">Help with me apply for job application</p>
            </div>
          </div>
        </div>
        
        {/* Chat input */}
        <div className="px-4 py-6 max-w-4xl w-full mx-auto">
          <form onSubmit={handleSubmit} className="chat-input-container">
            <div className="input-wrapper">
              <div className="input-icon">
                <Sparkles className="h-4 w-4 text-muted-foreground" />
              </div>
              
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask me anything......"
                className="chat-input"
              />
              
              <div className="input-actions">
                <button type="button" className="input-action-button">
                  <Paperclip className="h-5 w-5" />
                </button>
                
                <button 
                  type="submit" 
                  disabled={!message.trim()} 
                  className="send-button"
                >
                  <Send className="h-5 w-5" />
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default ChatInterface;
