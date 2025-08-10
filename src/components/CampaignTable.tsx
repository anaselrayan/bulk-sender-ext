import React from 'react';
import { Eye, Play } from 'lucide-react';

interface Campaign {
  id: string;
  name: string;
  total: number;
  sent: number;
  unavailable: number;
  skipped: number;
  status: 'completed' | 'running' | 'paused';
  createdAt: string;
}

interface CampaignTableProps {
  campaigns: Campaign[];
}

const CampaignTable: React.FC<CampaignTableProps> = ({ campaigns }) => {
  if (campaigns.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📊</div>
        <p>No campaign found</p>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="campaign-table">
        <thead>
          <tr>
            <th>Campaign</th>
            <th>Total</th>
            <th>Sent</th>
            <th>No. Unavailable</th>
            <th>Skipped (opt-out)</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {campaigns.map((campaign) => (
            <tr key={campaign.id}>
              <td>
                <div className="campaign-info">
                  <div className="campaign-name">{campaign.name}</div>
                  <div className="campaign-date">
                    {new Date(campaign.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </td>
              <td>{campaign.total}</td>
              <td>{campaign.sent}</td>
              <td>{campaign.unavailable}</td>
              <td>{campaign.skipped}</td>
              <td>
                <div className="action-buttons">
                  <button className="action-btn view-btn" title="View Report">
                    <Eye size={14} />
                  </button>
                  {campaign.status === 'paused' && (
                    <button className="action-btn resume-btn" title="Resume">
                      <Play size={14} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default CampaignTable;