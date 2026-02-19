import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Dictionary } from '../src/dictionary';
import type { DictionaryEntry } from '../src/types';

// Mock storage
const createMockStorage = () => ({
  getDictionaryEntries: vi.fn().mockReturnValue([]),
  saveDictionaryEntry: vi.fn().mockImplementation((entry: DictionaryEntry) => entry),
  updateDictionaryEntry: vi.fn().mockImplementation((id: string, updates: Partial<DictionaryEntry>) => ({ id, ...updates })),
  deleteDictionaryEntry: vi.fn(),
});

describe('Dictionary', () => {
  let dictionary: Dictionary;
  let mockStorage: ReturnType<typeof createMockStorage>;

  beforeEach(() => {
    mockStorage = createMockStorage();
    dictionary = new Dictionary(mockStorage as any);
  });

  describe('getAll', () => {
    it('returns all entries', () => {
      const result = dictionary.getAll();
      expect(Array.isArray(result)).toBe(true);
    });

    it('returns empty array when no entries', () => {
      const result = dictionary.getAll();
      expect(result).toHaveLength(0);
    });
  });

  describe('getById', () => {
    it('returns undefined for non-existent ID', () => {
      const result = dictionary.getById('non-existent');
      expect(result).toBeUndefined();
    });
  });

  describe('search', () => {
    it('returns empty array when no entries match', () => {
      const results = dictionary.search('nonexistent');
      expect(results).toHaveLength(0);
    });
  });
});
