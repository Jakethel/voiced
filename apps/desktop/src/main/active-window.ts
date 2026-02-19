// Active Window - Get information about the currently focused application

import * as child_process from 'child_process';

export interface ActiveWindowInfo {
  appName: string;
  windowTitle: string;
  processId?: number;
  bundleId?: string; // macOS
  executablePath?: string; // Windows
}

/**
 * Get information about the currently active/focused window
 */
export async function getActiveWindow(): Promise<ActiveWindowInfo | null> {
  const platform = process.platform;
  
  try {
    if (platform === 'darwin') {
      return await getActiveWindowMac();
    } else if (platform === 'win32') {
      return await getActiveWindowWindows();
    } else {
      return await getActiveWindowLinux();
    }
  } catch (error) {
    console.error('Failed to get active window:', error);
    return null;
  }
}

/**
 * Get active window on macOS using AppleScript
 */
async function getActiveWindowMac(): Promise<ActiveWindowInfo | null> {
  return new Promise((resolve, reject) => {
    const script = `
      tell application "System Events"
        set frontApp to first application process whose frontmost is true
        set appName to name of frontApp
        set bundleId to bundle identifier of frontApp
        
        try
          set windowTitle to name of front window of frontApp
        on error
          set windowTitle to ""
        end try
        
        return appName & "|" & bundleId & "|" & windowTitle
      end tell
    `;
    
    child_process.exec(`osascript -e '${script}'`, (error, stdout) => {
      if (error) {
        reject(error);
        return;
      }
      
      const [appName, bundleId, windowTitle] = stdout.trim().split('|');
      
      resolve({
        appName: appName || 'Unknown',
        windowTitle: windowTitle || '',
        bundleId
      });
    });
  });
}

/**
 * Get active window on Windows using PowerShell
 */
async function getActiveWindowWindows(): Promise<ActiveWindowInfo | null> {
  return new Promise((resolve, reject) => {
    const script = `
      Add-Type @"
        using System;
        using System.Runtime.InteropServices;
        using System.Text;
        public class Win32 {
          [DllImport("user32.dll")]
          public static extern IntPtr GetForegroundWindow();
          
          [DllImport("user32.dll")]
          public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
          
          [DllImport("user32.dll")]
          public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
        }
"@
      
      $hwnd = [Win32]::GetForegroundWindow()
      $title = New-Object System.Text.StringBuilder 256
      [void][Win32]::GetWindowText($hwnd, $title, 256)
      
      $processId = 0
      [void][Win32]::GetWindowThreadProcessId($hwnd, [ref]$processId)
      
      $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
      $appName = if ($process) { $process.ProcessName } else { "Unknown" }
      $exePath = if ($process) { $process.Path } else { "" }
      
      "$appName|$($title.ToString())|$processId|$exePath"
    `;
    
    child_process.exec(`powershell -Command "${script.replace(/"/g, '\\"').replace(/\n/g, ' ')}"`, (error, stdout) => {
      if (error) {
        reject(error);
        return;
      }
      
      const [appName, windowTitle, processId, executablePath] = stdout.trim().split('|');
      
      resolve({
        appName: appName || 'Unknown',
        windowTitle: windowTitle || '',
        processId: parseInt(processId, 10) || undefined,
        executablePath: executablePath || undefined
      });
    });
  });
}

/**
 * Get active window on Linux using xdotool
 */
async function getActiveWindowLinux(): Promise<ActiveWindowInfo | null> {
  return new Promise((resolve, reject) => {
    // Get active window ID
    child_process.exec('xdotool getactivewindow', (error, windowId) => {
      if (error) {
        reject(error);
        return;
      }
      
      const id = windowId.trim();
      
      // Get window name and class
      const commands = [
        `xdotool getwindowname ${id}`,
        `xprop -id ${id} WM_CLASS`
      ];
      
      Promise.all(commands.map(cmd => 
        new Promise<string>((res, rej) => {
          child_process.exec(cmd, (err, stdout) => {
            if (err) rej(err);
            else res(stdout.trim());
          });
        })
      )).then(([windowTitle, wmClass]) => {
        // Parse WM_CLASS to get app name
        const classMatch = wmClass.match(/WM_CLASS.*"(.+?)"/);
        const appName = classMatch ? classMatch[1] : 'Unknown';
        
        resolve({
          appName,
          windowTitle
        });
      }).catch(reject);
    });
  });
}

/**
 * Check if the active app is likely a coding app
 */
export function isCodingApp(appName: string): boolean {
  const codingApps = [
    'code',
    'visual studio code',
    'vs code',
    'vscode',
    'cursor',
    'sublime',
    'atom',
    'webstorm',
    'intellij',
    'pycharm',
    'phpstorm',
    'rubymine',
    'goland',
    'clion',
    'rider',
    'android studio',
    'xcode',
    'terminal',
    'iterm',
    'hyper',
    'alacritty',
    'warp',
    'powershell',
    'cmd',
    'windows terminal',
    'console',
    'vim',
    'nvim',
    'neovim',
    'emacs',
    'notepad++',
    'eclipse',
    'netbeans',
    'brackets'
  ];
  
  const lowerAppName = appName.toLowerCase();
  return codingApps.some(app => lowerAppName.includes(app));
}

/**
 * Get app category from name
 */
export function getAppCategory(appName: string): 'code' | 'email' | 'chat' | 'document' | 'browser' | 'other' {
  const lower = appName.toLowerCase();
  
  if (isCodingApp(appName)) {
    return 'code';
  }
  
  if (['mail', 'outlook', 'gmail', 'thunderbird', 'spark', 'airmail'].some(app => lower.includes(app))) {
    return 'email';
  }
  
  if (['slack', 'discord', 'teams', 'zoom', 'skype', 'telegram', 'whatsapp', 'messages', 'signal'].some(app => lower.includes(app))) {
    return 'chat';
  }
  
  if (['word', 'docs', 'pages', 'notion', 'obsidian', 'bear', 'notes', 'evernote', 'roam'].some(app => lower.includes(app))) {
    return 'document';
  }
  
  if (['chrome', 'firefox', 'safari', 'edge', 'brave', 'opera', 'arc'].some(app => lower.includes(app))) {
    return 'browser';
  }
  
  return 'other';
}
