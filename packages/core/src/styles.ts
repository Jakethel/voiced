// Styles Module - Per-app style rules for text refinement

import { StyleRule, AppContext } from './types';
import { Storage } from './storage';

export class Styles {
  private storage: Storage;
  private rules: Map<string, StyleRule> = new Map();

  constructor(storage: Storage) {
    this.storage = storage;
    this.loadRules();
  }

  /**
   * Load style rules from storage
   */
  private loadRules(): void {
    const rules = this.storage.getStyleRules();
    this.rules.clear();
    for (const rule of rules) {
      this.rules.set(rule.id, rule);
    }
  }

  /**
   * Get all style rules
   */
  getAll(): StyleRule[] {
    return Array.from(this.rules.values()).sort((a, b) =>
      a.appName.toLowerCase().localeCompare(b.appName.toLowerCase())
    );
  }

  /**
   * Get rule by ID
   */
  getById(id: string): StyleRule | undefined {
    return this.rules.get(id);
  }

  /**
   * Find rule for a specific app
   */
  findForApp(appName: string): StyleRule | undefined {
    const lowerAppName = appName.toLowerCase();
    return Array.from(this.rules.values()).find(rule =>
      lowerAppName.includes(rule.appName.toLowerCase()) ||
      rule.appName.toLowerCase().includes(lowerAppName)
    );
  }

  /**
   * Get style for app context
   */
  getStyleForContext(context: AppContext): 'formal' | 'casual' | 'technical' | 'neutral' {
    const rule = this.findForApp(context.appName);
    if (rule) {
      return rule.style;
    }

    // Default styles based on app type
    if (context.isCodingApp) {
      return 'technical';
    }

    return 'neutral';
  }

  /**
   * Add a new style rule
   */
  add(
    appName: string,
    style: 'formal' | 'casual' | 'technical' | 'neutral',
    customPrompt?: string
  ): StyleRule {
    // Check for duplicate app name
    const existing = this.findForApp(appName);
    if (existing) {
      throw new Error(`Style rule for "${appName}" already exists`);
    }

    const id = this.generateId();
    const now = Date.now();

    const rule: StyleRule = {
      id,
      appName: appName.trim(),
      style,
      customPrompt: customPrompt?.trim(),
      createdAt: now,
      updatedAt: now
    };

    this.storage.addStyleRule(rule);
    this.rules.set(id, rule);

    return rule;
  }

  /**
   * Update an existing rule
   */
  update(
    id: string,
    updates: Partial<Pick<StyleRule, 'appName' | 'style' | 'customPrompt'>>
  ): StyleRule | null {
    const existing = this.rules.get(id);
    if (!existing) return null;

    const updated: StyleRule = {
      ...existing,
      ...updates,
      updatedAt: Date.now()
    };

    this.storage.updateStyleRule(updated);
    this.rules.set(id, updated);

    return updated;
  }

  /**
   * Remove a rule
   */
  remove(id: string): boolean {
    if (!this.rules.has(id)) return false;

    this.storage.deleteStyleRule(id);
    this.rules.delete(id);

    return true;
  }

  /**
   * Import rules from JSON
   */
  import(
    data: Array<{
      appName: string;
      style: 'formal' | 'casual' | 'technical' | 'neutral';
      customPrompt?: string;
    }>
  ): { imported: number; skipped: number } {
    let imported = 0;
    let skipped = 0;

    for (const item of data) {
      if (item.appName && item.style) {
        try {
          this.add(item.appName, item.style, item.customPrompt);
          imported++;
        } catch {
          skipped++;
        }
      }
    }

    return { imported, skipped };
  }

  /**
   * Export rules to JSON
   */
  export(): Array<{
    appName: string;
    style: 'formal' | 'casual' | 'technical' | 'neutral';
    customPrompt?: string;
  }> {
    return this.getAll().map(rule => ({
      appName: rule.appName,
      style: rule.style,
      customPrompt: rule.customPrompt
    }));
  }

  /**
   * Clear all rules
   */
  clear(): void {
    for (const id of this.rules.keys()) {
      this.storage.deleteStyleRule(id);
    }
    this.rules.clear();
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `style_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Default style suggestions
export const DEFAULT_STYLE_RULES: Array<{
  appName: string;
  style: 'formal' | 'casual' | 'technical' | 'neutral';
  description: string;
}> = [
  {
    appName: 'Slack',
    style: 'casual',
    description: 'Conversational tone for team chat'
  },
  {
    appName: 'Discord',
    style: 'casual',
    description: 'Informal communication'
  },
  {
    appName: 'Microsoft Teams',
    style: 'casual',
    description: 'Team collaboration'
  },
  {
    appName: 'Gmail',
    style: 'formal',
    description: 'Professional email communication'
  },
  {
    appName: 'Outlook',
    style: 'formal',
    description: 'Business email'
  },
  {
    appName: 'Google Docs',
    style: 'formal',
    description: 'Document writing'
  },
  {
    appName: 'Microsoft Word',
    style: 'formal',
    description: 'Document creation'
  },
  {
    appName: 'Notion',
    style: 'neutral',
    description: 'Notes and documentation'
  },
  {
    appName: 'VS Code',
    style: 'technical',
    description: 'Code and technical writing'
  },
  {
    appName: 'Visual Studio Code',
    style: 'technical',
    description: 'Code and technical writing'
  },
  {
    appName: 'Cursor',
    style: 'technical',
    description: 'Code and technical writing'
  },
  {
    appName: 'Terminal',
    style: 'technical',
    description: 'Command line operations'
  },
  {
    appName: 'iTerm',
    style: 'technical',
    description: 'Command line operations'
  },
  {
    appName: 'Twitter',
    style: 'casual',
    description: 'Social media posts'
  },
  {
    appName: 'LinkedIn',
    style: 'formal',
    description: 'Professional networking'
  }
];

// Style descriptions for UI
export const STYLE_DESCRIPTIONS = {
  formal: {
    name: 'Formal',
    description: 'Professional tone. No contractions, proper grammar, clear structure.',
    examples: ['Business emails', 'Official documents', 'Client communication']
  },
  casual: {
    name: 'Casual',
    description: 'Friendly and conversational. Contractions OK, relaxed grammar.',
    examples: ['Team chat', 'Social media', 'Personal messages']
  },
  technical: {
    name: 'Technical',
    description: 'Precise and exact. Preserves technical terms, minimal rewriting.',
    examples: ['Code comments', 'Documentation', 'Technical specs']
  },
  neutral: {
    name: 'Neutral',
    description: 'Balanced tone. Basic cleanup without changing voice.',
    examples: ['Notes', 'General writing', 'Mixed content']
  }
};
