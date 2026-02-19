// Dictionary Module - Personal dictionary management

import { DictionaryEntry } from './types';
import { Storage } from './storage';

export class Dictionary {
  private storage: Storage;
  private entries: Map<string, DictionaryEntry> = new Map();

  constructor(storage: Storage) {
    this.storage = storage;
    this.loadEntries();
  }

  /**
   * Load entries from storage
   */
  private loadEntries(): void {
    const entries = this.storage.getDictionaryEntries();
    this.entries.clear();
    for (const entry of entries) {
      this.entries.set(entry.id, entry);
    }
  }

  /**
   * Get all dictionary entries
   */
  getAll(): DictionaryEntry[] {
    return Array.from(this.entries.values()).sort((a, b) => 
      a.term.toLowerCase().localeCompare(b.term.toLowerCase())
    );
  }

  /**
   * Get entry by ID
   */
  getById(id: string): DictionaryEntry | undefined {
    return this.entries.get(id);
  }

  /**
   * Search entries by term
   */
  search(query: string): DictionaryEntry[] {
    const lowerQuery = query.toLowerCase();
    return this.getAll().filter(entry =>
      entry.term.toLowerCase().includes(lowerQuery) ||
      entry.correction.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Add a new dictionary entry
   */
  add(term: string, correction: string, caseSensitive: boolean = false): DictionaryEntry {
    const id = this.generateId();
    const now = Date.now();
    
    const entry: DictionaryEntry = {
      id,
      term: term.trim(),
      correction: correction.trim(),
      caseSensitive,
      createdAt: now,
      updatedAt: now
    };

    this.storage.addDictionaryEntry(entry);
    this.entries.set(id, entry);
    
    return entry;
  }

  /**
   * Update an existing entry
   */
  update(id: string, updates: Partial<Pick<DictionaryEntry, 'term' | 'correction' | 'caseSensitive'>>): DictionaryEntry | null {
    const existing = this.entries.get(id);
    if (!existing) return null;

    const updated: DictionaryEntry = {
      ...existing,
      ...updates,
      updatedAt: Date.now()
    };

    this.storage.updateDictionaryEntry(updated);
    this.entries.set(id, updated);
    
    return updated;
  }

  /**
   * Remove an entry
   */
  remove(id: string): boolean {
    if (!this.entries.has(id)) return false;
    
    this.storage.deleteDictionaryEntry(id);
    this.entries.delete(id);
    
    return true;
  }

  /**
   * Import entries from JSON
   */
  import(data: Array<{ term: string; correction: string; caseSensitive?: boolean }>): number {
    let imported = 0;
    
    for (const item of data) {
      if (item.term && item.correction) {
        this.add(item.term, item.correction, item.caseSensitive ?? false);
        imported++;
      }
    }
    
    return imported;
  }

  /**
   * Export entries to JSON
   */
  export(): Array<{ term: string; correction: string; caseSensitive: boolean }> {
    return this.getAll().map(entry => ({
      term: entry.term,
      correction: entry.correction,
      caseSensitive: entry.caseSensitive
    }));
  }

  /**
   * Clear all entries
   */
  clear(): void {
    for (const id of this.entries.keys()) {
      this.storage.deleteDictionaryEntry(id);
    }
    this.entries.clear();
  }

  /**
   * Learn from correction (auto-add commonly corrected terms)
   */
  learnFromCorrection(original: string, corrected: string): void {
    // Extract individual word corrections
    const originalWords = original.toLowerCase().split(/\s+/);
    const correctedWords = corrected.toLowerCase().split(/\s+/);

    // Simple heuristic: if a word appears different in the same position
    if (originalWords.length === correctedWords.length) {
      for (let i = 0; i < originalWords.length; i++) {
        if (originalWords[i] !== correctedWords[i]) {
          // Check if this correction already exists
          const existing = this.search(originalWords[i]);
          if (!existing.some(e => e.term.toLowerCase() === originalWords[i])) {
            this.add(originalWords[i], correctedWords[i], false);
          }
        }
      }
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `dict_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Default dictionary entries for common speech-to-text errors
export const DEFAULT_DICTIONARY_ENTRIES: Array<{ term: string; correction: string; caseSensitive: boolean }> = [
  // Tech terms often misheard
  { term: 'github', correction: 'GitHub', caseSensitive: false },
  { term: 'gitlab', correction: 'GitLab', caseSensitive: false },
  { term: 'javascript', correction: 'JavaScript', caseSensitive: false },
  { term: 'typescript', correction: 'TypeScript', caseSensitive: false },
  { term: 'nodejs', correction: 'Node.js', caseSensitive: false },
  { term: 'node js', correction: 'Node.js', caseSensitive: false },
  { term: 'nextjs', correction: 'Next.js', caseSensitive: false },
  { term: 'next js', correction: 'Next.js', caseSensitive: false },
  { term: 'reactjs', correction: 'React', caseSensitive: false },
  { term: 'react js', correction: 'React', caseSensitive: false },
  { term: 'vuejs', correction: 'Vue.js', caseSensitive: false },
  { term: 'vue js', correction: 'Vue.js', caseSensitive: false },
  { term: 'api', correction: 'API', caseSensitive: false },
  { term: 'apis', correction: 'APIs', caseSensitive: false },
  { term: 'url', correction: 'URL', caseSensitive: false },
  { term: 'urls', correction: 'URLs', caseSensitive: false },
  { term: 'html', correction: 'HTML', caseSensitive: false },
  { term: 'css', correction: 'CSS', caseSensitive: false },
  { term: 'sql', correction: 'SQL', caseSensitive: false },
  { term: 'json', correction: 'JSON', caseSensitive: false },
  { term: 'xml', correction: 'XML', caseSensitive: false },
  { term: 'http', correction: 'HTTP', caseSensitive: false },
  { term: 'https', correction: 'HTTPS', caseSensitive: false },
  { term: 'aws', correction: 'AWS', caseSensitive: false },
  { term: 'gcp', correction: 'GCP', caseSensitive: false },
  
  // Common misheard words
  { term: 'gonna', correction: 'going to', caseSensitive: false },
  { term: 'wanna', correction: 'want to', caseSensitive: false },
  { term: 'gotta', correction: 'got to', caseSensitive: false },
  { term: 'kinda', correction: 'kind of', caseSensitive: false },
  { term: 'sorta', correction: 'sort of', caseSensitive: false },
  { term: 'dunno', correction: "don't know", caseSensitive: false },
  { term: 'lemme', correction: 'let me', caseSensitive: false },
  { term: 'gimme', correction: 'give me', caseSensitive: false }
];
