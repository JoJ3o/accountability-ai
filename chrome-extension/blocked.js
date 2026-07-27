const params = new URLSearchParams(location.search);
const site = params.get("site");
const originalUrl = params.get("url");

if (site) {
  document.getElementById("siteName").textContent = site;
}

// Check if focus mode is still active, if not, redirect to the original URL
async function checkFocusModeAndRedirect() {
  const data = await chrome.storage.local.get({ focusMode: false, blockedOriginalUrl: null });
  
  if (!data.focusMode && data.blockedOriginalUrl) {
    // Focus mode is disabled, redirect to the original URL and clear the stored URL
    await chrome.storage.local.remove('blockedOriginalUrl');
    window.location.href = data.blockedOriginalUrl;
  } else if (!data.focusMode && !data.blockedOriginalUrl) {
    // Focus mode is disabled but no original URL stored, go to home page or about:blank
    window.location.href = "about:blank";
  }
}

// Check focus mode status when the page loads
checkFocusModeAndRedirect();

// Also check periodically in case focus mode is disabled while on this page
setInterval(checkFocusModeAndRedirect, 1000);
