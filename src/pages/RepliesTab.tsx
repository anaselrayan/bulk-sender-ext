import React from 'react';
import StatsCards from '../components/StatsCards';
import RepliesTable from '../components/RepliesTable';
import { Download } from 'lucide-react';

interface RepliesTabProps {
  data: any;
  updateData: (newData: any) => void;
}

const RepliesTab: React.FC<RepliesTabProps> = ({ data }) => {
  const statsData = [
    { title: 'Total replies', value: data.stats.totalReplies, icon: '💬' },
    { title: 'Auto-replies', value: data.stats.autoReplies, icon: '🤖' },
    { title: 'Unsubscribed', value: data.stats.unsubscribed, icon: '🚫' },
    { title: 'Interested leads', value: data.stats.interested, icon: '👍' },
    { title: 'Not Interested leads', value: data.stats.notInterested, icon: '👎' },
  ];

  const handleDownload = () => {
    // Create CSV data
    const csvData = data.replies.map((reply: any) => ({
      Campaign: reply.campaign,
      Phone: reply.phone,
      Message: reply.message,
      Category: reply.category,
      Timestamp: new Date(reply.timestamp).toLocaleString(),
    }));

    if (csvData.length === 0) {
      alert('No data to download');
      return;
    }

    // Convert to CSV
    const headers = Object.keys(csvData[0]);
    const csv = [
      headers.join(','),
      ...csvData.map(row => headers.map(header => `"${row[header as keyof typeof row]}"`).join(','))
    ].join('\n');

    // Download file
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `whatsapp-replies-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="replies-tab">
      <div className="tab-content">
        <div className="section">
          <div className="section-header">
            <h3 className="section-title">Total Summary</h3>
            <button className="download-btn" onClick={handleDownload}>
              <Download size={16} />
              Download
            </button>
          </div>
          <StatsCards stats={statsData} />
        </div>

        <div className="section">
          <h3 className="section-title">Campaign Wise Replies</h3>
          <RepliesTable campaigns={data.campaigns} replies={data.replies} />
        </div>
      </div>
    </div>
  );
};

export default RepliesTab;