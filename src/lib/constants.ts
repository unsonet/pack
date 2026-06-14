export const ALLOWED_EXTENSIONS = ['zip', 'tar.gz', 'crx'] as const;

export const BROWSER_EXECUTABLES = {
  chrome: {
    env: ['CHROME_PATH', 'CHROME', 'CHROME_BIN'],
    commands: ['google-chrome', 'google-chrome-stable', 'chrome'],
    windows: [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    ],
    mac: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
    linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chrome'],
  },
  chromium: {
    env: ['CHROMIUM_PATH', 'CHROMIUM', 'CHROMIUM_BIN'],
    commands: ['chromium', 'chromium-browser'],
    windows: [
      'C:\\Program Files\\Chromium\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Chromium\\Application\\chrome.exe',
    ],
    mac: ['/Applications/Chromium.app/Contents/MacOS/Chromium'],
    linux: ['/usr/bin/chromium', '/usr/bin/chromium-browser'],
  },
  edge: {
    env: ['EDGE_PATH', 'MSEDGE_PATH', 'EDGE', 'EDGE_BIN'],
    commands: ['microsoft-edge', 'microsoft-edge-stable', 'msedge'],
    windows: [
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    ],
    mac: ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'],
    linux: ['/usr/bin/microsoft-edge', '/usr/bin/microsoft-edge-stable', '/usr/bin/msedge'],
  },
  brave: {
    env: ['BRAVE_PATH', 'BRAVE_BIN'],
    commands: ['brave-browser', 'brave'],
    windows: [
      'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
      'C:\\Program Files (x86)\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
    ],
    mac: ['/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'],
    linux: ['/usr/bin/brave-browser', '/usr/bin/brave'],
  },
  opera: {
    env: ['OPERA_PATH', 'OPERA_BIN'],
    commands: ['opera'],
    windows: [
      'C:\\Program Files\\Opera\\opera.exe',
      'C:\\Program Files (x86)\\Opera\\opera.exe',
    ],
    mac: ['/Applications/Opera.app/Contents/MacOS/Opera'],
    linux: ['/usr/bin/opera'],
  },
} as const;