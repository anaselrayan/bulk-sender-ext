import React, { useState } from 'react';
import { MessageSquare, BarChart, MessageCircle, Settings, ChevronDown, User } from 'lucide-react';
import SettingsModal from './SettingsModal';

interface HeaderProps {
  activeTab: 'send' | 'reports' | 'replies';
  onTabChange: (tab: 'send' | 'reports' | 'replies') => void;
}

const Header: React.FC<HeaderProps> = ({ activeTab, onTabChange }) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const tabs = [
    { id: 'send', label: 'Send messages', icon: MessageSquare },
    { id: 'reports', label: 'Reports', icon: BarChart },
    { id: 'replies', label: 'Replies', icon: MessageCircle },
  ];

  const handleDropdownToggle = () => {
    setShowDropdown(!showDropdown);
  };

  const handleSettingsClick = () => {
    setShowSettings(true);
    setShowDropdown(false);
  };

    return (
    <>
      <header className="header">
        <div className="header-left">
          <div className="logo">
            <div className="wa-icon">WA</div>
          </div>
        </div>
        
        <nav className="header-nav">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => onTabChange(tab.id as any)}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="header-right">
          <div className="relative">
            <button
              onClick={handleDropdownToggle}
              className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-100 transition-colors"
            >
              <div className="user-avatar">AE</div>
              <ChevronDown size={16} className="text-gray-600" />
            </button>
            
            {showDropdown && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border z-10">
                <div className="py-1">
                  <button
                    onClick={handleSettingsClick}
                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <Settings size={16} className="mr-3" />
                    Settings
                  </button>
                  <div className="border-t border-gray-100 my-1"></div>
                  <button className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                    <User size={16} className="mr-3" />
                    Profile
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <SettingsModal 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
      />
    </>
  );
};

export default Header;