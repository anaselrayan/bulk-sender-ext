// Background script for WhatsApp Bulk Messenger
let activeCampaigns = new Map();
let messageSettings = null;

// Listen for messages from popup and content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background script received message:', request);
  
  switch (request.type) {
    case 'START_BULK_SENDING':
      handleBulkSending(request.payload).then(sendResponse);
      return true;
    case 'PAUSE_CAMPAIGN':
      pauseCampaign(request.payload.campaignId).then(sendResponse);
      return true;
    case 'RESUME_CAMPAIGN':
      resumeCampaign(request.payload.campaignId).then(sendResponse);
      return true;
    case 'STOP_CAMPAIGN':
      stopCampaign(request.payload.campaignId).then(sendResponse);
      return true;
    case 'CHECK_WHATSAPP_STATUS':
      checkWhatsAppStatus().then(sendResponse);
      return true;
    case 'TEST_AUTOMATION':
      testAutomation(request.payload).then(sendResponse);
      return true;
    case 'DUMP_ELEMENTS':
      dumpElements().then(sendResponse);
      return true;
    case 'WHATSAPP_STATUS_UPDATE':
      console.log('Background script received status:', request.payload);
      break;
    default:
      console.log('Unknown message type:', request.type);
  }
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
        console.log(`Attempting to send message to ${fullPhone} (attempt ${retryCount + 1}/${settings.maxRetries})`);
        
        await sendMessage(fullPhone, message, campaign.attachedFile, settings);
        success = true;
        campaign.stats.sent++;
        
        console.log(`Message sent successfully to ${fullPhone}`);
        
        // Update storage stats
        await updateStorageStats({ sent: 1, pending: -1 });
        
      } catch (error) {
        console.error(`Failed to send message to ${fullPhone} (attempt ${retryCount + 1}):`, error);
        retryCount++;
        campaign.stats.retries++;
        
        if (retryCount >= settings.maxRetries) {
          campaign.stats.failed++;
          await updateStorageStats({ failed: 1, pending: -1 });
          console.log(`Failed to send message to ${fullPhone} after ${settings.maxRetries} attempts`);
        } else {
          // Wait before retry with exponential backoff
          const waitTime = Math.min(5000 * Math.pow(2, retryCount), 30000);
          console.log(`Waiting ${waitTime}ms before retry...`);
          await sleep(waitTime);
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
  
  try {
    // First, inject the automation script if it's not already there
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['test-automation.js']
    });
    
    console.log('✅ Automation script injected successfully');
    
    // Wait a moment for the script to load and initialize
    await sleep(2000);
    
    // Now execute the automation and wait for it to complete
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: executeAutomation,
      args: [phone, message, attachedFile, settings]
    });

    console.log('🔍 Automation execution result:', result);

    if (result[0].result && result[0].result.error) {
      throw new Error(result[0].result.error);
    }
    
    if (!result[0].result || !result[0].result.success) {
      throw new Error('Automation did not complete successfully');
    }
    
    console.log('✅ Message automation completed successfully');
    
  } catch (error) {
    console.error('❌ Failed to send message:', error);
    throw error;
  }
}

// This function runs in the context of the WhatsApp Web page
function executeAutomation(phone, message, attachedFileBase64, settings) {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('🚀 Starting automation execution...');
      console.log('📱 Phone:', phone);
      console.log('💬 Message:', message);
      
      // Check if automation script is loaded
      if (!window.whatsappAutomation) {
        console.error('❌ Automation script not loaded');
        reject(new Error('Automation script not loaded. Please refresh the page and try again.'));
        return;
      }
      
      console.log('✅ Automation script found, starting automation...');
      
      // Start the automation directly
      try {
        const result = await window.whatsappAutomation.automateMessage(phone, message, settings);
        console.log('✅ Automation completed with result:', result);
        resolve(result);
      } catch (automationError) {
        console.error('❌ Automation execution failed:', automationError);
        reject(automationError);
      }
        
    } catch (error) {
      console.error('❌ Error setting up automation:', error);
      reject(error);
    }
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

async function testAutomation(params) {
  try {
    console.log('🧪 Testing automation system...');
    
    const tabs = await chrome.tabs.query({ url: "https://web.whatsapp.com/*" });
    if (tabs.length === 0) {
      return { success: false, error: 'WhatsApp Web not found' };
    }

    const tab = tabs[0];
    
    // First inject the automation script
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['test-automation.js']
    });
    
    console.log('✅ Script injected, waiting for initialization...');
    await sleep(2000);
    
    // Test basic functionality
    const testResult = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        console.log('🧪 Running automation test...');
        
        if (!window.whatsappAutomation) {
          return { success: false, error: 'Automation script not loaded' };
        }
        
        if (!window.simpleTest) {
          return { success: false, error: 'Test functions not available' };
        }
        
        // Run the simple test
        return window.simpleTest();
      }
    });
    
    console.log('🧪 Test result:', testResult);
    return testResult[0].result;
    
  } catch (error) {
    console.error('❌ Automation test failed:', error);
    return { success: false, error: error.message };
  }
}

async function dumpElements() {
  try {
    const tabs = await chrome.tabs.query({ url: "https://web.whatsapp.com/*" });
    if (tabs.length === 0) {
      return { success: false, error: 'WhatsApp Web not found' };
    }

    const tab = tabs[0];
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const elements = [];
        const traverse = (node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            elements.push({
              tagName: node.tagName,
              id: node.id,
              className: node.className,
              textContent: node.textContent,
              innerHTML: node.innerHTML,
              attributes: Array.from(node.attributes).map(attr => ({
                name: attr.name,
                value: attr.value
              })),
              children: Array.from(node.children).map(child => ({
                tagName: child.tagName,
                id: child.id,
                className: child.className,
                textContent: child.textContent,
                innerHTML: child.innerHTML,
                attributes: Array.from(child.attributes).map(attr => ({
                  name: attr.name,
                  value: attr.value
                }))
              }))
            });
          }
          Array.from(node.children).forEach(traverse);
        };
        traverse(document.body);
        return elements;
      }
    });

    return result[0].result;
  } catch (error) {
    console.error('❌ Failed to dump elements:', error);
    return { success: false, error: error.message };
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