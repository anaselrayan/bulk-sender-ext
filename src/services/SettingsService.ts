export interface MessageSettings {
  timeGapBetweenMessages: number; // in seconds
  maxMessagesPerHour: number;
  randomizeDelay: boolean;
  minDelay: number; // in seconds
  maxDelay: number; // in seconds
  retryFailedMessages: boolean;
  maxRetries: number;
  waitForContactSearch: boolean;
  contactSearchTimeout: number; // in seconds
  autoScrollToBottom: boolean;
  sendButtonSelector: string;
  messageInputSelector: string;
  contactSearchSelector: string;
}

export class SettingsService {
  private static readonly DEFAULT_SETTINGS: MessageSettings = {
    timeGapBetweenMessages: 10,
    maxMessagesPerHour: 30,
    randomizeDelay: true,
    minDelay: 5,
    maxDelay: 15,
    retryFailedMessages: true,
    maxRetries: 3,
    waitForContactSearch: true,
    contactSearchTimeout: 10,
    autoScrollToBottom: true,
    sendButtonSelector: '[data-testid="send"]',
    messageInputSelector: '[data-testid="conversation-compose-box-input"]',
    contactSearchSelector: '[data-testid="chat-list-search"]'
  };

  static async getSettings(): Promise<MessageSettings> {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        const result = await chrome.storage.local.get(['messageSettings']);
        return result.messageSettings || this.DEFAULT_SETTINGS;
      } else {
        // Fallback to localStorage
        const stored = localStorage.getItem('messageSettings');
        return stored ? JSON.parse(stored) : this.DEFAULT_SETTINGS;
      }
    } catch (error) {
      console.error('Failed to get settings:', error);
      return this.DEFAULT_SETTINGS;
    }
  }

  static async saveSettings(settings: MessageSettings): Promise<void> {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.set({ messageSettings: settings });
      } else {
        // Fallback to localStorage
        localStorage.setItem('messageSettings', JSON.stringify(settings));
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      throw error;
    }
  }

  static async resetToDefaults(): Promise<void> {
    await this.saveSettings(this.DEFAULT_SETTINGS);
  }

  static getDefaultSettings(): MessageSettings {
    return { ...this.DEFAULT_SETTINGS };
  }
}
