import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Snippets } from '../src/snippets';
import type { Snippet } from '../src/types';

// Mock storage
const createMockStorage = () => ({
  getSnippets: vi.fn().mockReturnValue([]),
  saveSnippet: vi.fn().mockImplementation((snippet: Snippet) => snippet),
  updateSnippet: vi.fn().mockImplementation((id: string, updates: Partial<Snippet>) => ({ id, ...updates })),
  deleteSnippet: vi.fn(),
});

describe('Snippets', () => {
  let snippets: Snippets;
  let mockStorage: ReturnType<typeof createMockStorage>;

  beforeEach(() => {
    mockStorage = createMockStorage();
    snippets = new Snippets(mockStorage as any);
  });

  describe('getAll', () => {
    it('returns all snippets', () => {
      const result = snippets.getAll();
      expect(Array.isArray(result)).toBe(true);
    });

    it('returns empty array when no snippets', () => {
      const result = snippets.getAll();
      expect(result).toHaveLength(0);
    });
  });

  describe('getById', () => {
    it('returns undefined for non-existent ID', () => {
      const result = snippets.getById('non-existent');
      expect(result).toBeUndefined();
    });
  });

  describe('search', () => {
    it('returns empty array when no snippets match', () => {
      const results = snippets.search('nonexistent');
      expect(results).toHaveLength(0);
    });
  });
});
