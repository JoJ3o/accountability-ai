# Focus Lock

A Chrome extension that blocks a list of distracting domains while "Focus
Mode" is on, and opens today's day planner note in Notepad the first time
it blocks something.

## Why there's a second folder

Chrome extensions run in a sandbox and **cannot launch a program on your
computer** (like Notepad) directly — that's a security boundary, not a
missing setting. The only way around it is Chrome's official escape hatch,
**Native Messaging**: you install one small local helper app one time, the
extension talks to it, and the helper is the thing allowed to run
`notepad.exe`. That helper lives in `native-host/`.

So there are two installs:
1. The extension itself (`Load unpacked` in Chrome)
2. The native helper (one-time registry registration on Windows)

Focus Mode blocking works immediately after step 1. The Notepad part needs
step 2 as well.

## 1. Install the extension

1. Open `chrome://extensions`
2. Turn on **Developer mode** (top right)
3. Click **Load unpacked** and select the `focus-mode-extension` folder
   (the one this README is in)
4. Click the puzzle-piece icon in Chrome's toolbar and pin **Focus Lock**
5. Copy the extension's ID shown on the `chrome://extensions` card
   (looks like `abcdefghijklmnopabcdefghijklmnop`) — you'll need it next

At this point, toggling Focus Mode on in the popup and adding domains
already blocks sites and redirects you to a "blocked" page. Notepad won't
open yet.

## 2. Install the Notepad helper (Windows only)

1. Open `native-host/com.focusmode.host.json` in a text editor and fill in
   the two placeholders:
   - `"path"` → the full path to `host.bat` in this folder, e.g.
     `C:\\Users\\Exaforte\\focus-mode-extension\\native-host\\host.bat`
     (use double backslashes, as in the example)
   - `"allowed_origins"` → `chrome-extension://YOUR_EXTENSION_ID/`
     using the ID you copied in step 1
2. Double-click `native-host/install.bat`. It registers the helper for your
   Windows user account (no admin rights needed) by writing one key under
   `HKCU\Software\Google\Chrome\NativeMessagingHosts`.
3. Restart Chrome completely.

To remove the helper later, run `native-host/uninstall.bat`.

### What the helper does

`host.bat` runs `host.ps1` in PowerShell. When the extension blocks a site,
it sends the helper a message; the helper:
- Builds today's date as `MMddyyyy`
- Opens (creating it first if needed)
  `C:\Users\Exaforte\OneDrive\Obsidian\Vaults\Personal\Day Planners\<MMddyyyy>.md`
  in Notepad

If you want a different vault path or a different date format, edit the
`$plannerDir` and `Get-Date -Format` lines near the top of `host.ps1`.

### If Notepad doesn't open

- Confirm you restarted Chrome after running `install.bat`
- Double-check the `path` and `allowed_origins` values in
  `com.focusmode.host.json` — a wrong extension ID is the most common cause
- Check the extension's service worker console
  (`chrome://extensions` → Focus Lock → **service worker** → Inspect) for a
  warning starting with "Focus Lock: could not reach native helper"
- You'll also get a one-time Chrome notification the first time this
  happens, so you're not left guessing

## Using it

- Open the Focus Lock popup and flip the switch to turn Focus Mode on/off
- Add or remove domains from the block list (e.g. `twitch.tv`,
  `youtube.com`) — subdomains are blocked automatically, so blocking
  `youtube.com` also blocks `m.youtube.com`
- While Focus Mode is on, visiting a blocked domain redirects the tab to a
  "blocked" page instead of loading the site
- Notepad opens at most once every 5 minutes (even if you hit several
  blocked sites in a row), so it doesn't spam new windows
