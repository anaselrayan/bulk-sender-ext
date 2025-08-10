import React, { useState, useRef } from 'react';
import { Paperclip, Wand2, Send } from 'lucide-react';
import { AIService } from '../services/AIService';

interface MessageBoxSectionProps {
  onSendMessages: (message: string, attachedFile: File | null, unsubscribeOption: boolean) => void;
  isLoading: boolean;
  disabled?: boolean;
}

const MessageBoxSection: React.FC<MessageBoxSectionProps> = ({ onSendMessages, isLoading, disabled = false }) => {
  const [message, setMessage] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [unsubscribeOption, setUnsubscribeOption] = useState(false);
  const [isRedrafting, setIsRedrafting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileAttach = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) { // 8MB limit
        alert('File size must be less than 8MB');
        return;
      }
      setAttachedFile(file);
    }
  };

  const handleRemoveFile = () => {
    setAttachedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRedraft = async () => {
    if (!message.trim()) {
      alert('Please enter a message first');
      return;
    }

    setIsRedrafting(true);
    try {
      const redraftedMessage = await AIService.redraftMessage(message);
      setMessage(redraftedMessage);
    } catch (error) {
      console.error('Failed to redraft message:', error);
      alert('Failed to redraft message. Please try again.');
    } finally {
      setIsRedrafting(false);
    }
  };

  const handleSend = () => {
    onSendMessages(message, attachedFile, unsubscribeOption);
  };

  const finalMessage = unsubscribeOption 
    ? message + '\n\nReply "STOP" to unsubscribe from future messages.'
    : message;

  return (
    <div className="section">
      <h3 className="section-title">Message box</h3>
      
      <div className="message-box">
        <div className="textarea-container">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type / to use a saved message template"
            className="message-textarea"
            rows={6}
          />
          <button
            onClick={handleRedraft}
            className="redraft-btn"
            disabled={isRedrafting || !message.trim()}
            title="AI Redraft - Make message less spammy"
          >
            <Wand2 size={16} />
          </button>
        </div>

        <div className="file-section">
          <label htmlFor="file-attach" className="attach-link">
            <Paperclip size={16} />
            Attach a file (max 8MB)
          </label>
          <input
            ref={fileInputRef}
            id="file-attach"
            type="file"
            onChange={handleFileAttach}
            style={{ display: 'none' }}
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
          />
          
          {attachedFile && (
            <div className="attached-file">
              <span className="file-info">
                📎 {attachedFile.name} ({(attachedFile.size / 1024 / 1024).toFixed(1)}MB)
              </span>
              <button onClick={handleRemoveFile} className="remove-file-btn">×</button>
            </div>
          )}
        </div>

        <div className="options-section">
          <label className="unsubscribe-option">
            <input
              type="checkbox"
              checked={unsubscribeOption}
              onChange={(e) => setUnsubscribeOption(e.target.checked)}
            />
            <span>Unsubscribe option</span>
          </label>
        </div>

        {unsubscribeOption && (
          <div className="preview-section">
            <h4>Message Preview:</h4>
            <div className="message-preview">
              {finalMessage}
            </div>
          </div>
        )}

        <button
          onClick={handleSend}
          disabled={isLoading || !message.trim() || disabled}
          className="send-btn"
        >
          <Send size={16} />
          {isLoading ? 'Sending...' : 'Send'}
        </button>
      </div>
    </div>
  );
};

export default MessageBoxSection;