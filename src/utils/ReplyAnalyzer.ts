export class ReplyAnalyzer {
  private static autoReplyKeywords = [
    'away', 'out of office', 'vacation', 'holiday', 'unavailable',
    'automatic reply', 'auto-reply', 'currently away', 'will respond'
  ];

  private static unsubscribeKeywords = [
    'stop', 'unsubscribe', 'remove me', 'opt out', 'no more',
    'don\'t contact', 'remove from list', 'stop messaging'
  ];

  private static notInterestedKeywords = [
    'no thanks', 'not interested', 'don\'t want', 'no thank you',
    'not for me', 'pass', 'decline', 'reject'
  ];

  private static interestedKeywords = [
    'yes', 'interested', 'tell me more', 'more info', 'details',
    'how much', 'price', 'cost', 'when', 'where', 'schedule'
  ];

  static categorizeReply(message: string): 'auto' | 'unsubscribe' | 'interested' | 'not_interested' | 'unknown' {
    const lowerMessage = message.toLowerCase();

    // Check for auto-replies first (highest priority)
    if (this.autoReplyKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return 'auto';
    }

    // Check for unsubscribe requests
    if (this.unsubscribeKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return 'unsubscribe';
    }

    // Check for not interested
    if (this.notInterestedKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return 'not_interested';
    }

    // Check for interested
    if (this.interestedKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return 'interested';
    }

    return 'unknown';
  }

  static isQuestionOrEngagement(message: string): boolean {
    const questionMarkers = ['?', 'how', 'what', 'when', 'where', 'why', 'can you'];
    const lowerMessage = message.toLowerCase();
    
    return questionMarkers.some(marker => lowerMessage.includes(marker));
  }

  static extractSentiment(message: string): 'positive' | 'negative' | 'neutral' {
    const positiveWords = ['good', 'great', 'excellent', 'perfect', 'amazing', 'wonderful'];
    const negativeWords = ['bad', 'terrible', 'awful', 'horrible', 'hate', 'worst'];
    
    const lowerMessage = message.toLowerCase();
    const positiveCount = positiveWords.filter(word => lowerMessage.includes(word)).length;
    const negativeCount = negativeWords.filter(word => lowerMessage.includes(word)).length;
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }
}