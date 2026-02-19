// Snippets Module - Voice shortcuts that expand into longer text

import { Snippet } from './types';
import { Storage } from './storage';

export class Snippets {
  private storage: Storage;
  private snippets: Map<string, Snippet> = new Map();

  constructor(storage: Storage) {
    this.storage = storage;
    this.loadSnippets();
  }

  /**
   * Load snippets from storage
   */
  private loadSnippets(): void {
    const snippets = this.storage.getSnippets();
    this.snippets.clear();
    for (const snippet of snippets) {
      this.snippets.set(snippet.id, snippet);
    }
  }

  /**
   * Get all snippets
   */
  getAll(): Snippet[] {
    return Array.from(this.snippets.values()).sort((a, b) =>
      a.cuePhrase.toLowerCase().localeCompare(b.cuePhrase.toLowerCase())
    );
  }

  /**
   * Get snippet by ID
   */
  getById(id: string): Snippet | undefined {
    return this.snippets.get(id);
  }

  /**
   * Find snippet by cue phrase
   */
  findByCuePhrase(cuePhrase: string): Snippet | undefined {
    const lowerCue = cuePhrase.toLowerCase();
    return Array.from(this.snippets.values()).find(
      s => s.cuePhrase.toLowerCase() === lowerCue
    );
  }

  /**
   * Search snippets
   */
  search(query: string): Snippet[] {
    const lowerQuery = query.toLowerCase();
    return this.getAll().filter(snippet =>
      snippet.cuePhrase.toLowerCase().includes(lowerQuery) ||
      snippet.expandedText.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Add a new snippet
   */
  add(cuePhrase: string, expandedText: string): Snippet {
    // Check for duplicate cue phrase
    const existing = this.findByCuePhrase(cuePhrase);
    if (existing) {
      throw new Error(`Snippet with cue phrase "${cuePhrase}" already exists`);
    }

    const id = this.generateId();
    const now = Date.now();

    const snippet: Snippet = {
      id,
      cuePhrase: cuePhrase.trim().toLowerCase(),
      expandedText: expandedText.trim(),
      createdAt: now,
      updatedAt: now
    };

    this.storage.addSnippet(snippet);
    this.snippets.set(id, snippet);

    return snippet;
  }

  /**
   * Update an existing snippet
   */
  update(id: string, updates: Partial<Pick<Snippet, 'cuePhrase' | 'expandedText'>>): Snippet | null {
    const existing = this.snippets.get(id);
    if (!existing) return null;

    // Check for duplicate cue phrase if updating
    if (updates.cuePhrase) {
      const duplicate = this.findByCuePhrase(updates.cuePhrase);
      if (duplicate && duplicate.id !== id) {
        throw new Error(`Snippet with cue phrase "${updates.cuePhrase}" already exists`);
      }
    }

    const updated: Snippet = {
      ...existing,
      ...updates,
      cuePhrase: (updates.cuePhrase ?? existing.cuePhrase).trim().toLowerCase(),
      expandedText: (updates.expandedText ?? existing.expandedText).trim(),
      updatedAt: Date.now()
    };

    this.storage.updateSnippet(updated);
    this.snippets.set(id, updated);

    return updated;
  }

  /**
   * Remove a snippet
   */
  remove(id: string): boolean {
    if (!this.snippets.has(id)) return false;

    this.storage.deleteSnippet(id);
    this.snippets.delete(id);

    return true;
  }

  /**
   * Import snippets from JSON
   */
  import(data: Array<{ cuePhrase: string; expandedText: string }>): { imported: number; skipped: number } {
    let imported = 0;
    let skipped = 0;

    for (const item of data) {
      if (item.cuePhrase && item.expandedText) {
        try {
          this.add(item.cuePhrase, item.expandedText);
          imported++;
        } catch {
          // Duplicate, skip
          skipped++;
        }
      }
    }

    return { imported, skipped };
  }

  /**
   * Export snippets to JSON
   */
  export(): Array<{ cuePhrase: string; expandedText: string }> {
    return this.getAll().map(snippet => ({
      cuePhrase: snippet.cuePhrase,
      expandedText: snippet.expandedText
    }));
  }

  /**
   * Clear all snippets
   */
  clear(): void {
    for (const id of this.snippets.keys()) {
      this.storage.deleteSnippet(id);
    }
    this.snippets.clear();
  }

  /**
   * Expand all snippets in text
   */
  expandInText(text: string): { text: string; expanded: string[] } {
    const expanded: string[] = [];
    let result = text;

    for (const snippet of this.snippets.values()) {
      const regex = new RegExp(`\\b${this.escapeRegex(snippet.cuePhrase)}\\b`, 'gi');
      if (regex.test(result)) {
        result = result.replace(regex, snippet.expandedText);
        expanded.push(snippet.cuePhrase);
      }
    }

    return { text: result, expanded };
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `snip_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Escape special regex characters
   */
  private escapeRegex(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

// Example snippets for demonstration
export const EXAMPLE_SNIPPETS: Array<{ cuePhrase: string; expandedText: string }> = [
  {
    cuePhrase: 'my email',
    expandedText: 'your-email@example.com'
  },
  {
    cuePhrase: 'my phone',
    expandedText: '+1 (555) 123-4567'
  },
  {
    cuePhrase: 'my address',
    expandedText: '123 Main Street, Anytown, ST 12345'
  },
  {
    cuePhrase: 'meeting link',
    expandedText: 'https://meet.example.com/my-meeting-room'
  },
  {
    cuePhrase: 'calendar link',
    expandedText: 'https://calendly.com/your-username'
  },
  {
    cuePhrase: 'kind regards',
    expandedText: 'Kind regards,\n\n[Your Name]'
  },
  {
    cuePhrase: 'best regards',
    expandedText: 'Best regards,\n\n[Your Name]'
  },
  {
    cuePhrase: 'thank you email',
    expandedText: 'Thank you for your time today. I appreciate your help with this matter. Please let me know if you have any questions.'
  },
  {
    cuePhrase: 'follow up',
    expandedText: "I wanted to follow up on our previous conversation. Please let me know if there's anything else you need from me."
  },
  {
    cuePhrase: 'out of office',
    expandedText: "Thank you for your email. I am currently out of the office and will respond to your message when I return. For urgent matters, please contact [backup contact]."
  }
];
