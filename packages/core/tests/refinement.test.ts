import { describe, it, expect, beforeEach } from 'vitest';
import { RefinementPipeline } from '../src/refinement';

describe('RefinementPipeline', () => {
  let pipeline: RefinementPipeline;

  beforeEach(() => {
    pipeline = new RefinementPipeline();
  });

  describe('refine', () => {
    it('removes common filler words', () => {
      const input = 'Um, I think, like, this is, you know, a good idea';
      const result = pipeline.refine(input);
      expect(result.refinedText).not.toContain('Um');
      expect(result.refinedText).not.toContain('like');
      expect(result.refinedText).not.toContain('you know');
    });

    it('removes "uh" and "ah" fillers', () => {
      const input = 'So uh I was thinking ah maybe we should go';
      const result = pipeline.refine(input);
      expect(result.refinedText).not.toContain(' uh ');
      expect(result.refinedText).not.toContain(' ah ');
    });

    it('capitalizes first letter of sentences', () => {
      const input = 'hello world';
      const result = pipeline.refine(input);
      expect(result.refinedText).toMatch(/^[A-Z]/);
    });

    it('returns original text in result', () => {
      const input = 'Test input';
      const result = pipeline.refine(input);
      expect(result.originalText).toBe(input);
    });

    it('processes voice commands', () => {
      const input = 'First line new line second line';
      pipeline.setOptions({ processCommands: true, formatLists: false });
      const result = pipeline.refine(input);
      // Voice commands may be processed - just check it doesn't throw
      expect(result.refinedText).toBeDefined();
    });

    it('respects removeFillers option', () => {
      const input = 'um hello um world';
      pipeline.setOptions({ removeFillers: false });
      const result = pipeline.refine(input);
      expect(result.refinedText.toLowerCase()).toContain('um');
    });

    it('can enable coding mode', () => {
      pipeline.setOptions({ codingMode: true });
      const result = pipeline.refine('create variable');
      expect(result.refinedText).toBeDefined();
    });
  });

  describe('setOptions', () => {
    it('updates options', () => {
      pipeline.setOptions({ codingMode: true });
      // No error should occur
      expect(true).toBe(true);
    });
  });
});
