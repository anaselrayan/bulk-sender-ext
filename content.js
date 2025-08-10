// Content script for WhatsApp Web reply monitoring
class ReplyAnalyzer {
  static autoReplyKeywords = [
    'away', 'out of office', 'vacation', 'holiday', 'unavailable',
    'automatic reply', 'auto-reply', 'currently away', 'will respond'
  ];

  static unsubscribeKeywords = [
    'stop', 'unsubscribe', 'remove me', 'opt out', 'no more',
    'don\'t contact', 'remove from list', 'stop messaging'
  ];

  static notInterestedKeywords = [
    'no thanks', 'not interested', 'don\'t want', 'no thank you',
    'not for me', 'pass', 'decline', 'reject'
  ];

  static interestedKeywords = [
    'yes', 'interested', 'tell me more', 'more info', 'details',
    'how much', 'price', 'cost', 'when', 'where', 'schedule'
  ];

  static categorizeReply(message) {
    const lowerMessage = message.toLowerCase();

    if (this.autoReplyKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return 'auto';
    }

    if (this.unsubscribeKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return 'unsubscribe';
    }

    if (this.notInterestedKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return 'not_interested';
    }

    if (this.interestedKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return 'interested';
    }

    return 'unknown';
  }
}

// Monitor for new messages
let lastMessageCount = 0;
let isMonitoring = false;

function startReplyMonitoring() {
  if (isMonitoring) return;
  isMonitoring = true;
  
  console.log('WhatsApp Bulk Messenger: Reply monitoring started');
  
  // Check for new messages every 5 seconds
  setInterval(checkForNewReplies, 5000);
}

async function checkForNewReplies() {
  try {
    // Get all message elements (incoming messages only)
    const messageElements = document.querySelectorAll('[data-testid="msg-container"]');
    
    if (messageElements.length <= lastMessageCount) return;
    
    // Process new messages
    for (let i = lastMessageCount; i < messageElements.length; i++) {
      const messageElement = messageElements[i];
      
      // Check if it's an incoming message (not sent by us)
      const isIncoming = !messageElement.querySelector('[data-testid="msg-meta"] [data-icon="msg-dblcheck"]');
      
      if (isIncoming) {
        await processIncomingMessage(messageElement);
      }
    }
    
    lastMessageCount = messageElements.length;
  } catch (error) {
    console.error('Error checking for new replies:', error);
  }
}

async function processIncomingMessage(messageElement) {
  try {
    // Extract message text
    const messageTextElement = messageElement.querySelector('span.selectable-text');
    if (!messageTextElement) return;
    
    const messageText = messageTextElement.textContent;
    
    // Extract phone number (this is tricky on WhatsApp Web, might need to be improved)
    const chatHeader = document.querySelector('[data-testid="conversation-header"]');
    const phoneElement = chatHeader?.querySelector('[title]');
    const phone = phoneElement?.getAttribute('title') || 'unknown';
    
    // Categorize the reply
    const category = ReplyAnalyzer.categorizeReply(messageText);
    
    // Create reply object
    const reply = {
      id: `reply_${Date.now()}_${Math.random()}`,
      phone,
      message: messageText,
      category,
      timestamp: new Date().toISOString(),
      campaignId: 'unknown' // We'd need to track this better
    };
    
    // Save reply to storage
    await saveReply(reply);
    
    // Handle special cases
    if (category === 'unsubscribe') {
      await addToUnsubscribed(phone);
    }
    
    console.log('WhatsApp Bulk Messenger: Processed reply', reply);
  } catch (error) {
    console.error('Error processing incoming message:', error);
  }
}

async function saveReply(reply) {
  try {
    // Get current replies
    const result = await chrome.storage.local.get(['replies', 'stats']);
    const replies = result.replies || [];
    const stats = result.stats || {};
    
    // Add new reply
    replies.push(reply);
    
    // Update stats
    const newStats = { ...stats };
    newStats.totalReplies = (newStats.totalReplies || 0) + 1;
    
    switch (reply.category) {
      case 'auto':
        newStats.autoReplies = (newStats.autoReplies || 0) + 1;
        break;
      case 'unsubscribe':
        newStats.unsubscribed = (newStats.unsubscribed || 0) + 1;
        break;
      case 'interested':
        newStats.interested = (newStats.interested || 0) + 1;
        break;
      case 'not_interested':
        newStats.notInterested = (newStats.notInterested || 0) + 1;
        break;
    }
    
    // Save to storage
    await chrome.storage.local.set({ replies, stats: newStats });
  } catch (error) {
    console.error('Error saving reply:', error);
  }
}

async function addToUnsubscribed(phone) {
  try {
    const result = await chrome.storage.local.get(['unsubscribedNumbers']);
    const unsubscribed = result.unsubscribedNumbers || [];
    
    if (!unsubscribed.includes(phone)) {
      unsubscribed.push(phone);
      await chrome.storage.local.set({ unsubscribedNumbers: unsubscribed });
      console.log(`WhatsApp Bulk Messenger: Added ${phone} to unsubscribed list`);
    }
  } catch (error) {
    console.error('Error adding to unsubscribed:', error);
  }
}

// Function to detect WhatsApp Web login status
function detectWhatsAppStatus() {
  // Multiple detection methods
  const isLoggedIn = (() => {
    // Method 1: Check for chat list
    const chatList = document.querySelector('[data-testid="chat-list"]');
    if (chatList) return true;
    
    // Method 2: Check for conversation header
    const conversationHeader = document.querySelector('[data-testid="conversation-header"]');
    if (conversationHeader) return true;
    
    // Method 3: Check for message input
    const messageInput = document.querySelector('[data-testid="conversation-compose-box-input"]');
    if (messageInput) return true;
    
    // Method 4: Check for QR code (not logged in)
    const qrCode = document.querySelector('[data-testid="qr-code"]');
    if (qrCode) return false;
    
    // Method 5: Check for scan code text
    const scanText = document.querySelector('text[text-anchor="middle"]');
    if (scanText && scanText.textContent.includes('scan this code')) return false;
    
    // Method 6: Check for any chat elements
    const chatElements = document.querySelectorAll('[data-testid*="chat"], [data-testid*="conversation"], [data-testid*="message"]');
    if (chatElements.length > 0) return true;
    
    // Method 7: Check for main app container
    const mainApp = document.querySelector('#app');
    if (mainApp && mainApp.children.length > 1) return true;
    
    return false;
  })();
  
  console.log('Content script detected WhatsApp status:', { isLoggedIn });
  
  // Notify background script of status change
  chrome.runtime.sendMessage({
    type: 'WHATSAPP_STATUS_UPDATE',
    payload: { isLoggedIn }
  });
  
  return isLoggedIn;
}

// Start monitoring when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      detectWhatsAppStatus();
      startReplyMonitoring();
    }, 3000);
  });
} else {
  setTimeout(() => {
    detectWhatsAppStatus();
    startReplyMonitoring();
  }, 3000);
}

// Also start monitoring when WhatsApp Web fully loads
window.addEventListener('load', () => {
  setTimeout(() => {
    detectWhatsAppStatus();
    startReplyMonitoring();
  }, 5000);
});

// Monitor for dynamic changes (like after login)
const observer = new MutationObserver(() => {
  detectWhatsAppStatus();
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});