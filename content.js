// Content script for Web Highlighter extension
// This script runs on every webpage and handles text selection, popup creation, and highlight saving

// Prevent multiple instances - ensures only one highlighter runs per page
if (window.webHighlighter) {
  // WebHighlighter already exists, skip initialization
} else {
  /**
   * WebHighlighter Module - Main functionality for text highlighting and saving
   * Uses module pattern for better encapsulation and performance
   * 
   * ARCHITECTURE EXPLANATION:
   * - Module Pattern: Uses IIFE (Immediately Invoked Function Expression) for encapsulation
   * - Private Variables: All state variables are private and can't be accessed from outside
   * - Public API: Only the 'init' function is exposed to start the highlighter
   * - Event-Driven: Responds to user interactions (text selection, clicks, etc.)
   */
  const WebHighlighter = (function() {
    // ===== PRIVATE STATE VARIABLES =====
    // These variables are encapsulated within the module and can't be accessed externally
    
    let highlights = [];           // Stores highlights loaded from Chrome storage
    let currentSelection = null;   // Currently selected text range
    let popup = null;              // Current highlight popup element (if visible)
    let popupHovered = false;      // Tracks if user is hovering over the popup

    // ===== INITIALIZATION FUNCTION =====
    /**
     * Initialize the highlighter - setup event listeners and load existing highlights
     * This is the main entry point that gets everything running
     */
    function init() {
      // Clean up any existing popups from previous sessions
      cleanupExistingPopups();
      
      // Load previously saved highlights from Chrome storage
      loadHighlights();
      
      // Setup all event listeners for user interactions
      setupEventListeners();
    }

    // ===== CLEANUP FUNCTIONS =====
    /**
     * Remove any existing highlight popups that might be left over
     * This prevents duplicate popups if the page is refreshed or the script reloads
     */
    function cleanupExistingPopups() {
      const existingPopups = document.querySelectorAll('.highlight-popup, .highlight-notification');
      if (existingPopups.length > 0) {
        existingPopups.forEach(popup => popup.remove());
      }
    }

    // ===== EVENT HANDLING SYSTEM =====
    /**
     * Setup all event listeners for text selection and popup management
     * 
     * EVENT EXPLANATION:
     * - mouseup: Fires when user releases mouse button (common text selection method)
     * - keyup: Fires when user releases keyboard key (for keyboard-based selection)
     * - selectionchange: Fires whenever text selection changes (most reliable)
     * - click: Fires when user clicks anywhere (for popup management)
     */
    function setupEventListeners() {
      // Single function handles all text selection events for consistency
      document.addEventListener('mouseup', handleTextSelection);
      document.addEventListener('keyup', handleTextSelection);
      document.addEventListener('selectionchange', handleTextSelection);
      
      // Handle clicks for popup visibility management
      document.addEventListener('click', handleClick);
    }

    /**
     * Handle text selection events from mouse, keyboard, or programmatic changes
     * This is the core function that detects when user selects text
     * 
     * @param {Event} event - The triggering event (optional for selectionchange)
     * 
     * HOW IT WORKS:
     * 1. Gets the current text selection from the page
     * 2. Checks if there's actually selected text (not empty)
     * 3. Stores the selection and shows the highlight popup
     */
    function handleTextSelection(event = null) {
      const selection = window.getSelection();
      if (selection.toString().trim().length > 0) {
        currentSelection = selection;
        showHighlightPopup(event);
      }
    }

    /**
     * Handle click events to manage popup visibility
     * This function determines when to hide the popup based on user clicks
     * 
     * @param {Event} event - The click event
     * 
     * LOGIC EXPLANATION:
     * 1. If clicking on popup itself → keep it visible
     * 2. If clicking on selected text → keep it visible  
     * 3. If clicking elsewhere → hide the popup
     */
    function handleClick(event) {
      // If clicking on the popup itself, don't hide it
      if (popup && popup.contains(event.target)) {
        return;
      }
      
      // If clicking on selected text, keep popup visible
      if (isTextSelected()) {
        return;
      }
      
      // If clicking elsewhere and no text is selected, hide popup
      if (popup && !isTextSelected()) {
        hideHighlightPopup();
      }
    }

    // ===== POPUP MANAGEMENT SYSTEM =====
    /**
     * Show the highlight popup near the selected text
     * This function creates and positions the "Save Highlight" popup
     * 
     * @param {Event} event - The event that triggered the popup
     * 
     * POPUP CREATION FLOW:
     * 1. Check if popup already exists (prevent duplicates)
     * 2. Get the selected text range and its position
     * 3. Validate the position coordinates
     * 4. Create and position the popup with a small delay for stability
     */
    function showHighlightPopup(event) {
      // Prevent multiple popups from appearing simultaneously
      if (popup) {
        return;
      }
      
      const selection = window.getSelection();
      if (!selection.rangeCount) {
        return;
      }

      // Get the bounding rectangle of the selected text
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      // Check if we have valid coordinates (text might be invisible or collapsed)
      if (rect.width === 0 || rect.height === 0) {
        // Fallback: try to get position from the mouse event
        if (event) {
          showPopupAtPosition(event.clientX, event.clientY);
          return;
        }
      }
      setTimeout(() => {
        if (selection.toString().trim().length > 0 && !popup) {
          // Position popup below the selected text, centered horizontally
          showPopupAtPosition(rect.left + rect.width/2, rect.bottom + 5);
        }
      }, 100);
    }

    /**
     * Create and position the highlight popup at specific coordinates
     * This function builds the actual popup element and positions it on screen
     * 
     * @param {number} x - X coordinate for popup positioning
     * @param {number} y - Y coordinate for popup positioning
     * 
     * POPUP BUILDING PROCESS:
     * 1. Create popup container with save button
     * 2. Position it on screen with bounds checking
     * 3. Add hover events for better user experience
     * 4. Add click handler for the save button
     * 5. Add smooth animation for professional appearance
     */
    function showPopupAtPosition(x, y) {
      // Double-check we don't already have a popup (safety check)
      if (popup) {
        return;
      }
      
      // Create popup container with save button
      popup = document.createElement('div');
      popup.className = 'highlight-popup';
      popup.innerHTML = `
        <button class="save-highlight-btn">Save Highlight</button>
      `;
      
      // Position popup on screen with bounds checking to prevent it going off-screen
      popup.style.position = 'fixed';
      popup.style.top = `${Math.max(10, y + window.scrollY)}px`;      // Minimum 10px from top
      popup.style.left = `${Math.max(10, x - 60)}px`;                  // Center popup (60px = half width)
      popup.style.zIndex = '10000';                                     // Ensure it's above other content
      popup.style.pointerEvents = 'auto';                               // Make it clickable
      
      // Add hover events to keep popup visible while user is interacting with it
      popup.addEventListener('mouseenter', () => {
        popupHovered = true;
      });
      
      popup.addEventListener('mouseleave', () => {
        popupHovered = false;
        // Check if we should hide the popup after a short delay
        // This prevents popup from disappearing immediately when mouse leaves
        setTimeout(() => {
          if (!popupHovered && !isTextSelected()) {
            hideHighlightPopup();
          }
        }, 500);
      });
      
      // Add save button functionality - this is where the magic happens!
      popup.querySelector('.save-highlight-btn').addEventListener('click', () => {
        const selection = window.getSelection();
        if (selection.toString().trim()) {
          // Save the highlighted text with page information
          saveHighlight(selection.toString(), window.location.href, window.location.hostname);
        }
      });
      
      // Add popup to the page
      document.body.appendChild(popup);
      
      // Add smooth animation for professional appearance
      popup.style.opacity = '0';
      popup.style.transform = 'translateY(-10px)';
      popup.style.transition = 'opacity 0.2s, transform 0.2s';
      
      // Trigger the animation after a tiny delay
      setTimeout(() => {
        if (popup) {
          popup.style.opacity = '1';
          popup.style.transform = 'translateY(0)';
        }
      }, 10);
    }

    /**
     * Hide the current highlight popup
     * Removes the popup from the DOM and resets the popup variable
     */
    function hideHighlightPopup() {
      if (popup) {
        popup.remove();
        popup = null;
      }
    }

    // ===== HIGHLIGHT SAVING SYSTEM =====
    /**
     * Save the selected text as a highlight to Chrome storage
     * This is the core function that persists user highlights
     * 
     * @param {string} text - The text to save as highlight
     * @param {string} url - The URL of the page where text was selected
     * @param {string} domain - The domain of the page
     * 
     * SAVING PROCESS:
     * 1. Create highlight object with metadata (ID, text, URL, domain, timestamp, page title)
     * 2. Get existing highlights from Chrome storage
     * 3. Add new highlight to the array
     * 4. Save updated array back to storage
     * 5. Update local state and show success notification
     * 6. Clear the text selection
     */
    async function saveHighlight(text, url, domain) {
      const highlight = {
        id: Date.now().toString(),     // Unique identifier based on timestamp
        text: text.trim(),             // Cleaned text content (no extra whitespace)
        url: url,                      // Full page URL for future reference
        domain: domain,                // Website domain for easy identification
        timestamp: new Date().toISOString(),  // ISO timestamp for sorting
        pageTitle: document.title      // Page title for context
      };

      try {
        // Get existing highlights from Chrome storage
        const result = await chrome.storage.local.get(['highlights']);
        const existingHighlights = result.highlights || [];
        
        // Add new highlight to existing array
        existingHighlights.push(highlight);
        
        // Save updated array back to Chrome storage
        await chrome.storage.local.set({ highlights: existingHighlights });
        
        // Update local highlights array for consistency
        highlights = existingHighlights;
        
        // Hide popup and show success notification
        hideHighlightPopup();
        showSavedNotification();
        
        // Clear the text selection after saving (clean up the page)
        window.getSelection().removeAllRanges();
        
      } catch (error) {
        // Show error notification if saving fails
        showErrorNotification('Failed to save highlight: ' + error.message);
      }
    }

    // ===== STORAGE MANAGEMENT =====
    /**
     * Load existing highlights from Chrome storage
     * This function retrieves previously saved highlights when the page loads
     */
    async function loadHighlights() {
      try {
        const result = await chrome.storage.local.get(['highlights']);
        highlights = result.highlights || [];
      } catch (error) {
        highlights = [];
      }
    }

    // ===== NOTIFICATION SYSTEM =====
    /**
     * Show success notification when highlight is saved
     * Creates a green notification that slides in from the right
     * 
     * NOTIFICATION FEATURES:
     * - Fixed positioning (stays visible while scrolling)
     * - High z-index (appears above other content)
     * - Smooth animation (slides in from right)
     * - Auto-removal (disappears after 3 seconds)
     * - Professional styling (borders, shadows, colors)
     */
    function showSavedNotification() {
      const notification = document.createElement('div');
      notification.className = 'highlight-notification';
      notification.textContent = 'Highlight saved!';
      notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4CAF50;
        color: white;
        padding: 12px 20px;
        border-radius: 4px;
        z-index: 10001;
        font-family: Arial, sans-serif;
        font-size: 14px;
        font-weight: bold;
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        border: 2px solid #45a049;
        min-width: 200px;
        text-align: center;
        animation: slideInRight 0.3s ease-out;
      `;
      
      // Add CSS animation for smooth entry effect
      const style = document.createElement('style');
      style.textContent = `
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `;
      document.head.appendChild(style);
      
      // Add notification to page
      document.body.appendChild(notification);
      
      // Ensure notification is visible
      notification.style.display = 'block';
      notification.style.visibility = 'visible';
      
      // Auto-remove after 3 seconds
      setTimeout(() => {
        if (notification && notification.parentNode) {
          notification.remove();
        }
      }, 3000);
    }

    /**
     * Show error notification when highlight saving fails
     * Creates a red notification for error feedback
     * 
     * @param {string} message - Error message to display
     */
    function showErrorNotification(message) {
      const notification = document.createElement('div');
      notification.className = 'highlight-notification error';
      notification.textContent = message;
      notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #dc3545;
        color: white;
        padding: 12px 20px;
        border-radius: 4px;
        z-index: 10001;
        font-family: Arial, sans-serif;
        font-size: 14px;
        font-weight: bold;
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        border: 2px solid #c82333;
        min-width: 200px;
        text-align: center;
        animation: slideInRight 0.3s ease-out;
      `;
      
      // Add notification to page
      document.body.appendChild(notification);
      
      // Ensure notification is visible
      notification.style.display = 'block';
      notification.style.visibility = 'visible';
      
      // Auto-remove after 4 seconds (longer for errors)
      setTimeout(() => {
        if (notification && notification.parentNode) {
          notification.remove();
        }
      }, 4000);
    }

    // ===== UTILITY FUNCTIONS =====
    /**
     * Check if any text is currently selected on the page
     * Utility function used throughout the module
     * 
     * @returns {boolean} True if text is selected, false otherwise
     */
    function isTextSelected() {
      const selection = window.getSelection();
      return selection.toString().trim().length > 0;
    }

    // ===== PUBLIC API =====
    // Return only the functions that should be accessible from outside the module
    return {
      init: init  // Only expose the initialization function
    };
  })();

  // ===== MODULE INITIALIZATION =====
  // Initialize the highlighter when the page loads
  // This handles both cases: DOM still loading or already loaded
  
  if (document.readyState === 'loading') {
    // DOM is still loading, wait for it to complete
    document.addEventListener('DOMContentLoaded', () => {
      window.webHighlighter = WebHighlighter;
      WebHighlighter.init();
    });
  } else {
    // DOM is already loaded, initialize immediately
    window.webHighlighter = WebHighlighter;
    WebHighlighter.init();
  }
}
