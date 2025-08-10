import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import SendMessagesTab from './pages/SendMessagesTab';
import ReportsTab from './pages/ReportsTab';
import RepliesTab from './pages/RepliesTab';
import { StorageService } from './services/StorageService';

type TabType = 'send' | 'reports' | 'replies';

interface AppData {
  contacts: Array<{ id: string; phone: string; countryCode: string; }>;
  campaigns: Array<any>;
  replies: Array<any>;
  stats: {
    attempted: number;
    sent: number;
    pending: number;
    failed: number;
    successRate: number;
    totalReplies: number;
    autoReplies: number;
    unsubscribed: number;
    interested: number;
    notInterested: number;
  };
}

function App() {
  const [activeTab, setActiveTab] = useState<TabType>('send');
  const [appData, setAppData] = useState<AppData>({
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
    }
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await StorageService.getAllData();
      setAppData(prev => ({ ...prev, ...data }));
    } catch (error) {
      console.error('Failed to load data:', error);
      // Continue with default data structure if loading fails
      // The StorageService already provides fallback data
      console.log('Using default data structure due to storage error');
    }
  };

  const updateData = async (newData: Partial<AppData>) => {
    const updatedData = { ...appData, ...newData };
    setAppData(updatedData);
    await StorageService.saveData(newData);
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'send':
        return <SendMessagesTab data={appData} updateData={updateData} />;
      case 'reports':
        return <ReportsTab data={appData} updateData={updateData} />;
      case 'replies':
        return <RepliesTab data={appData} updateData={updateData} />;
      default:
        return <SendMessagesTab data={appData} updateData={updateData} />;
    }
  };

  return (
    <div className="app-container">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="main-content">
        {renderActiveTab()}
      </main>
    </div>
  );
}

export default App;