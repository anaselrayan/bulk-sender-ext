// Background script for WhatsApp Bulk Messenger
let activeCampaigns = new Map();
let messageSettings = null;

// Listen for messages from popup and content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.type) {
    case 'START_BULK_SENDING':
      handleBulkSending(request.payload);
      sendResponse({ success: true });
      break;
    case 'PAUSE_CAMPAIGN':
      pauseCampaign(request.payload.campaignId);
      sendResponse({ success: true });
      break;
    case 'RESUME_CAMPAIGN':
      resumeCampaign(request.payload.campaignId);
      sendResponse({ success: true });
      break;
    case 'GET_CAMPAIGN_STATUS':
      sendResponse(getCampaignStatus(request.payload));
      break;
    case 'CHECK_WHATSAPP_STATUS':
      checkWhatsAppStatus().then(sendResponse);
      break;
    case 'WHATSAPP_STATUS_UPDATE':
      // Handle status updates from content script
      console.log('Received status update from content script:', request.payload);
      break;
    default:
      sendResponse({ success: false, error: 'Unknown message type' });
  }
  return true;
});

async function handleBulkSending(params) {
  const { campaignId, contacts, message, attachedFile, unsubscribeOption, settings } = params;
  
  // Load settings if not provided
  if (!settings) {
    const result = await chrome.storage.local.get(['messageSettings']);
    messageSettings = result.messageSettings || getDefaultSettings();
  } else {
    messageSettings = settings;
  }
  
  // Store campaign state
  activeCampaigns.set(campaignId, {
    status: 'running',
    currentIndex: 0,
    contacts,
    message,
    attachedFile,
    unsubscribeOption,
    settings: messageSettings,
    stats: {
      sent: 0,
      failed: 0,
      skipped: 0,
      retries: 0,
    }
  });

  // Start sending process
  await processCampaign(campaignId);
}

async function processCampaign(campaignId) {
  const campaign = activeCampaigns.get(campaignId);
  if (!campaign || campaign.status !== 'running') return;

  const { contacts, message, unsubscribeOption, currentIndex, settings } = campaign;
  
  for (let i = currentIndex; i < contacts.length; i++) {
    // Check if campaign is still running
    if (campaign.status !== 'running') break;
    
    const contact = contacts[i];
    const fullPhone = contact.countryCode + contact.phone;
    
    // Check if number is unsubscribed
    const isUnsubscribed = await checkUnsubscribed(fullPhone);
    if (isUnsubscribed) {
      campaign.stats.skipped++;
      updateCampaignProgress(campaignId, i + 1);
      continue;
    }

    // Send message with retry logic
    let success = false;
    let retryCount = 0;
    
    while (!success && retryCount < settings.maxRetries) {
      try {
        await sendMessage(fullPhone, message, campaign.attachedFile, settings);
        success = true;
        campaign.stats.sent++;
        
        // Update storage stats
        await updateStorageStats({ sent: 1, pending: -1 });
        
      } catch (error) {
        console.error(`Failed to send message (attempt ${retryCount + 1}):`, error);
        retryCount++;
        campaign.stats.retries++;
        
        if (retryCount >= settings.maxRetries) {
          campaign.stats.failed++;
          await updateStorageStats({ failed: 1, pending: -1 });
        } else {
          // Wait before retry
          await sleep(5000);
        }
      }
    }

    // Update campaign progress
    campaign.currentIndex = i + 1;
    updateCampaignProgress(campaignId, i + 1);

    // Apply delay between messages
    const delay = await getDelayForMessage(settings);
    await sleep(delay * 1000);
  }

  // Mark campaign as completed
  campaign.status = 'completed';
  await markCampaignCompleted(campaignId);
}

async function sendMessage(phone, message, attachedFile, settings) {
  // Get active WhatsApp Web tab
  const tabs = await chrome.tabs.query({ url: "https://web.whatsapp.com/*" });
  if (tabs.length === 0) {
    throw new Error('WhatsApp Web not found. Please open WhatsApp Web first.');
  }

  const tab = tabs[0];
  
  // Inject script to send message
  const result = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: injectSendMessage,
    args: [phone, message, attachedFile, settings]
  });

  if (result[0].result && result[0].result.error) {
    throw new Error(result[0].result.error);
  }
}

// This function runs in the context of the WhatsApp Web page
function injectSendMessage(phone, message, attachedFileBase64) {
  return new Promise((resolve, reject) => {
    // Create script element to inject into page
    const script = document.createElement('script');
    script.textContent = `
      (async function() {
        try {
          // Open chat with the phone number
          const url = 'https://web.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}';
          window.location.href = url;
          
          // Wait for page to load and send button to appear
          await new Promise(resolve => {
            const checkSendButton = () => {
              const sendButton = document.querySelector('[data-testid="send"]');
              if (sendButton && !sendButton.disabled) {
                resolve();
              } else {
                setTimeout(checkSendButton, 1000);
              }
            };
            checkSendButton();
          });
          
          // Click send button
          const sendButton = document.querySelector('[data-testid="send"]');
          if (sendButton) {
            sendButton.click();
            window.postMessage({ type: 'MESSAGE_SENT', success: true }, '*');
          } else {
            throw new Error('Send button not found');
          }
        } catch (error) {
          window.postMessage({ type: 'MESSAGE_SENT', success: false, error: error.message }, '*');
        }
      })();
    `;
    
    document.head.appendChild(script);
    document.head.removeChild(script);
    
    // Listen for response
    const messageListener = (event) => {
      if (event.data.type === 'MESSAGE_SENT') {
        window.removeEventListener('message', messageListener);
        if (event.data.success) {
          resolve();
        } else {
          reject(new Error(event.data.error));
        }
      }
    };
    
    window.addEventListener('message', messageListener);
    
    // Timeout after 30 seconds
    setTimeout(() => {
      window.removeEventListener('message', messageListener);
      reject(new Error('Message sending timeout'));
    }, 30000);
  });
}

async function checkUnsubscribed(phone) {
  const result = await chrome.storage.local.get(['unsubscribedNumbers']);
  const unsubscribed = result.unsubscribedNumbers || [];
  return unsubscribed.includes(phone);
}

async function updateStorageStats(updates) {
  const result = await chrome.storage.local.get(['stats']);
  const currentStats = result.stats || {};
  
  const newStats = { ...currentStats };
  Object.keys(updates).forEach(key => {
    newStats[key] = (newStats[key] || 0) + updates[key];
  });
  
  // Calculate success rate
  if (newStats.sent && newStats.attempted) {
    newStats.successRate = Math.round((newStats.sent / newStats.attempted) * 100);
  }
  
  await chrome.storage.local.set({ stats: newStats });
}

function updateCampaignProgress(campaignId, progress) {
  // Could emit events or update UI here
  console.log(`Campaign ${campaignId} progress: ${progress}`);
}

async function markCampaignCompleted(campaignId) {
  const result = await chrome.storage.local.get(['campaigns']);
  const campaigns = result.campaigns || [];
  
  const campaignIndex = campaigns.findIndex(c => c.id === campaignId);
  if (campaignIndex >= 0) {
    const campaign = activeCampaigns.get(campaignId);
    campaigns[campaignIndex].status = 'completed';
    campaigns[campaignIndex].sent = campaign.stats.sent;
    campaigns[campaignIndex].failed = campaign.stats.failed;
    campaigns[campaignIndex].skipped = campaign.stats.skipped;
    
    await chrome.storage.local.set({ campaigns });
  }
  
  activeCampaigns.delete(campaignId);
}

function pauseCampaign(campaignId) {
  const campaign = activeCampaigns.get(campaignId);
  if (campaign) {
    campaign.status = 'paused';
  }
}

function resumeCampaign(campaignId) {
  const campaign = activeCampaigns.get(campaignId);
  if (campaign) {
    campaign.status = 'running';
    processCampaign(campaignId);
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function checkWhatsAppStatus() {
  try {
    const tabs = await chrome.tabs.query({ url: "https://web.whatsapp.com/*" });
    if (tabs.length === 0) {
      return { isActive: false, isLoggedIn: false };
    }

    const tab = tabs[0];
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        // Multiple ways to detect if user is logged in to WhatsApp Web
        const isLoggedIn = (() => {
          // Method 1: Check for chat list (main chat interface)
          const chatList = document.querySelector('[data-testid="chat-list"]');
          if (chatList) return true;
          
          // Method 2: Check for conversation header (when in a chat)
          const conversationHeader = document.querySelector('[data-testid="conversation-header"]');
          if (conversationHeader) return true;
          
          // Method 3: Check for message input box (when in a chat)
          const messageInput = document.querySelector('[data-testid="conversation-compose-box-input"]');
          if (messageInput) return true;
          
          // Method 4: Check for QR code (indicates not logged in)
          const qrCode = document.querySelector('[data-testid="qr-code"]');
          if (qrCode) return false;
          
          // Method 5: Check for "Use WhatsApp on your phone to scan this code" text
          const scanText = document.querySelector('text[text-anchor="middle"]');
          if (scanText && scanText.textContent.includes('scan this code')) return false;
          
          // Method 6: Check for any chat-related elements
          const chatElements = document.querySelectorAll('[data-testid*="chat"], [data-testid*="conversation"], [data-testid*="message"]');
          if (chatElements.length > 0) return true;
          
          // Method 7: Check for the main app container
          const mainApp = document.querySelector('#app');
          if (mainApp && mainApp.children.length > 1) return true;
          
          // Default: assume not logged in if we can't determine
          return false;
        })();
        
        console.log('WhatsApp Web status check:', { isLoggedIn });
        return { isActive: true, isLoggedIn };
      }
    });

    const status = result[0].result;
    console.log('Background script received status:', status);
    return status;
  } catch (error) {
    console.error('Error checking WhatsApp status:', error);
    return { isActive: false, isLoggedIn: false };
  }
}

function getCampaignStatus(campaignId) {
  const campaign = activeCampaigns.get(campaignId);
  if (!campaign) {
    return { status: 'not_found' };
  }
  
  return {
    status: campaign.status,
    progress: campaign.currentIndex,
    total: campaign.contacts.length,
    stats: campaign.stats
  };
}

function getDefaultSettings() {
  return {
    timeGapBetweenMessages: 10,
    maxMessagesPerHour: 30,
    randomizeDelay: true,
    minDelay: 5,
    maxDelay: 15,
    retryFailedMessages: true,
    maxRetries: 3,
    waitForContactSearch: true,
    contactSearchTimeout: 10,
    autoScrollToBottom: true,
    sendButtonSelector: '[data-testid="send"]',
    messageInputSelector: '[data-testid="conversation-compose-box-input"]',
    contactSearchSelector: '[data-testid="chat-list-search"]'
  };
}

async function getDelayForMessage(settings) {
  if (settings.randomizeDelay) {
    return Math.floor(Math.random() * (settings.maxDelay - settings.minDelay + 1)) + settings.minDelay;
  }
  return settings.timeGapBetweenMessages;
}

// Initialize storage on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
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
    },
    unsubscribedNumbers: []
  });
});