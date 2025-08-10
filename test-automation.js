// WhatsApp Automation Test Script
// This script is injected into WhatsApp Web and communicates with the extension

class WhatsAppAutomation {
  constructor() {
    this.isRunning = false;
    this.currentTask = null;
    this.retryCount = 0;
    this.maxRetries = 3;
  }

  // Main automation method
  async automateMessage(phone, message, settings = {}) {
    if (this.isRunning) {
      throw new Error('Automation already running');
    }

    this.isRunning = true;
    this.currentTask = { phone, message, settings };
    this.retryCount = 0;

    try {
      console.log('🚀 Starting WhatsApp automation...');
      console.log('📱 Phone:', phone);
      console.log('💬 Message:', message);
      console.log('⚙️ Settings:', settings);
      console.log('📍 Current URL:', window.location.href);
      console.log('🔍 WhatsApp elements check:');
      console.log('  - Chat list:', !!document.querySelector('[data-testid="chat-list"]'));
      console.log('  - Search bar:', !!document.querySelector('[data-testid="chat-list-search"]'));
      console.log('  - QR code:', !!document.querySelector('[data-testid="qr-code"]'));

      // Step 1: Ensure we're on the main chat list
      await this.ensureMainChatList();
      
      // Step 2: Search for contact
      await this.searchForContact(phone);
      
      // Step 3: Open or create chat
      await this.openOrCreateChat(phone);
      
      // Step 4: Wait for chat to be ready
      await this.waitForChatReady();
      
      // Step 5: Type and send message
      await this.sendMessage(message);
      
      console.log('✅ Automation completed successfully!');
      
      // Notify extension of success
      this.notifyExtension('MESSAGE_SENT', { success: true, phone, message });
      
      return { success: true };
      
    } catch (error) {
      console.error('❌ Automation failed:', error);
      console.error('❌ Error stack:', error.stack);
      
      // Notify extension of failure
      this.notifyExtension('MESSAGE_SENT', { 
        success: false, 
        error: error.message, 
        phone, 
        message 
      });
      
      throw error;
    } finally {
      this.isRunning = false;
      this.currentTask = null;
    }
  }

  async ensureMainChatList() {
    console.log('🔍 Step 1: Ensuring we\'re on main chat list...');
    
    // Check if we're already on the main chat list using multiple selectors
    const chatListSelectors = [
      '[data-testid="chat-list"]',
      '[data-testid="conversation-list"]',
      '.chat-list',
      '[role="list"]',
      '[data-testid*="chat"]',
      '[data-testid*="conversation"]'
    ];
    
    let chatList = null;
    let usedSelector = null;
    
    for (const selector of chatListSelectors) {
      chatList = document.querySelector(selector);
      if (chatList) {
        usedSelector = selector;
        break;
      }
    }
    
    if (chatList) {
      console.log(`✅ Already on main chat list (found with: ${usedSelector})`);
      return;
    }
    
    console.log('⚠️ Chat list not found, trying to navigate back...');
    
    // Try to navigate back to main chat list
    const backButton = document.querySelector('[data-testid="back"], [aria-label*="Back"], [title*="Back"]');
    if (backButton) {
      backButton.click();
      console.log('✅ Clicked back button');
      await this.sleep(1000);
    } else {
      console.log('⚠️ Back button not found, trying to refresh page...');
      // If no back button, try refreshing the page
      window.location.reload();
      await this.sleep(3000);
    }
    
    // Wait for chat list to appear with any of the selectors
    for (const selector of chatListSelectors) {
      try {
        await this.waitForElement(selector, 5000);
        console.log(`✅ Main chat list ready (found with: ${selector})`);
        return;
      } catch (error) {
        console.log(`⚠️ Selector ${selector} not found, trying next...`);
      }
    }
    
    throw new Error('Could not find main chat list after navigation');
  }

  async searchForContact(phone) {
    console.log('🔍 Step 2: Searching for contact...');
    
    // Find search bar using multiple selectors
    const searchBarSelectors = [
      '[data-testid="chat-list-search"]',
      '[data-testid="search-input"]',
      '[data-testid="search"]',
      'input[placeholder*="Search"]',
      'input[placeholder*="search"]',
      'input[type="text"]'
    ];
    
    let searchBar = null;
    let usedSelector = null;
    
    for (const selector of searchBarSelectors) {
      searchBar = document.querySelector(selector);
      if (searchBar) {
        usedSelector = selector;
        break;
      }
    }
    
    if (!searchBar) {
      throw new Error('Search bar not found with any selector');
    }
    
    console.log(`✅ Search bar found with selector: ${usedSelector}`);
    
    searchBar.click();
    searchBar.focus();
    
    // Clear existing text
    searchBar.value = '';
    searchBar.textContent = '';
    
    // Try different phone number formats
    const phoneFormats = [
      phone,
      phone.replace('+', ''),
      phone.replace('+', '00'),
      phone.replace(/[^0-9]/g, ''),
      phone.replace(/[^0-9]/g, '').slice(-9),
      phone.replace(/[^0-9]/g, '').slice(-10)
    ];
    
    // Try each format
    for (let format of phoneFormats) {
      try {
        searchBar.value = format;
        searchBar.textContent = format;
        
        // Trigger input events
        searchBar.dispatchEvent(new Event('input', { bubbles: true }));
        searchBar.dispatchEvent(new Event('change', { bubbles: true }));
        searchBar.dispatchEvent(new Event('keyup', { bubbles: true }));
        
        console.log('📱 Phone format entered:', format);
        break;
      } catch (error) {
        console.log('⚠️ Failed to set phone format:', format, error);
      }
    }
    
    // Wait for search to process
    await this.sleep(2000);
  }

  async openOrCreateChat(phone) {
    console.log('💬 Step 3: Opening or creating chat...');
    
    // First try to find existing contact
    const contactFound = await this.findExistingContact(phone);
    
    if (!contactFound) {
      // Try to create new chat
      await this.createNewChat(phone);
    }
  }

  async findExistingContact(phone) {
    console.log('🔍 Looking for existing contact...');
    
    const maxAttempts = 10;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      attempts++;
      
      // Look for contact elements with multiple selectors
      const selectors = [
        '[data-testid*="cell"]',
        '[data-testid*="chat"]', 
        '[data-testid*="conversation"]',
        '[data-testid*="row"]',
        '[role="row"]',
        '.chat'
      ];
      
      let contactElements = [];
      selectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        contactElements = contactElements.concat(Array.from(elements));
      });
      
      // Try to find contact by phone number
      for (let element of contactElements) {
        const text = element.textContent || element.innerText || '';
        const phoneVariants = [
          phone,
          phone.replace('+', ''),
          phone.replace('+', '00'),
          phone.replace(/[^0-9]/g, ''),
          phone.replace(/[^0-9]/g, '').slice(-9)
        ];
        
        const found = phoneVariants.some(variant => 
          text.includes(variant) || 
          text.replace(/[^0-9]/g, '').includes(variant)
        );
        
        if (found) {
          console.log('✅ Existing contact found:', text);
          
          try {
            element.click();
            console.log('✅ Contact clicked successfully');
            return true;
          } catch (clickError) {
            console.log('⚠️ Click failed, trying parent element');
            if (element.parentElement) {
              element.parentElement.click();
              console.log('✅ Parent element clicked');
              return true;
            }
          }
        }
      }
      
      if (attempts < maxAttempts) {
        console.log('⏳ Contact not found, waiting...');
        await this.sleep(2000);
      }
    }
    
    return false;
  }

  async createNewChat(phone) {
    console.log('🆕 Creating new chat...');
    
    // Look for "New chat" button
    const newChatButton = document.querySelector('[data-testid="new-chat"], [aria-label*="New chat"], [title*="New chat"]');
    if (!newChatButton) {
      throw new Error('New chat button not found');
    }
    
    newChatButton.click();
    console.log('✅ New chat button clicked');
    
    // Wait for new chat interface
    await this.sleep(2000);
    
    // Look for phone number input
    const phoneInput = await this.waitForElement('[data-testid="phone-number-input"], input[placeholder*="phone"], input[placeholder*="number"]', 10000);
    
    phoneInput.focus();
    phoneInput.value = phone;
    phoneInput.textContent = phone;
    phoneInput.dispatchEvent(new Event('input', { bubbles: true }));
    phoneInput.dispatchEvent(new Event('change', { bubbles: true }));
    
    console.log('📱 Phone number entered in new chat:', phone);
    
    // Wait for contact to appear and click it
    await this.waitForContactInNewChat(phone);
  }

  async waitForContactInNewChat(phone) {
    console.log('⏳ Waiting for contact in new chat...');
    
    const maxAttempts = 20;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      attempts++;
      
      const contactElements = document.querySelectorAll('[data-testid*="cell"], [data-testid*="row"]');
      
      for (let element of contactElements) {
        const text = element.textContent || element.innerText || '';
        if (text.includes(phone.replace(/[^0-9]/g, ''))) {
          element.click();
          console.log('✅ New contact clicked');
          return;
        }
      }
      
      if (attempts < maxAttempts) {
        await this.sleep(1000);
      } else {
        throw new Error('Contact did not appear in new chat');
      }
    }
  }

  async waitForChatReady() {
    console.log('💬 Step 4: Waiting for chat to be ready...');
    
    // Wait for message input to appear using multiple selectors
    const messageInputSelectors = [
      '[data-testid="conversation-compose-box-input"]',
      '[data-testid="message-input"]',
      '[data-testid="compose-input"]',
      'div[contenteditable="true"]',
      'div[role="textbox"]'
    ];
    
    let messageInput = null;
    let usedSelector = null;
    
    for (const selector of messageInputSelectors) {
      try {
        messageInput = await this.waitForElement(selector, 5000);
        usedSelector = selector;
        break;
      } catch (error) {
        console.log(`⚠️ Selector ${selector} not found, trying next...`);
      }
    }
    
    if (!messageInput) {
      throw new Error('Message input not found with any selector');
    }
    
    if (messageInput.disabled) {
      throw new Error('Message input is disabled');
    }
    
    console.log(`✅ Chat ready, message input found with selector: ${usedSelector}`);
  }

  async sendMessage(message) {
    console.log('✍️ Step 5: Typing and sending message...');
    
    // Find message input using multiple selectors
    const messageInputSelectors = [
      '[data-testid="conversation-compose-box-input"]',
      '[data-testid="message-input"]',
      '[data-testid="compose-input"]',
      'div[contenteditable="true"]',
      'div[role="textbox"]'
    ];
    
    let messageInput = null;
    let usedSelector = null;
    
    for (const selector of messageInputSelectors) {
      messageInput = document.querySelector(selector);
      if (messageInput) {
        usedSelector = selector;
        break;
      }
    }
    
    if (!messageInput) {
      throw new Error('Message input not found with any selector');
    }
    
    console.log(`✅ Message input found with selector: ${usedSelector}`);
    
    messageInput.focus();
    
    // Clear existing text
    messageInput.textContent = '';
    
    // Set message text
    messageInput.textContent = message;
    
    // Trigger input events
    messageInput.dispatchEvent(new Event('input', { bubbles: true }));
    messageInput.dispatchEvent(new Event('change', { bubbles: true }));
    
    console.log('✅ Message typed:', message);
    
    // Wait for send button to be enabled using multiple selectors
    const sendButtonSelectors = [
      '[data-testid="send"]:not([disabled])',
      '[data-testid="send-button"]:not([disabled])',
      'button[aria-label*="Send"]:not([disabled])',
      'button[title*="Send"]:not([disabled])',
      'button:not([disabled])'
    ];
    
    let sendButton = null;
    let usedButtonSelector = null;
    
    for (const selector of sendButtonSelectors) {
      try {
        sendButton = await this.waitForElement(selector, 5000);
        usedButtonSelector = selector;
        break;
      } catch (error) {
        console.log(`⚠️ Send button selector ${selector} not found, trying next...`);
      }
    }
    
    if (sendButton) {
      console.log(`✅ Send button found with selector: ${usedButtonSelector}`);
      sendButton.click();
      console.log('✅ Send button clicked');
      
      // Wait for message to be sent
      await this.sleep(2000);
      console.log('✅ Message sent successfully!');
    } else {
      throw new Error('Send button not found or disabled with any selector');
    }
  }

  async waitForElement(selector, timeout = 10000) {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      const element = document.querySelector(selector);
      if (element) {
        return element;
      }
      await this.sleep(500);
    }
    
    throw new Error(`Element not found: ${selector}`);
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  notifyExtension(type, data) {
    try {
      // Try to send message to extension
      if (window.chrome && window.chrome.runtime) {
        window.chrome.runtime.sendMessage({
          type: type,
          payload: data
        });
      }
      
      // Also post message for debugging
      window.postMessage({
        type: type,
        payload: data
      }, '*');
      
      console.log('📤 Extension notified:', type, data);
    } catch (error) {
      console.log('⚠️ Failed to notify extension:', error);
    }
  }

  // Public methods for external use
  async testAutomation(phone, message) {
    return this.automateMessage(phone, message);
  }

  async quickTest() {
    return this.testAutomation('1234567890', 'Hello! This is a test message from the automation script.');
  }
}

// Create global instance
window.whatsappAutomation = new WhatsAppAutomation();

// Add helper functions to global scope
window.testWhatsApp = (phone, message) => {
  return window.whatsappAutomation.testAutomation(phone, message);
};

window.quickTest = () => {
  return window.whatsappAutomation.quickTest();
};

// Add a simple test function for debugging
window.simpleTest = async () => {
  console.log('🧪 Simple test starting...');
  try {
    console.log('📍 Current URL:', window.location.href);
    console.log('🔍 Checking for WhatsApp Web elements...');
    
    // Check for multiple possible selectors for each element type
    const selectors = {
      chatList: [
        '[data-testid="chat-list"]',
        '[data-testid="conversation-list"]',
        '[data-testid="chat-list"]',
        '.chat-list',
        '[role="list"]',
        '[data-testid*="chat"]',
        '[data-testid*="conversation"]'
      ],
      searchBar: [
        '[data-testid="chat-list-search"]',
        '[data-testid="search-input"]',
        '[data-testid="search"]',
        'input[placeholder*="Search"]',
        'input[placeholder*="search"]',
        'input[type="text"]'
      ],
      qrCode: [
        '[data-testid="qr-code"]',
        '[data-testid="qr"]',
        '.qr-code',
        '[alt*="QR"]',
        'img[alt*="QR"]'
      ],
      messageInput: [
        '[data-testid="conversation-compose-box-input"]',
        '[data-testid="message-input"]',
        '[data-testid="compose-input"]',
        'div[contenteditable="true"]',
        'div[role="textbox"]'
      ]
    };
    
    const results = {};
    
    // Check each category of elements
    for (const [category, categorySelectors] of Object.entries(selectors)) {
      results[category] = { found: false, element: null, selector: null };
      
      for (const selector of categorySelectors) {
        const element = document.querySelector(selector);
        if (element) {
          results[category] = { found: true, element, selector };
          break;
        }
      }
    }
    
    // Log detailed results
    console.log('🔍 Element detection results:');
    for (const [category, result] of Object.entries(results)) {
      console.log(`  - ${category}: ${result.found ? '✅ Found' : '❌ Not found'}`);
      if (result.found) {
        console.log(`    Selector: ${result.selector}`);
        console.log(`    Element:`, result.element);
      }
    }
    
    // Check if we're on WhatsApp Web
    const isWhatsAppWeb = window.location.href.includes('web.whatsapp.com');
    console.log('🌐 Is WhatsApp Web:', isWhatsAppWeb);
    
    // Check for common WhatsApp Web indicators
    const pageTitle = document.title;
    const hasWhatsAppTitle = pageTitle.includes('WhatsApp') || pageTitle.includes('WhatsApp Web');
    console.log('📄 Page title:', pageTitle);
    console.log('📄 Has WhatsApp in title:', hasWhatsAppTitle);
    
    // Check for QR code (not logged in)
    if (results.qrCode.found) {
      console.log('⚠️ QR code detected - not logged in to WhatsApp');
      return { 
        success: false, 
        error: 'Not logged in to WhatsApp',
        details: {
          url: window.location.href,
          title: pageTitle,
          elements: results
        }
      };
    }
    
    // Check if we have essential elements for automation
    const hasEssentialElements = results.chatList.found || results.searchBar.found || results.messageInput.found;
    
    if (!hasEssentialElements) {
      console.log('⚠️ Essential WhatsApp elements not found');
      
      // Try to find ANY elements that might be WhatsApp-related
      const allElements = document.querySelectorAll('*');
      const whatsappElements = [];
      
      for (const element of allElements) {
        const testId = element.getAttribute('data-testid');
        const className = element.className;
        const id = element.id;
        
        if (testId && (testId.includes('chat') || testId.includes('message') || testId.includes('search') || testId.includes('conversation'))) {
          whatsappElements.push({ element, testId, className, id });
        }
      }
      
      console.log('🔍 Found WhatsApp-related elements:', whatsappElements);
      
      return { 
        success: false, 
        error: 'WhatsApp elements not found',
        details: {
          url: window.location.href,
          title: pageTitle,
          elements: results,
          whatsappElements: whatsappElements.slice(0, 10) // Limit to first 10
        }
      };
    }
    
    console.log('✅ WhatsApp Web detected and ready for automation');
    return { 
      success: true, 
      message: 'WhatsApp Web ready for automation',
      details: {
        url: window.location.href,
        title: pageTitle,
        elements: results
      }
    };
    
  } catch (error) {
    console.error('❌ Simple test failed:', error);
    return { 
      success: false, 
      error: error.message,
      details: {
        url: window.location.href,
        title: document.title,
        stack: error.stack
      }
    };
  }
};

// Add a comprehensive debug function to dump all elements
window.dumpElements = () => {
  console.log('🔍 Dumping all elements for debugging...');
  
  const allElements = document.querySelectorAll('*');
  const elementsWithAttributes = [];
  
  for (const element of allElements) {
    const testId = element.getAttribute('data-testid');
    const className = element.className;
    const id = element.id;
    const tagName = element.tagName;
    const text = element.textContent?.slice(0, 100) || '';
    const placeholder = element.getAttribute('placeholder') || '';
    const ariaLabel = element.getAttribute('aria-label') || '';
    const title = element.getAttribute('title') || '';
    const role = element.getAttribute('role') || '';
    
    if (testId || className || id || text.includes('WhatsApp') || text.includes('chat') || text.includes('message') || text.includes('search')) {
      elementsWithAttributes.push({
        tagName,
        testId,
        className,
        id,
        text: text.trim(),
        placeholder,
        ariaLabel,
        title,
        role,
        element
      });
    }
  }
  
  console.log('📋 Elements with relevant attributes:', elementsWithAttributes.slice(0, 50)); // Limit to first 50
  
  // Also log all data-testid attributes
  const allTestIds = Array.from(allElements)
    .map(el => el.getAttribute('data-testid'))
    .filter(id => id)
    .filter((id, index, arr) => arr.indexOf(id) === index); // Remove duplicates
  
  console.log('🏷️ All data-testid attributes found:', allTestIds);
  
  return {
    totalElements: allElements.length,
    relevantElements: elementsWithAttributes.length,
    testIds: allTestIds,
    elements: elementsWithAttributes.slice(0, 50)
  };
};

// Notify that automation is ready
console.log('🚀 WhatsApp Automation loaded and ready!');
console.log('📱 Use testWhatsApp(phone, message) to test automation');
console.log('⚡ Use quickTest() for a quick test with sample data');
console.log('🧪 Use simpleTest() for basic WhatsApp Web detection');
console.log('🔍 Use dumpElements() to see all available elements for debugging');
console.log('🔍 Example: testWhatsApp("+1234567890", "Hello World!")');
console.log('🔍 Example: dumpElements() to debug element detection');

// Listen for messages from extension
window.addEventListener('message', (event) => {
  if (event.data.type === 'AUTOMATE_MESSAGE') {
    const { phone, message, settings } = event.data.payload;
    window.whatsappAutomation.automateMessage(phone, message, settings);
  }
});

// Also listen for chrome runtime messages
if (window.chrome && window.chrome.runtime) {
  window.chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'AUTOMATE_MESSAGE') {
      const { phone, message, settings } = request.payload;
      window.whatsappAutomation.automateMessage(phone, message, settings)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true; // Keep message channel open for async response
    }
  });
}
