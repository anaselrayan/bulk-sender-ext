import React from 'react';
import { Eye } from 'lucide-react';

interface Reply {
  id: string;
  campaignId: string;
  phone: string;
  message: string;
  category: 'auto' | 'unsubscribe' | 'interested' | 'not_interested';
  timestamp: string;
}

interface RepliesTableProps {
  campaigns: any[];
  replies: Reply[];
}

const RepliesTable: React.FC<RepliesTableProps> = ({ campaigns, replies }) => {
  // Group replies by campaign
  const campaignReplies = campaigns.map(campaign => {
    const campaignReplyData = replies.filter(reply => reply.campaignId === campaign.id);
    
    const stats = {
      total: campaignReplyData.length,
      auto: campaignReplyData.filter(r => r.category === 'auto').length,
      unsubscribes: campaignReplyData.filter(r => r.category === 'unsubscribe').length,
      positive: campaignReplyData.filter(r => r.category === 'interested').length,
      negative: campaignReplyData.filter(r => r.category === 'not_interested').length,
    };

    return {
      ...campaign,
      replyStats: stats,
    };
  }).filter(campaign => campaign.replyStats.total > 0);

  if (campaignReplies.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">💬</div>
        <p>No replies found</p>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="replies-table">
        <thead>
          <tr>
            <th>Campaign</th>
            <th>Total</th>
            <th>Auto</th>
            <th>Unsubscribes</th>
            <th>Positive</th>
            <th>Negative</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {campaignReplies.map((campaign) => (
            <tr key={campaign.id}>
              <td>
                <div className="campaign-info">
                  <div className="campaign-name">{campaign.name}</div>
                  <div className="campaign-date">
                    {new Date(campaign.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </td>
              <td>{campaign.replyStats.total}</td>
              <td>{campaign.replyStats.auto}</td>
              <td>{campaign.replyStats.unsubscribes}</td>
              <td className="positive">{campaign.replyStats.positive}</td>
              <td className="negative">{campaign.replyStats.negative}</td>
              <td>
                <button className="action-btn view-btn" title="View Details">
                  <Eye size={14} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RepliesTable;