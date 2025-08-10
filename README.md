# WhatsApp Bulk Messenger

A comprehensive Chrome extension for sending bulk messages on WhatsApp Web with advanced automation capabilities.

## Features

- **Bulk Message Sending**: Send messages to multiple contacts automatically
- **Smart Automation**: Advanced automation system that handles contact search, chat creation, and message sending
- **Contact Management**: Import contacts from CSV, manage country codes, and track unsubscribed numbers
- **Campaign Management**: Create, pause, resume, and monitor message campaigns
- **Reply Monitoring**: Automatically categorize and track incoming replies
- **Statistics & Analytics**: Comprehensive reporting on message success rates and engagement
- **Settings & Customization**: Configurable delays, retry logic, and automation parameters

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the project folder
5. The extension should now appear in your Chrome toolbar

## Usage

### Basic Setup

1. **Open WhatsApp Web**: Navigate to [web.whatsapp.com](https://web.whatsapp.com) and scan the QR code
2. **Open Extension**: Click the WhatsApp Bulk Messenger icon in your Chrome toolbar
3. **Configure Settings**: Set your preferred message delays and automation parameters

### Sending Messages

1. **Import Contacts**: Use the Contacts section to add phone numbers with country codes
2. **Create Message**: Write your message in the Message section
3. **Start Campaign**: Click "Start Sending" to begin the automated process

### Automation System

The extension uses an advanced automation system that:

- **Automatically searches** for contacts in your WhatsApp contacts
- **Creates new chats** for numbers not in your contacts
- **Handles navigation** between different WhatsApp Web screens
- **Manages timing** and retry logic for reliable message delivery
- **Provides real-time feedback** on automation progress

### Debug and Testing

Use the included debug tool (`debug-whatsapp.html`) to:

- Test the automation system manually
- Debug issues with contact search or message sending
- Monitor automation execution in real-time
- Verify WhatsApp Web integration

## Technical Details

### Architecture

- **Background Script** (`background.js`): Manages campaigns and coordinates automation
- **Content Script** (`content.js`): Monitors WhatsApp Web for replies and status changes
- **Automation Script** (`test-automation.js`): Handles WhatsApp Web automation and element interaction
- **Popup Interface** (`popup.tsx`): User interface for managing campaigns and settings

### Automation Process

1. **Contact Search**: Automatically searches for existing contacts
2. **Chat Creation**: Creates new chats for unknown numbers
3. **Message Input**: Types and sends messages with proper timing
4. **Status Monitoring**: Tracks message delivery and handles errors
5. **Retry Logic**: Automatically retries failed messages

### Element Detection

The automation system uses multiple strategies to find WhatsApp Web elements:

- **Primary Selectors**: Uses `data-testid` attributes for reliable element identification
- **Fallback Selectors**: Multiple selector strategies for different WhatsApp Web versions
- **Dynamic Waiting**: Intelligent waiting for elements to appear and become interactive
- **Error Handling**: Graceful fallbacks when elements are not found

## Configuration

### Message Settings

- **Time Gap**: Delay between messages (5-30 seconds recommended)
- **Max Messages/Hour**: Rate limiting to avoid spam detection
- **Randomize Delay**: Adds randomization to avoid detection patterns
- **Retry Logic**: Automatic retry for failed messages

### Automation Settings

- **Contact Search Timeout**: How long to wait for contact search results
- **Element Wait Timeout**: Maximum time to wait for UI elements
- **Auto-scroll**: Automatically scroll to find elements
- **Selector Fallbacks**: Multiple strategies for element detection

## Troubleshooting

### Common Issues

1. **"WhatsApp Web not found"**: Ensure you're logged into WhatsApp Web
2. **"Contact not found"**: Check phone number format and try refreshing
3. **"Automation timeout"**: Increase timeout settings or check internet connection
4. **"Element not found"**: WhatsApp Web may have updated - check selectors

### Debug Steps

1. **Use Debug Tool**: Open `debug-whatsapp.html` to test automation manually
2. **Check Console**: Look for error messages in browser console
3. **Verify Elements**: Use browser dev tools to check if WhatsApp elements are present
4. **Refresh Page**: Sometimes WhatsApp Web needs a refresh to work properly

### Performance Tips

- **Limit Batch Size**: Send messages in smaller batches (10-20 contacts)
- **Use Delays**: Maintain 5-10 second delays between messages
- **Monitor Status**: Watch for rate limiting or temporary blocks
- **Test First**: Always test with a small group before large campaigns

## Development

### Building

```bash
npm install
npm run build
```

### Testing

1. Load the extension in Chrome
2. Open WhatsApp Web
3. Use the debug tool to test automation
4. Check console for any errors

### File Structure

```
project/
├── background.js          # Background script for campaign management
├── content.js            # Content script for reply monitoring
├── test-automation.js    # WhatsApp Web automation logic
├── popup.tsx            # Extension popup interface
├── debug-whatsapp.html   # Debug and testing tool
└── src/                 # Source code for React components
    ├── components/      # UI components
    ├── pages/          # Main application pages
    ├── services/       # Business logic and API calls
    └── types/          # TypeScript type definitions
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Disclaimer

This extension is for educational and legitimate business use only. Please:

- Respect WhatsApp's terms of service
- Use reasonable delays between messages
- Don't spam or harass users
- Comply with local laws and regulations
- Test thoroughly before production use

## Support

For issues and questions:

1. Check the troubleshooting section
2. Use the debug tool to isolate problems
3. Check browser console for error messages
4. Review WhatsApp Web element selectors
5. Open an issue with detailed information