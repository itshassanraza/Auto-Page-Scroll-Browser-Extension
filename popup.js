document.addEventListener('DOMContentLoaded', () => {
  // DOM elements
  const startBtn = document.getElementById('start-btn');
  const stopBtn = document.getElementById('stop-btn');
  const speedSlider = document.getElementById('speed-slider');
  const speedValue = document.getElementById('speed-value');
  const statusText = document.getElementById('status-text');
  const indicatorDot = document.querySelector('.indicator-dot');
  const progressBar = document.getElementById('reading-progress');
  const progressPercentage = document.getElementById('progress-percentage');
  const smoothScrollToggle = document.getElementById('smooth-scroll');
  const autoPauseToggle = document.getElementById('auto-pause');
  const sitePreferencesToggle = document.getElementById('save-site-preferences');

  // State variables
  let isScrolling = false;
  let currentSpeed = 3;
  let currentTabId = null;
  let currentUrl = '';

  // Initialize UI based on stored preferences
  initializeUI();

  // Event listeners
  startBtn.addEventListener('click', startScrolling);
  stopBtn.addEventListener('click', stopScrolling);
  speedSlider.addEventListener('input', updateSpeedValue);
  speedSlider.addEventListener('change', savePreferences);
  smoothScrollToggle.addEventListener('change', savePreferences);
  autoPauseToggle.addEventListener('change', savePreferences);
  sitePreferencesToggle.addEventListener('change', savePreferences);

  // Initialize UI based on stored preferences
  async function initializeUI() {
    // Get current tab info
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs.length > 0) {
      currentTabId = tabs[0].id;
      currentUrl = new URL(tabs[0].url).hostname;
        // Get stored preferences      
      chrome.storage.local.get(['globalPrefs', 'sitePrefs', 'scrollStatus'], (result) => {
        const globalPrefs = result.globalPrefs || {
          speed: 3,
          smoothScroll: true,
          autoPause: false,
          sitePreferences: true
        };
        
        // Always ensure autoPause is false by default
        if (globalPrefs.autoPause === undefined) {
          globalPrefs.autoPause = false;
        }
        
        const sitePrefs = result.sitePrefs || {};
        const scrollStatus = result.scrollStatus || {};
        
        // Apply site-specific or global preferences
        if (globalPrefs.sitePreferences && sitePrefs[currentUrl]) {
          currentSpeed = sitePrefs[currentUrl].speed;
          smoothScrollToggle.checked = sitePrefs[currentUrl].smoothScroll;
          autoPauseToggle.checked = sitePrefs[currentUrl].autoPause;
        } else {
          currentSpeed = globalPrefs.speed;
          smoothScrollToggle.checked = globalPrefs.smoothScroll;
          autoPauseToggle.checked = globalPrefs.autoPause;
        }
        
        sitePreferencesToggle.checked = globalPrefs.sitePreferences;
        
        // Update UI elements
        speedSlider.value = currentSpeed;
        speedValue.textContent = currentSpeed;
        
        // Check if scrolling is active for the current tab
        if (scrollStatus[currentTabId]) {
          isScrolling = true;
          updateScrollStatus(true);
          
          // Get current progress for this tab
          chrome.tabs.sendMessage(currentTabId, { action: 'getProgress' }, (response) => {
            if (response && response.progress !== undefined) {
              updateProgressBar(response.progress);
            }
          });
        }
      });
    }
  }

  // Start scrolling
  function startScrolling() {
    if (currentTabId) {
      const scrollSettings = {
        speed: currentSpeed,
        smoothScroll: smoothScrollToggle.checked,
        autoPause: autoPauseToggle.checked
      };
      
      chrome.tabs.sendMessage(currentTabId, { 
        action: 'startScrolling',
        settings: scrollSettings
      });
      
      isScrolling = true;
      updateScrollStatus(true);
      saveScrollStatus(true);
      
      // Poll for progress updates
      startProgressPolling();
    }
  }

  // Stop scrolling
  function stopScrolling() {
    if (currentTabId) {
      chrome.tabs.sendMessage(currentTabId, { action: 'stopScrolling' });
      
      isScrolling = false;
      updateScrollStatus(false);
      saveScrollStatus(false);
      
      // Stop polling for progress
      stopProgressPolling();
    }
  }

  // Update speed value when slider changes
  function updateSpeedValue() {
    currentSpeed = parseInt(speedSlider.value);
    speedValue.textContent = currentSpeed;
    
    // Update speed if currently scrolling
    if (isScrolling && currentTabId) {
      chrome.tabs.sendMessage(currentTabId, { 
        action: 'updateSpeed',
        speed: currentSpeed
      });
    }
  }

  // Update scroll status UI
  function updateScrollStatus(active) {
    if (active) {
      startBtn.disabled = true;
      stopBtn.disabled = false;
      statusText.textContent = 'Active';
      indicatorDot.classList.add('active');
    } else {
      startBtn.disabled = false;
      stopBtn.disabled = true;
      statusText.textContent = 'Inactive';
      indicatorDot.classList.remove('active');
    }
  }

  // Toggle theme between light and dark mode
  function toggleTheme() {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('dark-mode', isDarkMode);
    themeIcon.textContent = isDarkMode ? 'light_mode' : 'dark_mode';
    
    // Save theme preference
    chrome.storage.local.get('globalPrefs', (result) => {
      const globalPrefs = result.globalPrefs || {};
      globalPrefs.darkMode = isDarkMode;
      chrome.storage.local.set({ globalPrefs });
    });
  }

  // Save user preferences
  function savePreferences() {
    chrome.storage.local.get(['globalPrefs', 'sitePrefs'], (result) => {
      const globalPrefs = result.globalPrefs || {};
      let sitePrefs = result.sitePrefs || {};
      
      // Update global preferences
      globalPrefs.speed = currentSpeed;
      globalPrefs.smoothScroll = smoothScrollToggle.checked;
      globalPrefs.autoPause = autoPauseToggle.checked;
      globalPrefs.sitePreferences = sitePreferencesToggle.checked;
      
      // Update site-specific preferences if enabled
      if (sitePreferencesToggle.checked && currentUrl) {
        sitePrefs[currentUrl] = {
          speed: currentSpeed,
          smoothScroll: smoothScrollToggle.checked,
          autoPause: autoPauseToggle.checked
        };
      }
      
      // Save preferences
      chrome.storage.local.set({ globalPrefs, sitePrefs });
      
      // Update settings for active scrolling
      if (isScrolling && currentTabId) {
        chrome.tabs.sendMessage(currentTabId, { 
          action: 'updateSettings',
          settings: {
            speed: currentSpeed,
            smoothScroll: smoothScrollToggle.checked,
            autoPause: autoPauseToggle.checked
          }
        });
      }
    });
  }

  // Save scrolling status for the current tab
  function saveScrollStatus(active) {
    chrome.storage.local.get('scrollStatus', (result) => {
      const scrollStatus = result.scrollStatus || {};
      
      if (active) {
        scrollStatus[currentTabId] = true;
      } else {
        delete scrollStatus[currentTabId];
      }
      
      chrome.storage.local.set({ scrollStatus });
    });
  }

  // Progress polling
  let progressInterval = null;

  function startProgressPolling() {
    // Clear any existing interval
    if (progressInterval) {
      clearInterval(progressInterval);
    }
    
    // Poll for progress every 500ms
    progressInterval = setInterval(() => {
      if (currentTabId) {
        chrome.tabs.sendMessage(currentTabId, { action: 'getProgress' }, (response) => {
          if (response && response.progress !== undefined) {
            updateProgressBar(response.progress);
          }
        });
      }
    }, 500);
  }

  function stopProgressPolling() {
    if (progressInterval) {
      clearInterval(progressInterval);
      progressInterval = null;
    }
  }

  // Update progress bar
  function updateProgressBar(progress) {
    const percentage = Math.min(Math.round(progress * 100), 100);
    progressBar.style.width = `${percentage}%`;
    progressPercentage.textContent = `${percentage}%`;
  }
});
