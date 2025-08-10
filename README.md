# WhatsApp Bulk Messenger Chrome Extension

A comprehensive Chrome extension for bulk messaging on WhatsApp Web with advanced features including AI message rewriting, automatic reply analysis, and anti-ban protection.

## Features

### Core Functionality
- **Bulk Messaging**: Send messages to multiple contacts with personalization
- **Contact Management**: Import contacts via CSV/XLSX or add manually
- **File Attachments**: Support for images, documents, and media (max 8MB)
- **Campaign Tracking**: Monitor message delivery status and statistics

### Advanced Features
- **AI Message Redrafter**: Automatically rewrite messages to be less spammy
- **Anti-Ban Protection**: Random delays (5-15 seconds) between messages
- **Reply Analysis**: Automatically categorize incoming replies as:
  - Auto-replies
  - Unsubscribe requests
  - Interested leads
  - Not interested responses
- **Unsubscribe Management**: Automatic opt-out list management
- **Real-time Statistics**: Dashboard with comprehensive metrics

### User Interface
- **Clean Design**: Modern, WhatsApp-inspired interface
- **Three Main Tabs**: Send Messages, Reports, Replies
- **Responsive Layout**: Works well in extension popup
- **Progress Tracking**: Real-time campaign progress updates

## Installation

1. Clone or download this repository
2. Run `npm install` to install dependencies
3. Run `npm run build` to build the extension
4. Open Chrome and go to `chrome://extensions/`
5. Enable "Developer mode"
6. Click "Load unpacked" and select the `dist` folder
7. Add your own icon files (16x16, 32x32, 48x48, 128x128 PNG) to the `icons` folder

## Usage

### Getting Started
1. Open WhatsApp Web in a Chrome tab
2. Click the extension icon to open the popup
3. Navigate to the "Send messages" tab

### Adding Contacts
- **Manual Entry**: Select country code and enter phone number
- **Bulk Import**: Upload CSV/XLSX files with phone numbers
- **Contact Management**: View and remove contacts from the list

### Sending Messages
1. Add your contacts
2. Compose your message (use placeholders like {name} for personalization)
3. Optionally attach files (max 8MB)
4. Enable unsubscribe option if needed
5. Click "Send" to start the campaign

### AI Message Redrafter
- Click the magic wand icon in the message box
- The AI will rewrite your message to be less spammy
- Fallback transformations are applied if AI service is unavailable

### Viewing Reports
- **Total Summary**: See campaign statistics at a glance
- **Past Campaigns**: Track all your previous campaigns
- **Action Buttons**: View detailed reports or resume paused campaigns

### Managing Replies
- **Automatic Analysis**: Replies are categorized automatically
- **Export Data**: Download reply data as CSV
- **Campaign Insights**: See reply statistics per campaign

## Technical Details

### Architecture
- **Manifest V3**: Modern Chrome extension format
- **React + TypeScript**: Modern frontend development
- **Background Scripts**: Handle message sending and monitoring
- **Content Scripts**: Monitor WhatsApp Web for replies
- **Chrome Storage**: Persistent data storage

### Anti-Ban Features
1. **Random Delays**: 5-15 second delays between messages
2. **Personalization**: Replace {name} and other placeholders
3. **Unsubscribe Filtering**: Skip numbers that opted out
4. **Natural Timing**: Mimics human behavior patterns

### Data Storage
- Contacts and campaigns
- Message statistics
- Reply analysis data
- Unsubscribed phone numbers
- Campaign progress tracking

### Security & Privacy
- All data stored locally in Chrome storage
- No external servers for message processing
- Optional AI service integration
- Respects user privacy and WhatsApp terms

## Development

### Project Structure
```
src/
├── components/     # Reusable UI components
├── pages/         # Main tab components
├── services/      # API and storage services
├── utils/         # Utility functions
└── styles/        # CSS styles
```

### Key Files
- `manifest.json`: Extension configuration
- `background.js`: Background message processing
- `content.js`: WhatsApp Web integration
- `popup.tsx`: Main extension popup

### Building
```bash
npm install
npm run build
```

### Development Mode
```bash
npm run dev
```

## API Integration

### AI Message Redrafter
The extension can integrate with an AI service endpoint:
```
POST /api/redraft-message
{
  "message": "Original message text"
}
```

Response:
```
{
  "redraftedMessage": "Improved message text"
}
```

## Compliance & Ethics

### WhatsApp Terms of Service
- This extension operates within WhatsApp Web's browser environment
- Users are responsible for complying with WhatsApp's terms of service
- Bulk messaging should only be used for legitimate business purposes

### Anti-Spam Features
- Built-in unsubscribe management
- Automatic opt-out list maintenance
- AI-powered message improvement
- Respectful timing between messages

### Best Practices
- Always provide unsubscribe options
- Respect recipient preferences
- Use personalization appropriately
- Monitor reply sentiment
- Maintain clean contact lists

## Troubleshooting

### Common Issues
1. **WhatsApp Web not detected**: Ensure WhatsApp Web is open in a Chrome tab
2. **Messages not sending**: Check internet connection and WhatsApp Web status
3. **Extension not loading**: Verify all files are in the correct locations
4. **Import issues**: Ensure CSV/XLSX files contain valid phone numbers

### Error Handling
- Comprehensive error logging
- User-friendly error messages
- Graceful fallbacks for API failures
- Storage error recovery

## Roadmap

### Planned Features
- [ ] Message templates system
- [ ] Advanced personalization variables
- [ ] Scheduling capabilities
- [ ] Integration with CRM systems
- [ ] Advanced analytics dashboard
- [ ] A/B testing for messages

### Performance Improvements
- [ ] Optimized message queuing
- [ ] Better memory management
- [ ] Enhanced error recovery
- [ ] Improved UI responsiveness

## License

This project is provided as-is for educational and legitimate business purposes. Users are responsible for complying with all applicable terms of service and regulations.

## Support

For issues, questions, or feature requests, please refer to the project documentation or create an issue in the repository.