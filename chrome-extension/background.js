// Focus Lock — background service worker
// Handles: watching navigation, blocking matched domains while Focus Mode is
// on, redirecting to blocked.html, and (with a cooldown) asking the native
// helper app to open today's day-planner note in Notepad.

const NATIVE_HOST_NAME = "com.focusmode.host";
const NOTEPAD_COOLDOWN_MS = 5 * 60 * 1000; // don't re-trigger Notepad more than once per 5 min
const DEFAULT_BLOCKLIST = [
  "twitch.tv",
  "youtube.com",
  "reddit.com",
  "x.com",
  "twitter.com",
  "instagram.com",
  "tiktok.com",
  "facebook.com"
];

async function getState() {
  const data = await chrome.storage.local.get({
    focusMode: false,
    blocklist: DEFAULT_BLOCKLIST,
    lastNotepadOpenAt: 0,
    nativeHostWarned: false
  });
  return data;
}

chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.local.get(["blocklist"]);
  if (!data.blocklist) {
    await chrome.storage.local.set({ blocklist: DEFAULT_BLOCKLIST });
  }
  updateBadge();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.focusMode) {
    updateBadge();
  }
});

async function updateBadge() {
  const { focusMode } = await getState();
  chrome.action.setBadgeText({ text: focusMode ? "ON" : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#F5A623" });
}

function normalizeHost(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return u.hostname.replace(/^www\./, "").toLowerCase();
  } catch (e) {
    return null;
  }
}

function isHostBlocked(hostname, blocklist) {
  if (!hostname) return false;
  return blocklist.some((domain) => {
    const d = domain.trim().toLowerCase().replace(/^www\./, "");
    if (!d) return false;
    return hostname === d || hostname.endsWith("." + d);
  });
}

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return; // only top-level frame navigations

  const { focusMode, blocklist, lastNotepadOpenAt } = await getState();
  if (!focusMode) return;

  const hostname = normalizeHost(details.url);
  if (!isHostBlocked(hostname, blocklist)) return;

  // Store the original URL for restoration when focus mode is disabled
  await chrome.storage.local.set({ blockedOriginalUrl: details.url });

  // Redirect the tab to our blocked page.
  const blockedUrl = chrome.runtime.getURL(
    "blocked.html?site=" + encodeURIComponent(hostname) + "&url=" + encodeURIComponent(details.url)
  );
  chrome.tabs.update(details.tabId, { url: blockedUrl });

  // Open today's day planner in Notepad, but not more than once per cooldown
  // window so a burst of blocked requests doesn't spawn a pile of windows.
  const now = Date.now();
  if (now - lastNotepadOpenAt > NOTEPAD_COOLDOWN_MS) {
    await chrome.storage.local.set({ lastNotepadOpenAt: now });
    openDayPlannerInNotepad();
  }
});

function openDayPlannerInNotepad() {
  chrome.runtime.sendNativeMessage(
    NATIVE_HOST_NAME,
    { action: "openDayPlanner" },
    (response) => {
      if (chrome.runtime.lastError) {
        console.warn(
          "Focus Lock: could not reach native helper —",
          chrome.runtime.lastError.message
        );
        warnAboutMissingNativeHostOnce();
      }
    }
  );
}

async function warnAboutMissingNativeHostOnce() {
  const { nativeHostWarned } = await getState();
  if (nativeHostWarned) return;
  await chrome.storage.local.set({ nativeHostWarned: true });
  chrome.notifications.create({
    type: "basic",
    iconUrl: "icons/icon128.png",
    title: "Focus Lock",
    message:
      "Sites are being blocked, but the Notepad helper isn't installed yet. See the README for setup steps."
  });
}
