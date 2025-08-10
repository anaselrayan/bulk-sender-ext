import React, { useState, useEffect } from 'react';
import { X, Save, RotateCcw, Clock, MessageSquare, Search, Send } from 'lucide-react';
import { SettingsService, MessageSettings } from '../services/SettingsService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [settings, setSettings] = useState<MessageSettings>(SettingsService.getDefaultSettings());
  const [isLoading, setIsLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadSettings();
    }
  }, [isOpen]);

  const loadSettings = async () => {
    try {
      const currentSettings = await SettingsService.getSettings();
      setSettings(currentSettings);
      setIsDirty(false);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const handleInputChange = (key: keyof MessageSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      await SettingsService.saveSettings(settings);
      setIsDirty(false);
      onClose();
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert('Failed to save settings. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async () => {
    if (confirm('Are you sure you want to reset all settings to defaults?')) {
      try {
        await SettingsService.resetToDefaults();
        await loadSettings();
      } catch (error) {
        console.error('Failed to reset settings:', error);
      }
    }
  };

  const handleClose = () => {
    if (isDirty) {
      if (confirm('You have unsaved changes. Are you sure you want to close?')) {
        onClose();
      }
    } else {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Message Sending Settings</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="space-y-6">
            {/* Timing Settings */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Clock size={20} className="text-blue-600" />
                <h3 className="text-lg font-medium text-gray-900">Timing Settings</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Time Gap Between Messages (seconds)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="300"
                    value={settings.timeGapBetweenMessages}
                    onChange={(e) => handleInputChange('timeGapBetweenMessages', parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Max Messages Per Hour
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={settings.maxMessagesPerHour}
                    onChange={(e) => handleInputChange('maxMessagesPerHour', parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={settings.randomizeDelay}
                    onChange={(e) => handleInputChange('randomizeDelay', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">Randomize delay between messages</span>
                </label>
              </div>

              {settings.randomizeDelay && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Minimum Delay (seconds)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={settings.maxDelay}
                      value={settings.minDelay}
                      onChange={(e) => handleInputChange('minDelay', parseInt(e.target.value) || 1)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Maximum Delay (seconds)
                    </label>
                    <input
                      type="number"
                      min={settings.minDelay}
                      max="300"
                      value={settings.maxDelay}
                      onChange={(e) => handleInputChange('maxDelay', parseInt(e.target.value) || settings.minDelay)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Retry Settings */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <MessageSquare size={20} className="text-green-600" />
                <h3 className="text-lg font-medium text-gray-900">Retry Settings</h3>
              </div>
              
              <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={settings.retryFailedMessages}
                    onChange={(e) => handleInputChange('retryFailedMessages', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">Retry failed messages</span>
                </label>
              </div>

              {settings.retryFailedMessages && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Maximum Retries
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={settings.maxRetries}
                    onChange={(e) => handleInputChange('maxRetries', parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}
            </div>

            {/* Contact Search Settings */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Search size={20} className="text-purple-600" />
                <h3 className="text-lg font-medium text-gray-900">Contact Search Settings</h3>
              </div>
              
              <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={settings.waitForContactSearch}
                    onChange={(e) => handleInputChange('waitForContactSearch', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">Wait for contact search results</span>
                </label>
              </div>

              {settings.waitForContactSearch && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contact Search Timeout (seconds)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="60"
                    value={settings.contactSearchTimeout}
                    onChange={(e) => handleInputChange('contactSearchTimeout', parseInt(e.target.value) || 5)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}
            </div>

            {/* UI Settings */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Send size={20} className="text-orange-600" />
                <h3 className="text-lg font-medium text-gray-900">UI Settings</h3>
              </div>
              
              <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={settings.autoScrollToBottom}
                    onChange={(e) => handleInputChange('autoScrollToBottom', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">Auto-scroll to bottom of chat</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={handleReset}
            className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <RotateCcw size={16} />
            <span>Reset to Defaults</span>
          </button>
          
          <div className="flex space-x-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!isDirty || isLoading}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Save size={16} />
              <span>{isLoading ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
