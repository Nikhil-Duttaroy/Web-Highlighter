/**
 * PopupManager Module - Manages the extension popup interface
 * Uses module pattern for better encapsulation and performance
 * 
 * ARCHITECTURE EXPLANATION:
 * - Module Pattern: Uses IIFE (Immediately Invoked Function Expression) for encapsulation
 * - Private Variables: All state variables are private and can't be accessed from outside
 * - Public API: Only the 'init' function is exposed to start the popup manager
 * - Data Management: Handles loading, displaying, and managing saved highlights
 */
const PopupManager = (function() {
  // ===== PRIVATE STATE VARIABLES =====
  // These variables are encapsulated within the module and can't be accessed externally
  
  let highlights = [];    // Array to store highlights loaded from Chrome storage

  // ===== INITIALIZATION FUNCTION =====
  /**
   * Initialize the popup - load highlights and setup interface
   * This is the main entry point that gets the popup running
   * 
   * INITIALIZATION FLOW:
   * 1. Load existing highlights from Chrome storage
   * 2. Render the highlights list in the popup
   * 3. Setup event listeners for user interactions
   */
  async function init() {
    await loadHighlights();    // Load from Chrome storage
    renderHighlights();        // Display highlights
    setupEventListeners();     // Setup buttons and interactions
  }

  // ===== DATA LOADING FUNCTIONS =====
  /**
   * Load highlights from Chrome storage
   * This function retrieves all saved highlights when the popup opens
   * 
   * STORAGE EXPLANATION:
   * - Uses Chrome's storage.local API for persistent storage
   * - Data persists across browser sessions
   * - All highlights are stored locally (no server needed)
   * - Falls back to empty array if storage fails
   */
  async function loadHighlights() {
    try {
      const result = await chrome.storage.local.get(['highlights']);
      highlights = result.highlights || [];
    } catch (error) {
      highlights = [];
    }
  }

  // ===== UI RENDERING FUNCTIONS =====
  /**
   * Render the highlights list in the popup
   * This function creates the HTML for displaying all saved highlights
   * 
   * RENDERING PROCESS:
   * 1. Update the highlight count display
   * 2. Enable/disable the "Clear All" button based on count
   * 3. Show empty state if no highlights exist
   * 4. Sort highlights by timestamp (newest first)
   * 5. Generate HTML for each highlight with delete buttons
   * 
   * UI FEATURES:
   * - Responsive design that adapts to content
   * - Empty state with helpful instructions
   * - Sorted by recency for better user experience
   * - Individual delete buttons for each highlight
   */
  function renderHighlights() {
    const highlightsList = document.getElementById('highlights-list');
    const highlightCount = document.getElementById('highlight-count');
    const clearAllBtn = document.getElementById('clear-all-btn');

    // Update highlight count display
    highlightCount.textContent = highlights.length;
    clearAllBtn.disabled = highlights.length === 0;

    if (highlights.length === 0) {
      // Show empty state when no highlights exist
      // This provides a better user experience than an empty list
      highlightsList.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📝</div>
          <div>No highlights yet</div>
          <div style="font-size: 12px; margin-top: 8px;">
            Select text on any webpage to save highlights
          </div>
        </div>
      `;
      return;
    }
    
    // Sort highlights by timestamp (newest first) for better user experience
    // Users typically want to see their most recent highlights first
    const sortedHighlights = [...highlights].sort((a, b) => 
      new Date(b.timestamp) - new Date(a.timestamp)
    );

    // Generate HTML for each highlight
    // Each highlight shows: text content, domain, timestamp, and action buttons
    highlightsList.innerHTML = sortedHighlights.map(highlight => `
      <div class="highlight-item" data-id="${highlight.id}">
        <div class="highlight-text">${escapeHtml(highlight.text)}</div>
        <div class="highlight-meta">
          <div>
            <span class="highlight-domain">${escapeHtml(highlight.domain)}</span>
            <span class="highlight-date">${formatDate(highlight.timestamp)}</span>
          </div>
          <button class="delete-btn" data-id="${highlight.id}">Delete</button>
        </div>
      </div>
    `).join('');
  }

  // ===== EVENT HANDLING SYSTEM =====
  /**
   * Setup event listeners for popup interactions
   * This function connects all the buttons and interactive elements
   * 
   * EVENT EXPLANATION:
   * - Clear All Button: Removes all highlights after confirmation
   * - Refresh Button: Reloads highlights from storage
   * - Delete Buttons: Uses event delegation for dynamic elements
   * 
   * EVENT DELEGATION:
   * - Single event listener on the container
   * - Handles dynamically created delete buttons
   * - More efficient than individual listeners
   * - Automatically works with new highlights
   */
  function setupEventListeners() {
    const clearAllBtn = document.getElementById('clear-all-btn');
    const highlightsList = document.getElementById('highlights-list');
    const refreshBtn = document.getElementById('refresh-btn');

    // Clear all highlights button - requires user confirmation for safety
    clearAllBtn.addEventListener('click', () => {
      clearAllHighlights();
    });

    // Refresh highlights button - useful if highlights were added from another tab
    refreshBtn.addEventListener('click', () => {
      refreshHighlights();
    });

    // Handle delete button clicks using event delegation
    // This approach is more efficient than individual listeners for each button
    highlightsList.addEventListener('click', (event) => {
      if (event.target.classList.contains('delete-btn')) {
        const highlightId = event.target.dataset.id;
        deleteHighlight(highlightId);
      }
    });
  }

  // ===== DATA MANAGEMENT FUNCTIONS =====
  /**
   * Refresh highlights by reloading from storage
   * This is useful when highlights are added from other tabs or pages
   * 
   * REFRESH PROCESS:
   * 1. Reload highlights from Chrome storage
   * 2. Re-render the highlights list
   * 3. Update the UI to reflect current state
   */
  async function refreshHighlights() {
    await loadHighlights();
    renderHighlights();
  }

  /**
   * Delete a specific highlight by ID
   * This function removes individual highlights and updates the UI
   * 
   * @param {string} highlightId - The ID of the highlight to delete
   * 
   * DELETE PROCESS:
   * 1. Remove highlight from local array
   * 2. Save updated array to Chrome storage
   * 3. Re-render the highlights list
   * 4. Update count and button states automatically
   */
  async function deleteHighlight(highlightId) {
    // Remove from local array using filter (creates new array without the deleted item)
    highlights = highlights.filter(h => h.id !== highlightId);
    
    // Save to Chrome storage to persist the change
    await saveHighlights();
    
    // Re-render the list to show the updated state
    renderHighlights();
  }

  /**
   * Clear all highlights after user confirmation
   * This function provides a way to reset all highlights
   * 
   * SAFETY FEATURES:
   * - Requires user confirmation before proceeding
   * - Clear warning about the action being irreversible
   * - Updates both local state and storage
   */
  async function clearAllHighlights() {
    if (confirm('Are you sure you want to delete all highlights? This action cannot be undone.')) {
      highlights = [];
      await saveHighlights();
      renderHighlights();
    }
  }

  /**
   * Save highlights array to Chrome storage
   * This function persists the current highlights state
   * 
   * STORAGE DETAILS:
   * - Uses Chrome's storage.local API
   * - Data persists across browser sessions
   * - Silently fails if storage is unavailable
   * - Prevents extension crashes due to storage issues
   */
  async function saveHighlights() {
    try {
      await chrome.storage.local.set({ highlights: highlights });
    } catch (error) {
      // Silently fail - highlights will be lost but extension won't crash
      // In a production app, you might want to show an error notification
    }
  }

  // ===== UTILITY FUNCTIONS =====
  /**
   * Escape HTML to prevent XSS attacks
   * This function sanitizes user input before displaying it
   * 
   * @param {string} text - Text to escape
   * @returns {string} Escaped HTML text
   * 
   * SECURITY IMPORTANCE:
   * - Prevents malicious scripts from being executed
   * - Protects users from XSS attacks
   * - Essential for displaying user-generated content
   * - Uses DOM API for safe text conversion
   */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Format timestamp into human-readable relative time
   * This function converts ISO timestamps to user-friendly formats
   * 
   * @param {string} timestamp - ISO timestamp string
   * @returns {string} Formatted relative time (e.g., "2h ago", "3d ago")
   * 
   * TIME FORMATTING:
   * - "Just now" for selections under 1 hour
   * - "2h ago" for selections under 24 hours
   * - "3d ago" for selections under 7 days
   * - Full date for older selections
   * - Provides better user experience than raw timestamps
   */
  function formatDate(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      const hours = Math.floor(diffInHours);
      return `${hours}h ago`;
    } else if (diffInHours < 168) { // 7 days
      const days = Math.floor(diffInHours / 24);
      return `${days}d ago`;
    } else {
      return date.toLocaleDateString();
    }
  }

  // ===== PUBLIC API =====
  // Return only the functions that should be accessible from outside the module
  return {
    init: init  // Only expose the initialization function
  };
})();

// ===== MODULE INITIALIZATION =====
// Initialize popup when DOM is loaded
// This ensures all HTML elements are available before setting up the popup

document.addEventListener('DOMContentLoaded', () => {
  PopupManager.init();
});
