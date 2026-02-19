// Storage Module - SQLite-based persistence with encryption support

import Database from 'better-sqlite3';
import { DictionaryEntry, Snippet, StyleRule, UsageMetric, Settings, DEFAULT_SETTINGS } from './types';
import * as crypto from 'crypto';
import * as path from 'path';
import * as fs from 'fs';

export interface StorageOptions {
  dbPath: string;
  encryptionKey?: string; // If provided, encrypt data at rest
}

export class Storage {
  private db: Database.Database;
  private encryptionKey?: Buffer;

  constructor(options: StorageOptions) {
    // Ensure directory exists
    const dir = path.dirname(options.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(options.dbPath);
    
    if (options.encryptionKey) {
      // Derive a 32-byte key from the provided key
      this.encryptionKey = crypto.scryptSync(options.encryptionKey, 'voiced_salt', 32);
    }

    this.initializeTables();
  }

  /**
   * Initialize database tables
   */
  private initializeTables(): void {
    this.db.exec(`
      -- Dictionary entries
      CREATE TABLE IF NOT EXISTS dictionary (
        id TEXT PRIMARY KEY,
        term TEXT NOT NULL,
        correction TEXT NOT NULL,
        case_sensitive INTEGER DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      -- Snippets
      CREATE TABLE IF NOT EXISTS snippets (
        id TEXT PRIMARY KEY,
        cue_phrase TEXT NOT NULL UNIQUE,
        expanded_text TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      -- Style rules
      CREATE TABLE IF NOT EXISTS styles (
        id TEXT PRIMARY KEY,
        app_name TEXT NOT NULL UNIQUE,
        style TEXT NOT NULL,
        custom_prompt TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      -- Usage metrics
      CREATE TABLE IF NOT EXISTS metrics (
        id TEXT PRIMARY KEY,
        timestamp INTEGER NOT NULL,
        app_name TEXT NOT NULL,
        window_title TEXT,
        word_count INTEGER NOT NULL,
        character_count INTEGER NOT NULL,
        duration INTEGER NOT NULL
      );

      -- Settings
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      -- Session transcripts (only when privacy mode is off)
      CREATE TABLE IF NOT EXISTS transcripts (
        id TEXT PRIMARY KEY,
        timestamp INTEGER NOT NULL,
        original_text TEXT NOT NULL,
        refined_text TEXT NOT NULL,
        app_name TEXT,
        encrypted INTEGER DEFAULT 0
      );

      -- Create indexes
      CREATE INDEX IF NOT EXISTS idx_metrics_timestamp ON metrics(timestamp);
      CREATE INDEX IF NOT EXISTS idx_metrics_app_name ON metrics(app_name);
      CREATE INDEX IF NOT EXISTS idx_transcripts_timestamp ON transcripts(timestamp);
    `);
  }

  // ==================== Dictionary ====================

  getDictionaryEntries(): DictionaryEntry[] {
    const stmt = this.db.prepare('SELECT * FROM dictionary ORDER BY term');
    const rows = stmt.all() as any[];
    return rows.map(row => ({
      id: row.id,
      term: row.term,
      correction: row.correction,
      caseSensitive: Boolean(row.case_sensitive),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  }

  addDictionaryEntry(entry: DictionaryEntry): void {
    const stmt = this.db.prepare(`
      INSERT INTO dictionary (id, term, correction, case_sensitive, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(entry.id, entry.term, entry.correction, entry.caseSensitive ? 1 : 0, entry.createdAt, entry.updatedAt);
  }

  updateDictionaryEntry(entry: DictionaryEntry): void {
    const stmt = this.db.prepare(`
      UPDATE dictionary 
      SET term = ?, correction = ?, case_sensitive = ?, updated_at = ?
      WHERE id = ?
    `);
    stmt.run(entry.term, entry.correction, entry.caseSensitive ? 1 : 0, entry.updatedAt, entry.id);
  }

  deleteDictionaryEntry(id: string): void {
    const stmt = this.db.prepare('DELETE FROM dictionary WHERE id = ?');
    stmt.run(id);
  }

  // ==================== Snippets ====================

  getSnippets(): Snippet[] {
    const stmt = this.db.prepare('SELECT * FROM snippets ORDER BY cue_phrase');
    const rows = stmt.all() as any[];
    return rows.map(row => ({
      id: row.id,
      cuePhrase: row.cue_phrase,
      expandedText: row.expanded_text,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  }

  addSnippet(snippet: Snippet): void {
    const stmt = this.db.prepare(`
      INSERT INTO snippets (id, cue_phrase, expanded_text, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(snippet.id, snippet.cuePhrase, snippet.expandedText, snippet.createdAt, snippet.updatedAt);
  }

  updateSnippet(snippet: Snippet): void {
    const stmt = this.db.prepare(`
      UPDATE snippets 
      SET cue_phrase = ?, expanded_text = ?, updated_at = ?
      WHERE id = ?
    `);
    stmt.run(snippet.cuePhrase, snippet.expandedText, snippet.updatedAt, snippet.id);
  }

  deleteSnippet(id: string): void {
    const stmt = this.db.prepare('DELETE FROM snippets WHERE id = ?');
    stmt.run(id);
  }

  // ==================== Styles ====================

  getStyleRules(): StyleRule[] {
    const stmt = this.db.prepare('SELECT * FROM styles ORDER BY app_name');
    const rows = stmt.all() as any[];
    return rows.map(row => ({
      id: row.id,
      appName: row.app_name,
      style: row.style as StyleRule['style'],
      customPrompt: row.custom_prompt || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  }

  addStyleRule(rule: StyleRule): void {
    const stmt = this.db.prepare(`
      INSERT INTO styles (id, app_name, style, custom_prompt, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(rule.id, rule.appName, rule.style, rule.customPrompt || null, rule.createdAt, rule.updatedAt);
  }

  updateStyleRule(rule: StyleRule): void {
    const stmt = this.db.prepare(`
      UPDATE styles 
      SET app_name = ?, style = ?, custom_prompt = ?, updated_at = ?
      WHERE id = ?
    `);
    stmt.run(rule.appName, rule.style, rule.customPrompt || null, rule.updatedAt, rule.id);
  }

  deleteStyleRule(id: string): void {
    const stmt = this.db.prepare('DELETE FROM styles WHERE id = ?');
    stmt.run(id);
  }

  // ==================== Metrics ====================

  getUsageMetrics(): UsageMetric[] {
    const stmt = this.db.prepare('SELECT * FROM metrics ORDER BY timestamp DESC');
    const rows = stmt.all() as any[];
    return rows.map(row => ({
      id: row.id,
      timestamp: row.timestamp,
      appName: row.app_name,
      windowTitle: row.window_title,
      wordCount: row.word_count,
      characterCount: row.character_count,
      duration: row.duration
    }));
  }

  addUsageMetric(metric: UsageMetric): void {
    const stmt = this.db.prepare(`
      INSERT INTO metrics (id, timestamp, app_name, window_title, word_count, character_count, duration)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      metric.id,
      metric.timestamp,
      metric.appName,
      metric.windowTitle,
      metric.wordCount,
      metric.characterCount,
      metric.duration
    );
  }

  clearUsageMetrics(): void {
    const stmt = this.db.prepare('DELETE FROM metrics');
    stmt.run();
  }

  clearUsageMetricsOlderThan(timestamp: number): number {
    const stmt = this.db.prepare('DELETE FROM metrics WHERE timestamp < ?');
    const result = stmt.run(timestamp);
    return result.changes;
  }

  // ==================== Settings ====================

  getSettings(): Settings {
    const stmt = this.db.prepare('SELECT key, value FROM settings');
    const rows = stmt.all() as any[];
    
    const settings = { ...DEFAULT_SETTINGS };
    
    for (const row of rows) {
      try {
        (settings as any)[row.key] = JSON.parse(row.value);
      } catch {
        (settings as any)[row.key] = row.value;
      }
    }
    
    return settings;
  }

  setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)
    `);
    stmt.run(key, JSON.stringify(value));
  }

  setSettings(settings: Partial<Settings>): void {
    const updateSettings = this.db.transaction((updates: Partial<Settings>) => {
      for (const [key, value] of Object.entries(updates)) {
        this.setSetting(key as keyof Settings, value);
      }
    });
    updateSettings(settings);
  }

  // ==================== Transcripts ====================

  saveTranscript(
    originalText: string,
    refinedText: string,
    appName?: string
  ): string {
    const id = `transcript_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    let textToSave = JSON.stringify({ originalText, refinedText });
    let encrypted = 0;
    
    // Encrypt if encryption key is set
    if (this.encryptionKey) {
      textToSave = this.encrypt(textToSave);
      encrypted = 1;
    }
    
    const stmt = this.db.prepare(`
      INSERT INTO transcripts (id, timestamp, original_text, refined_text, app_name, encrypted)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(id, Date.now(), textToSave, '', appName || null, encrypted);
    return id;
  }

  getTranscripts(limit: number = 100): Array<{
    id: string;
    timestamp: number;
    originalText: string;
    refinedText: string;
    appName?: string;
  }> {
    const stmt = this.db.prepare('SELECT * FROM transcripts ORDER BY timestamp DESC LIMIT ?');
    const rows = stmt.all(limit) as any[];
    
    return rows.map(row => {
      let originalText = row.original_text;
      let refinedText = row.refined_text;
      
      if (row.encrypted && this.encryptionKey) {
        try {
          const decrypted = this.decrypt(originalText);
          const parsed = JSON.parse(decrypted);
          originalText = parsed.originalText;
          refinedText = parsed.refinedText;
        } catch {
          originalText = '[Encrypted]';
          refinedText = '[Encrypted]';
        }
      } else if (row.encrypted) {
        originalText = '[Encrypted - Key Required]';
        refinedText = '[Encrypted - Key Required]';
      }
      
      return {
        id: row.id,
        timestamp: row.timestamp,
        originalText,
        refinedText,
        appName: row.app_name || undefined
      };
    });
  }

  clearTranscripts(): void {
    const stmt = this.db.prepare('DELETE FROM transcripts');
    stmt.run();
  }

  // ==================== Encryption ====================

  private encrypt(text: string): string {
    if (!this.encryptionKey) {
      return text;
    }
    
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.encryptionKey, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
  }

  private decrypt(encryptedText: string): string {
    if (!this.encryptionKey) {
      return encryptedText;
    }
    
    const [ivHex, authTagHex, encrypted] = encryptedText.split(':');
    
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    
    const decipher = crypto.createDecipheriv('aes-256-gcm', this.encryptionKey, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  // ==================== Cleanup ====================

  close(): void {
    this.db.close();
  }

  /**
   * Delete all data (for privacy/reset)
   */
  clearAllData(): void {
    this.db.exec(`
      DELETE FROM dictionary;
      DELETE FROM snippets;
      DELETE FROM styles;
      DELETE FROM metrics;
      DELETE FROM transcripts;
    `);
  }

  /**
   * Get database stats
   */
  getStats(): {
    dictionaryCount: number;
    snippetsCount: number;
    stylesCount: number;
    metricsCount: number;
    transcriptsCount: number;
    dbSizeBytes: number;
  } {
    const stats = {
      dictionaryCount: (this.db.prepare('SELECT COUNT(*) as count FROM dictionary').get() as any).count,
      snippetsCount: (this.db.prepare('SELECT COUNT(*) as count FROM snippets').get() as any).count,
      stylesCount: (this.db.prepare('SELECT COUNT(*) as count FROM styles').get() as any).count,
      metricsCount: (this.db.prepare('SELECT COUNT(*) as count FROM metrics').get() as any).count,
      transcriptsCount: (this.db.prepare('SELECT COUNT(*) as count FROM transcripts').get() as any).count,
      dbSizeBytes: 0
    };
    
    // Get page count and page size to calculate DB size
    const pageCount = (this.db.prepare('PRAGMA page_count').get() as any).page_count;
    const pageSize = (this.db.prepare('PRAGMA page_size').get() as any).page_size;
    stats.dbSizeBytes = pageCount * pageSize;
    
    return stats;
  }
}

// Factory function for creating storage
export function createStorage(userDataPath: string, encryptionKey?: string): Storage {
  const dbPath = path.join(userDataPath, 'voiced.db');
  return new Storage({ dbPath, encryptionKey });
}
