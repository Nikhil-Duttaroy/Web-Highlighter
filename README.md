# Web Highlighter Chrome Extension

A Chrome extension that allows users to highlight text on any webpage and save highlights locally.

## Features

- **Text Selection**: Select any text on any webpage
- **Highlight Popup**: Shows a "Save Highlight?" popup near the selected text
- **Local Storage**: All highlights are saved locally in Chrome storage
- **Highlight Management**: View all saved highlights in a scrollable list
- **Delete Highlights**: Remove individual highlights or clear all at once
- **Smart Formatting**: Highlights show domain, timestamp, and formatted text

## Installation

### Method 1: Load Unpacked Extension (Development)

1. Download or clone this repository to your local machine
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked" and select the folder containing the extension files
5. The extension should now appear in your extensions list

### Method 2: Pack Extension (Distribution)

1. In `chrome://extensions/`, click "Pack extension"
2. Select the extension directory
3. Chrome will create a `.crx` file that can be installed

## Usage

### Saving Highlights

1. Navigate to any webpage
2. Select text by clicking and dragging or using keyboard selection
3. A small popup will appear asking "Save Highlight?"
4. Click the popup to save the highlight
5. A green notification will confirm the highlight was saved

### Viewing Highlights

1. Click the extension icon in the Chrome toolbar
2. A popup will open showing all saved highlights
3. Highlights are sorted by date (newest first)
4. Each highlight shows:
   - The highlighted text
   - Website domain
   - Relative timestamp (e.g., "2h ago", "3d ago")

### Managing Highlights

- **Delete Individual**: Click the "Delete" button on any highlight
- **Clear All**: Use the "Clear All Highlights" button at the bottom
- **Confirmation**: Deleting all highlights requires confirmation

## File Structure

```
web-highlighter/
├── manifest.json          # Extension configuration
├── content.js            # Content script for webpage interaction
├── content.css           # Styles for highlight popup
├── popup.html            # Extension popup interface
├── popup.js              # Popup functionality
├── background.js         # Background service worker
└── README.md             # This file
```

## Technical Details

- **Manifest Version**: 3 (latest Chrome extension standard)
- **Permissions**: 
  - `activeTab`: Access to current tab for text selection
  - `storage`: Local storage for saving highlights
- **Content Scripts**: Run on all URLs to enable highlighting
- **Local Storage**: Uses Chrome's local storage API for persistence
- **Service Worker**: Background script for extension lifecycle management

## Browser Compatibility

- Chrome 88+ (Manifest V3 support)
- Edge 88+ (Chromium-based)
- Other Chromium-based browsers

## Privacy

- All highlights are stored locally on your device
- No data is sent to external servers
- No tracking or analytics
- Works completely offline

## Troubleshooting

### Extension Not Working
1. Check if the extension is enabled in `chrome://extensions/`
2. Refresh the webpage you're trying to highlight on
3. Ensure the extension has permission for the current site

### Highlights Not Saving
1. Check Chrome's storage quota in `chrome://settings/content/storage`
2. Try clearing some browser data if storage is full
3. Restart Chrome and reload the extension

### Popup Not Opening
1. Click the extension icon in the toolbar
2. If no icon appears, check if the extension is properly loaded
3. Try reloading the extension in `chrome://extensions/`

## Development

To modify the extension:

1. Edit the source files
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension
4. Test your changes

## License

This project is open source and available under the MIT License.

## Contributing

Feel free to submit issues, feature requests, or pull requests to improve the extension.
