// Text Injector - Cross-platform text insertion into focused apps

import { clipboard, nativeImage } from 'electron';
import * as child_process from 'child_process';
import * as os from 'os';

export class TextInjector {
  private platform: NodeJS.Platform;

  constructor() {
    this.platform = process.platform;
  }

  /**
   * Insert text into the currently focused application
   * Uses clipboard + simulated paste as the most reliable cross-platform approach
   */
  async insertText(text: string): Promise<boolean> {
    try {
      // Copy text to clipboard
      clipboard.writeText(text);
      
      // Small delay to ensure clipboard is updated
      await this.delay(50);
      
      // Simulate paste command
      await this.simulatePaste();
      
      return true;
    } catch (error) {
      console.error('Failed to insert text:', error);
      return false;
    }
  }

  /**
   * Simulate paste keyboard shortcut
   */
  private async simulatePaste(): Promise<void> {
    if (this.platform === 'darwin') {
      await this.simulatePasteMac();
    } else if (this.platform === 'win32') {
      await this.simulatePasteWindows();
    } else {
      await this.simulatePasteLinux();
    }
  }

  /**
   * Simulate paste on macOS using AppleScript
   */
  private async simulatePasteMac(): Promise<void> {
    return new Promise((resolve, reject) => {
      const script = `
        tell application "System Events"
          keystroke "v" using command down
        end tell
      `;
      
      child_process.exec(`osascript -e '${script}'`, (error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Simulate paste on Windows using PowerShell
   */
  private async simulatePasteWindows(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Using PowerShell to send Ctrl+V
      const script = `
        Add-Type -AssemblyName System.Windows.Forms
        [System.Windows.Forms.SendKeys]::SendWait("^v")
      `;
      
      child_process.exec(`powershell -Command "${script.replace(/\n/g, ' ')}"`, (error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Simulate paste on Linux using xdotool
   */
  private async simulatePasteLinux(): Promise<void> {
    return new Promise((resolve, reject) => {
      child_process.exec('xdotool key ctrl+v', (error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Alternative: Type text character by character (slower but more reliable for some apps)
   */
  async typeText(text: string): Promise<boolean> {
    try {
      if (this.platform === 'darwin') {
        await this.typeTextMac(text);
      } else if (this.platform === 'win32') {
        await this.typeTextWindows(text);
      } else {
        await this.typeTextLinux(text);
      }
      return true;
    } catch (error) {
      console.error('Failed to type text:', error);
      return false;
    }
  }

  /**
   * Type text on macOS
   */
  private async typeTextMac(text: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // Escape special characters for AppleScript
      const escaped = text
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')
        .replace(/\n/g, '\\n');
      
      const script = `
        tell application "System Events"
          keystroke "${escaped}"
        end tell
      `;
      
      child_process.exec(`osascript -e '${script}'`, (error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Type text on Windows
   */
  private async typeTextWindows(text: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // Using PowerShell to send keystrokes
      // Note: Special characters need escaping
      const escaped = text
        .replace(/[+^%~(){}[\]]/g, '{$&}')
        .replace(/\n/g, '{ENTER}');
      
      const script = `
        Add-Type -AssemblyName System.Windows.Forms
        [System.Windows.Forms.SendKeys]::SendWait("${escaped.replace(/"/g, '`"')}")
      `;
      
      child_process.exec(`powershell -Command "${script.replace(/\n/g, ' ')}"`, (error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Type text on Linux
   */
  private async typeTextLinux(text: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // Using xdotool to type
      const escaped = text.replace(/'/g, "'\"'\"'");
      
      child_process.exec(`xdotool type '${escaped}'`, (error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Save and restore clipboard contents
   */
  saveClipboard(): { text?: string; image?: Buffer } {
    const text = clipboard.readText();
    const image = clipboard.readImage();
    
    return {
      text: text || undefined,
      image: image.isEmpty() ? undefined : image.toPNG()
    };
  }

  restoreClipboard(saved: { text?: string; image?: Buffer }): void {
    if (saved.text) {
      clipboard.writeText(saved.text);
    } else if (saved.image) {
      clipboard.writeImage(nativeImage.createFromBuffer(saved.image));
    } else {
      clipboard.clear();
    }
  }

  /**
   * Helper delay function
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
