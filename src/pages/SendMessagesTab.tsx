import React, { useState, useEffect } from 'react';
import ContactsSection from '../components/ContactsSection';
import MessageBoxSection from '../components/MessageBoxSection';
import { BackgroundService } from '../services/BackgroundService';
import { SettingsService } from '../services/SettingsService';
import { AlertCircle, CheckCircle, Clock } from 'lucide-react';

interface SendMessagesTabProps {
  data: any;
  updateData: (newData: any) => void;
}

const SendMessagesTab: React.FC<SendMessagesTabProps> = ({ data, updateData }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [whatsappStatus, setWhatsappStatus] = useState<{ isActive: boolean; isLoggedIn: boolean } | null>(null);
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    checkWhatsAppStatus();
    loadSettings();
  }, []);

  const checkWhatsAppStatus = async () => {
    try {
      console.log('Checking WhatsApp status...');
      const status = await BackgroundService.checkWhatsAppStatus();
      console.log('Received status:', status);
      setWhatsappStatus(status);
    } catch (error) {
      console.error('Failed to check WhatsApp status:', error);
    }
  };

  const loadSettings = async () => {
    try {
      const currentSettings = await SettingsService.getSettings();
      setSettings(currentSettings);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const handleSendMessages = async (message: string, attachedFile: File | null, unsubscribeOption: boolean) => {
    if (!data.contacts.length) {
      alert('Please add contacts before sending messages');
      return;
    }

    if (!message.trim()) {
      alert('Please enter a message');
      return;
    }

    if (!whatsappStatus?.isActive) {
      alert('Please open WhatsApp Web first');
      return;
    }

    if (!whatsappStatus?.isLoggedIn) {
      alert('Please log in to WhatsApp Web first');
      return;
    }

    setIsLoading(true);
    
    try {
      const campaignId = `campaign_${Date.now()}`;
      
      // Start background sending process
      await BackgroundService.startBulkSending({
        campaignId,
        contacts: data.contacts,
        message,
        attachedFile,
        unsubscribeOption,
        settings,
      });

      // Update UI state
      updateData({
        stats: {
          ...data.stats,
          attempted: data.stats.attempted + data.contacts.length,
          pending: data.stats.pending + data.contacts.length,
        },
        campaigns: [
          ...data.campaigns,
          {
            id: campaignId,
            name: `Campaign ${new Date().toLocaleDateString()}`,
            total: data.contacts.length,
            sent: 0,
            unavailable: 0,
            skipped: 0,
            status: 'running',
            createdAt: new Date().toISOString(),
          }
        ]
      });

      alert('Bulk messaging started! Messages will be sent in the background.');
    } catch (error) {
      console.error('Failed to start bulk messaging:', error);
      alert('Failed to start bulk messaging. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="send-messages-tab">
      {/* Status Banner */}
      {whatsappStatus && (
        <div className={`status-banner ${whatsappStatus.isActive && whatsappStatus.isLoggedIn ? 'success' : 'warning'}`}>
          {whatsappStatus.isActive && whatsappStatus.isLoggedIn ? (
            <>
              <CheckCircle size={16} />
              <span>WhatsApp Web is active and ready</span>
            </>
          ) : (
            <>
              <AlertCircle size={16} />
              <span>
                {!whatsappStatus.isActive 
                  ? 'Please open WhatsApp Web first' 
                  : 'Please log in to WhatsApp Web'}
              </span>
            </>
          )}
          <button 
            onClick={checkWhatsAppStatus}
            className="refresh-btn"
          >
            Refresh Status
          </button>
        </div>
      )}

      {/* Settings Summary */}
      {settings && (
        <div className="settings-summary">
          <div className="settings-header">
            <Clock size={16} />
            <span>Current Settings</span>
          </div>
          <div className="settings-details">
            <span>Delay: {settings.timeGapBetweenMessages}s</span>
            <span>Max/Hour: {settings.maxMessagesPerHour}</span>
            <span>Retries: {settings.maxRetries}</span>
          </div>
        </div>
      )}

      <div className="tab-content">
        <ContactsSection 
          contacts={data.contacts}
          onContactsUpdate={(contacts) => updateData({ contacts })}
        />
        
        <MessageBoxSection 
          onSendMessages={handleSendMessages}
          isLoading={isLoading}
          disabled={!whatsappStatus?.isActive || !whatsappStatus?.isLoggedIn}
        />
      </div>
    </div>
  );
};

export default SendMessagesTab;