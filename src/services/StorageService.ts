export class StorageService {
  private static isChromeExtension(): boolean {
    const isAvailable = typeof chrome !== 'undefined' && 
                       chrome.storage && 
                       chrome.storage.local && 
                       typeof chrome.storage.local.get === 'function';
    if (!isAvailable) {
      console.log('Chrome extension APIs not available, using fallback storage');
    }
    return isAvailable;
  }

  private static getFallbackStorage(): any {
    // Fallback to localStorage if chrome.storage is not available
    return {
      get: (keys: string[] | null) => {
        if (keys === null) {
          // Return all data
          const allData: any = {};
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key) {
              try {
                allData[key] = JSON.parse(localStorage.getItem(key) || 'null');
              } catch {
                allData[key] = localStorage.getItem(key);
              }
            }
          }
          return Promise.resolve(allData);
        } else {
          // Return specific keys
          const result: any = {};
          keys.forEach(key => {
            try {
              result[key] = JSON.parse(localStorage.getItem(key) || 'null');
            } catch {
              result[key] = localStorage.getItem(key);
            }
          });
          return Promise.resolve(result);
        }
      },
      set: (data: any) => {
        Object.keys(data).forEach(key => {
          localStorage.setItem(key, JSON.stringify(data[key]));
        });
        return Promise.resolve();
      }
    };
  }

  static async saveData(data: any): Promise<void> {
    try {
      if (this.isChromeExtension()) {
        await chrome.storage.local.set(data);
      } else {
        const storage = this.getFallbackStorage();
        await storage.set(data);
      }
    } catch (error) {
      console.error('Failed to save data:', error);
      // Try fallback if chrome.storage fails
      try {
        const storage = this.getFallbackStorage();
        await storage.set(data);
      } catch (fallbackError) {
        console.error('Fallback storage also failed:', fallbackError);
        throw fallbackError;
      }
    }
  }

  static async getData(key: string): Promise<any> {
    try {
      if (this.isChromeExtension()) {
        const result = await chrome.storage.local.get([key]);
        return result[key];
      } else {
        const storage = this.getFallbackStorage();
        const result = await storage.get([key]);
        return result[key];
      }
    } catch (error) {
      console.error('Failed to get data:', error);
      // Try fallback if chrome.storage fails
      try {
        const storage = this.getFallbackStorage();
        const result = await storage.get([key]);
        return result[key];
      } catch (fallbackError) {
        console.error('Fallback storage also failed:', fallbackError);
        throw fallbackError;
      }
    }
  }

  static async getAllData(): Promise<any> {
    try {
      if (this.isChromeExtension()) {
        const result = await chrome.storage.local.get(null);
        return {
          contacts: result.contacts || [],
          campaigns: result.campaigns || [],
          replies: result.replies || [],
          stats: result.stats || {
            attempted: 0,
            sent: 0,
            pending: 0,
            failed: 0,
            successRate: 0,
            totalReplies: 0,
            autoReplies: 0,
            unsubscribed: 0,
            interested: 0,
            notInterested: 0,
          },
          unsubscribedNumbers: result.unsubscribedNumbers || [],
        };
      } else {
        const storage = this.getFallbackStorage();
        const result = await storage.get(null);
        return {
          contacts: result.contacts || [],
          campaigns: result.campaigns || [],
          replies: result.replies || [],
          stats: result.stats || {
            attempted: 0,
            sent: 0,
            pending: 0,
            failed: 0,
            successRate: 0,
            totalReplies: 0,
            autoReplies: 0,
            unsubscribed: 0,
            interested: 0,
            notInterested: 0,
          },
          unsubscribedNumbers: result.unsubscribedNumbers || [],
        };
      }
    } catch (error) {
      console.error('Failed to get all data:', error);
      // Try fallback if chrome.storage fails
      try {
        const storage = this.getFallbackStorage();
        const result = await storage.get(null);
        return {
          contacts: result.contacts || [],
          campaigns: result.campaigns || [],
          replies: result.replies || [],
          stats: result.stats || {
            attempted: 0,
            sent: 0,
            pending: 0,
            failed: 0,
            successRate: 0,
            totalReplies: 0,
            autoReplies: 0,
            unsubscribed: 0,
            interested: 0,
            notInterested: 0,
          },
          unsubscribedNumbers: result.unsubscribedNumbers || [],
        };
      } catch (fallbackError) {
        console.error('Fallback storage also failed:', fallbackError);
        // Return default data structure if all storage methods fail
        return {
          contacts: [],
          campaigns: [],
          replies: [],
          stats: {
            attempted: 0,
            sent: 0,
            pending: 0,
            failed: 0,
            successRate: 0,
            totalReplies: 0,
            autoReplies: 0,
            unsubscribed: 0,
            interested: 0,
            notInterested: 0,
          },
          unsubscribedNumbers: [],
        };
      }
    }
  }

  static async updateStats(updates: Partial<any>): Promise<void> {
    try {
      const currentStats = await this.getData('stats') || {};
      const newStats = { ...currentStats, ...updates };
      await this.saveData({ stats: newStats });
    } catch (error) {
      console.error('Failed to update stats:', error);
      throw error;
    }
  }

  static async addReply(reply: any): Promise<void> {
    try {
      const replies = await this.getData('replies') || [];
      replies.push(reply);
      await this.saveData({ replies });
    } catch (error) {
      console.error('Failed to add reply:', error);
      throw error;
    }
  }

  static async isUnsubscribed(phone: string): Promise<boolean> {
    try {
      const unsubscribed = await this.getData('unsubscribedNumbers') || [];
      return unsubscribed.includes(phone);
    } catch (error) {
      console.error('Failed to check unsubscribe status:', error);
      return false;
    }
  }

  static async addUnsubscribed(phone: string): Promise<void> {
    try {
      const unsubscribed = await this.getData('unsubscribedNumbers') || [];
      if (!unsubscribed.includes(phone)) {
        unsubscribed.push(phone);
        await this.saveData({ unsubscribedNumbers: unsubscribed });
      }
    } catch (error) {
      console.error('Failed to add unsubscribed number:', error);
      throw error;
    }
  }
}