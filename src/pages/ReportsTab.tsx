import React from 'react';
import StatsCards from '../components/StatsCards';
import CampaignTable from '../components/CampaignTable';

interface ReportsTabProps {
  data: any;
  updateData: (newData: any) => void;
}

const ReportsTab: React.FC<ReportsTabProps> = ({ data }) => {
  const statsData = [
    { title: 'Attempted', value: data.stats.attempted, icon: '📊' },
    { title: 'Sent', value: data.stats.sent, icon: '✅' },
    { title: 'Pending', value: data.stats.pending, icon: '⏳' },
    { title: 'Failed', value: data.stats.failed, icon: '❌' },
    { title: 'Success Rate', value: `${data.stats.successRate}%`, icon: '📈' },
  ];

  return (
    <div className="reports-tab">
      <div className="tab-content">
        <div className="section">
          <h3 className="section-title">Total Summary</h3>
          <StatsCards stats={statsData} />
        </div>

        <div className="section">
          <h3 className="section-title">Past Campaign</h3>
          <CampaignTable campaigns={data.campaigns} />
        </div>
      </div>
    </div>
  );
};

export default ReportsTab;