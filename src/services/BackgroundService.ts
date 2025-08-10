import { MessageSettings } from './SettingsService';

interface BulkSendingParams {
  campaignId: string;
  contacts: Array<{ id: string; phone: string; countryCode: string; }>;
  message: string;
  attachedFile: File | null;
  unsubscribeOption: boolean;
  settings?: MessageSettings;
}

export class BackgroundService {
  static async startBulkSending(params: BulkSendingParams): Promise<void> {
    try {
      // Send message to background script to start bulk sending
      await chrome.runtime.sendMessage({
        type: 'START_BULK_SENDING',
        payload: {
          ...params,
          attachedFile: params.attachedFile ? await this.fileToBase64(params.attachedFile) : null,
        }
      });
    } catch (error) {
      console.error('Failed to start bulk sending:', error);
      throw error;
    }
  }

  static async checkWhatsAppStatus(): Promise<{ isActive: boolean; isLoggedIn: boolean }> {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'CHECK_WHATSAPP_STATUS'
      });
      return response;
    } catch (error) {
      console.error('Failed to check WhatsApp status:', error);
      return { isActive: false, isLoggedIn: false };
    }
  }

  static async testAutomation(): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'TEST_AUTOMATION'
      });
      return response;
    } catch (error) {
      console.error('Failed to test automation:', error);
      return { success: false, error: 'Failed to test automation' };
    }
  }

  static async dumpElements(): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'DUMP_ELEMENTS'
      });
      return response;
    } catch (error) {
      console.error('Failed to dump elements:', error);
      return { success: false, error: 'Failed to dump elements' };
    }
  }

  static async pauseCampaign(campaignId: string): Promise<void> {
    try {
      await chrome.runtime.sendMessage({
        type: 'PAUSE_CAMPAIGN',
        payload: { campaignId }
      });
    } catch (error) {
      console.error('Failed to pause campaign:', error);
      throw error;
    }
  }

  static async resumeCampaign(campaignId: string): Promise<void> {
    try {
      await chrome.runtime.sendMessage({
        type: 'RESUME_CAMPAIGN',
        payload: { campaignId }
      });
    } catch (error) {
      console.error('Failed to resume campaign:', error);
      throw error;
    }
  }

  private static fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  }
}