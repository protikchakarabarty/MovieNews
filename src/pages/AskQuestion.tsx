import { useState, useRef, useEffect } from 'react';
import { setGeminiApiKey, getGeminiApiKey } from '../api/gemini';
import { askMovieAI } from '../services/movieAiService';
import './AskQuestion.css';

interface Message {
  role: 'user' | 'ai';
  text: string;
}

const suggestedQuestions = [
  'Tell me about The Dark Knight',
  'What is the IMDb rating of Inception?',
  'Who is the director of Oppenheimer?',
  'What is the story of Interstellar?',
  'Who is in the cast of Dune?',
  'What is the box office collection of Avatar?',
];

export default function AskQuestion() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(getGeminiApiKey() || '');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleAsk = async (question: string) => {
    if (!question.trim() || loading) return;

    const userMessage: Message = { role: 'user', text: question };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const answer = await askMovieAI(question);
      const aiMessage: Message = { role: 'ai', text: answer };
      setMessages(prev => [...prev, aiMessage]);
    } catch (err) {
      const aiMessage: Message = {
        role: 'ai',
        text: 'Sorry, an error occurred while fetching your answer. Please try again.',
      };
      setMessages(prev => [...prev, aiMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveKey = () => {
    setGeminiApiKey(apiKeyInput);
    setShowSettings(false);
  };

  return (
    <div className="ask-page">
      <div className="page-header">
        <div className="page-header-content">
          <div className="ask-header-row">
            <div>
              <h1 className="page-title">Ask Question</h1>
              <p className="page-subtitle">Ask anything about movies and series — answers powered by live TMDb data</p>
            </div>
            <button className="settings-btn" onClick={() => setShowSettings(!showSettings)} title="API Settings">
              <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 15.6 12 3.611 3.611 0 0 1 12 15.6z" />
              </svg>
              <span className={`settings-label ${getGeminiApiKey() ? 'settings-label-configured' : ''}`}>
                {getGeminiApiKey() ? 'API Key ✓' : 'API Key'}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="page-body ask-body">
        {showSettings && (
          <div className="api-settings">
            <h3>Gemini API Configuration</h3>
            <p>Enter your Gemini API key to enable AI answers. Get a free key from <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio</a>.</p>
            <div className="api-key-form">
              <input
                type="password"
                className="api-key-input"
                placeholder="Enter your Gemini API key"
                value={apiKeyInput}
                onChange={e => setApiKeyInput(e.target.value)}
              />
              <button className="api-save-btn" onClick={handleSaveKey}>
                {getGeminiApiKey() ? 'Update Key' : 'Save Key'}
              </button>
            </div>
            {getGeminiApiKey() && (
              <p className="api-key-status">✓ API key is configured</p>
            )}
          </div>
        )}

        <div className="chat-container">
          {messages.length === 0 ? (
            <div className="chat-welcome">
              <div className="chat-welcome-icon">
                <svg viewBox="0 0 24 24" fill="currentColor" width="56" height="56">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
              </div>
              <h2>What would you like to know?</h2>
              <p>Ask about any movie or series — get ratings, cast, story, box office & more from live TMDb data</p>
              <div className="suggested-questions">
                {suggestedQuestions.map(q => (
                  <button
                    key={q}
                    className="suggested-btn"
                    onClick={() => handleAsk(q)}
                    disabled={loading}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="chat-messages">
              {messages.map((msg, i) => (
                <div key={i} className={`chat-message chat-message-${msg.role}`}>
                  <div className="chat-avatar">
                    {msg.role === 'ai' ? (
                      <svg viewBox="0 0 24 24" fill="#e50914" width="18" height="18">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="#fff" width="18" height="18">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                      </svg>
                    )}
                  </div>
                  <div className="chat-bubble">
                    <div className="chat-bubble-header">
                      {msg.role === 'ai' ? 'Movie AI' : 'You'}
                    </div>
                    <p>{msg.text}</p>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="chat-message chat-message-ai">
                  <div className="chat-avatar">
                    <svg viewBox="0 0 24 24" fill="#e50914" width="18" height="18">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                    </svg>
                  </div>
                  <div className="chat-bubble">
                    <div className="chat-bubble-header">Movie AI</div>
                    <div className="typing-indicator">
                      <span></span><span></span><span></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className="chat-input-bar">
          <form onSubmit={e => { e.preventDefault(); handleAsk(input); }} className="chat-input-form">
            <input
              type="text"
              className="chat-input"
              placeholder="Ask a question about movies..."
              value={input}
              onChange={e => setInput(e.target.value)}
              disabled={loading}
            />
            <button
              type="submit"
              className="chat-send-btn"
              disabled={loading || !input.trim()}
            >
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
