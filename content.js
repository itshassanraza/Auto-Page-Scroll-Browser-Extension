// Smart Auto Scroll - Content Script
(() => {
  // Scrolling state
  let scrollState = {
    isScrolling: false,
    speed: 3,
    smoothScroll: true,
    autoPause: false,
    scrollInterval: null,
    scrollPosition: 0,
    totalHeight: 0,
    paragraphPositions: [],
    lastPausePosition: 0
  };

  // Initialize and scan the page for content
  function initPage() {
    // Calculate document height for progress tracking
    scrollState.totalHeight = Math.max(
      document.body.scrollHeight,
      document.body.offsetHeight,
      document.documentElement.clientHeight,
      document.documentElement.scrollHeight,
      document.documentElement.offsetHeight
    ) - window.innerHeight;

    // If auto-pause at paragraphs is enabled, find all paragraph endpoints
    if (scrollState.autoPause) {
      scanForParagraphs();
    }
  }

  // Scan the page for paragraphs to support auto-pause feature
  function scanForParagraphs() {
    scrollState.paragraphPositions = [];
    
    // Get all paragraphs, headings, and other content blocks
    const contentElements = document.querySelectorAll('p, h1, h2, h3, h4, h5, h6, article > div, .article-content > div');
    
    contentElements.forEach(element => {
      const rect = element.getBoundingClientRect();
      const scrollPos = window.scrollY + rect.bottom - 100; // Pause slightly before the end
      
      if (scrollPos > 0 && scrollPos < scrollState.totalHeight) {
        scrollState.paragraphPositions.push(scrollPos);
      }
    });
    
    // Sort positions in ascending order
    scrollState.paragraphPositions.sort((a, b) => a - b);
  }

  // Convert speed setting (1-10) to actual scroll increment in pixels
  function getScrollIncrement() {
    // Exponential scale: speed 1 = ~0.5px, speed 10 = ~10px
    return Math.pow(1.3, scrollState.speed - 1);
  }

  // Start the scrolling process
  function startScrolling() {
    if (scrollState.isScrolling) return;
    
    initPage();
    scrollState.isScrolling = true;
    
    // Clear any existing interval
    if (scrollState.scrollInterval) {
      clearInterval(scrollState.scrollInterval);
    }
    
    // Set up interval for scrolling
    const scrollDelay = scrollState.smoothScroll ? 16 : 32; // ~60fps for smooth, ~30fps for normal
    scrollState.scrollInterval = setInterval(performScroll, scrollDelay);
  }

  // Stop the scrolling process
  function stopScrolling() {
    scrollState.isScrolling = false;
    
    if (scrollState.scrollInterval) {
      clearInterval(scrollState.scrollInterval);
      scrollState.scrollInterval = null;
    }
  }

  // Update scrolling settings
  function updateSettings(settings) {
    if (settings.speed !== undefined) {
      scrollState.speed = settings.speed;
    }
    
    if (settings.smoothScroll !== undefined) {
      scrollState.smoothScroll = settings.smoothScroll;
    }
    
    if (settings.autoPause !== undefined) {
      const autoPauseChanged = scrollState.autoPause !== settings.autoPause;
      scrollState.autoPause = settings.autoPause;
      
      // If auto-pause was enabled, scan for paragraphs
      if (autoPauseChanged && settings.autoPause && scrollState.isScrolling) {
        scanForParagraphs();
      }
    }
    
    // If currently scrolling, restart with new settings
    if (scrollState.isScrolling) {
      stopScrolling();
      startScrolling();
    }
  }
  // Perform a single scroll step
  function performScroll() {
    if (!scrollState.isScrolling) return;
    
    const scrollIncrement = getScrollIncrement();
    
    // Get current scroll position
    const currentScrollY = window.scrollY;
    scrollState.scrollPosition = currentScrollY;
    
    // Check if we're at the end of the document
    if (currentScrollY >= scrollState.totalHeight) {
      stopScrolling();
      return;
    }
    
    // Check for auto-pause at paragraphs (only if explicitly enabled)
    if (scrollState.autoPause === true && scrollState.paragraphPositions.length > 0) {
      const nextPausePoint = scrollState.paragraphPositions.find(pos => pos > currentScrollY);
      
      if (nextPausePoint && Math.abs(currentScrollY - nextPausePoint) < scrollIncrement) {
        // We've reached a pause point
        window.scrollTo({
          top: nextPausePoint,
          behavior: scrollState.smoothScroll ? 'smooth' : 'auto'
        });
        
        // Pause scrolling for 1 second
        stopScrolling();
        scrollState.lastPausePosition = nextPausePoint;
        
        setTimeout(() => {
          // Only restart if we weren't manually stopped during the pause
          if (scrollState.lastPausePosition === nextPausePoint) {
            startScrolling();
          }
        }, 1000);
        
        return;
      }
    }
    
    // Perform the scroll
    if (scrollState.smoothScroll) {
      window.scrollTo({
        top: currentScrollY + scrollIncrement,
        behavior: 'smooth'
      });
    } else {
      window.scrollTo(0, currentScrollY + scrollIncrement);
    }
  }

  // Calculate reading progress (0 to 1)
  function getReadingProgress() {
    return Math.min(window.scrollY / Math.max(scrollState.totalHeight, 1), 1);
  }

  // Set up message listener for communication with popup
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.action) {
      case 'startScrolling':
        if (message.settings) {
          updateSettings(message.settings);
        }
        startScrolling();
        sendResponse({ success: true });
        break;
        
      case 'stopScrolling':
        stopScrolling();
        sendResponse({ success: true });
        break;
        
      case 'updateSpeed':
        scrollState.speed = message.speed;
        sendResponse({ success: true });
        break;
        
      case 'updateSettings':
        updateSettings(message.settings);
        sendResponse({ success: true });
        break;
        
      case 'getProgress':
        sendResponse({ progress: getReadingProgress() });
        break;
        
      case 'getStatus':
        sendResponse({ 
          isScrolling: scrollState.isScrolling,
          speed: scrollState.speed,
          progress: getReadingProgress()
        });
        break;
    }
    
    // Return true to indicate that sendResponse will be called asynchronously
    return true;
  });
  // Listen for keyboard shortcuts from background script
  document.addEventListener('keydown', (event) => {
    // Space key to stop scrolling
    if (event.code === 'Space' && scrollState.isScrolling) {
      stopScrolling();
      // Prevent space from causing page to scroll down
      event.preventDefault();
    }
  });
})();
