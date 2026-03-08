// Smart Auto Scroll - Background Script

// Handle keyboard shortcuts and tab management
chrome.commands.onCommand.addListener((command) => {
  // Get active tab
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || tabs.length === 0) return;
    const currentTab = tabs[0];
    
    switch (command) {
      case 'toggle-scroll':
        // Toggle scrolling state
        chrome.tabs.sendMessage(currentTab.id, { action: 'getStatus' }, (response) => {
          if (response && response.isScrolling !== undefined) {
            // If scrolling, stop it; if not scrolling, start it
            const action = response.isScrolling ? 'stopScrolling' : 'startScrolling';
            
            // If starting scrolling, we need to get the saved settings
            if (action === 'startScrolling') {
              chrome.storage.local.get(['globalPrefs', 'sitePrefs'], (result) => {
                const globalPrefs = result.globalPrefs || {
                  speed: 3,
                  smoothScroll: true,
                  autoPause: false,
                  sitePreferences: true
                };
                
                let settings = {
                  speed: globalPrefs.speed,
                  smoothScroll: globalPrefs.smoothScroll,
                  autoPause: globalPrefs.autoPause
                };
                
                // Apply site-specific settings if enabled
                if (globalPrefs.sitePreferences && result.sitePrefs) {
                  const hostname = new URL(currentTab.url).hostname;
                  if (result.sitePrefs[hostname]) {
                    settings = {...settings, ...result.sitePrefs[hostname]};
                  }
                }
                
                chrome.tabs.sendMessage(currentTab.id, { 
                  action: 'startScrolling',
                  settings: settings
                });
                
                // Update scrolling status
                updateScrollStatus(currentTab.id, true);
              });
            } else {
              chrome.tabs.sendMessage(currentTab.id, { action: 'stopScrolling' });
              
              // Update scrolling status
              updateScrollStatus(currentTab.id, false);
            }
          }
        });
        break;
        
      case 'increase-speed':
        // Increase scrolling speed
        chrome.tabs.sendMessage(currentTab.id, { action: 'getStatus' }, (response) => {
          if (response) {
            const newSpeed = Math.min((response.speed || 3) + 1, 10);
            chrome.tabs.sendMessage(currentTab.id, { 
              action: 'updateSpeed',
              speed: newSpeed
            });
            
            // Update saved preferences
            updateSpeedPreference(currentTab, newSpeed);
          }
        });
        break;
        
      case 'decrease-speed':
        // Decrease scrolling speed
        chrome.tabs.sendMessage(currentTab.id, { action: 'getStatus' }, (response) => {
          if (response) {
            const newSpeed = Math.max((response.speed || 3) - 1, 1);
            chrome.tabs.sendMessage(currentTab.id, { 
              action: 'updateSpeed',
              speed: newSpeed
            });
            
            // Update saved preferences
            updateSpeedPreference(currentTab, newSpeed);
          }
        });
        break;
    }
  });
});

// Update speed preference
function updateSpeedPreference(tab, speed) {
  chrome.storage.local.get(['globalPrefs', 'sitePrefs'], (result) => {
    const globalPrefs = result.globalPrefs || {};
    let sitePrefs = result.sitePrefs || {};
    const hostname = new URL(tab.url).hostname;
    
    // Update site-specific preference if enabled
    if (globalPrefs.sitePreferences && sitePrefs[hostname]) {
      sitePrefs[hostname].speed = speed;
      chrome.storage.local.set({ sitePrefs });
    } else {
      // Otherwise update global preference
      globalPrefs.speed = speed;
      chrome.storage.local.set({ globalPrefs });
    }
  });
}

// Update scrolling status for a tab
function updateScrollStatus(tabId, isScrolling) {
  chrome.storage.local.get('scrollStatus', (result) => {
    const scrollStatus = result.scrollStatus || {};
    
    if (isScrolling) {
      scrollStatus[tabId] = true;
    } else {
      delete scrollStatus[tabId];
    }
    
    chrome.storage.local.set({ scrollStatus });
  });
}

// Handle tab removal to clean up scrolling status
chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.local.get('scrollStatus', (result) => {
    const scrollStatus = result.scrollStatus || {};
    
    if (scrollStatus[tabId]) {
      delete scrollStatus[tabId];
      chrome.storage.local.set({ scrollStatus });
    }
  });
});

// Install event handler - set default preferences
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get('globalPrefs', (result) => {
    if (!result.globalPrefs) {
      const defaultPrefs = {
        speed: 3,
        smoothScroll: true,
        autoPause: false,
        sitePreferences: true,
        darkMode: false
      };
      
      chrome.storage.local.set({ globalPrefs: defaultPrefs });
    }
  });
});
