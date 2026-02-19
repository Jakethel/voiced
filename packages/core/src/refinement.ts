// Refinement Pipeline - Text processing and cleanup

import {
  RefinementOptions,
  RefinementResult,
  FILLER_WORDS,
  BACKTRACK_PHRASES,
  VOICE_COMMANDS,
  CODING_TERMS
} from './types';

export class RefinementPipeline {
  private options: RefinementOptions;

  constructor(options: Partial<RefinementOptions> = {}) {
    this.options = {
      removeFillers: true,
      autoPunctuation: true,
      formatLists: true,
      processBacktracking: true,
      processCommands: true,
      codingMode: false,
      style: 'neutral',
      customDictionary: [],
      snippets: [],
      ...options
    };
  }

  /**
   * Main refinement entry point
   */
  refine(text: string): RefinementResult {
    const result: RefinementResult = {
      originalText: text,
      refinedText: text,
      appliedCorrections: [],
      expandedSnippets: [],
      detectedCommands: []
    };

    let processed = text;

    // Step 1: Expand snippets first (highest priority)
    const snippetResult = this.expandSnippets(processed);
    processed = snippetResult.text;
    result.expandedSnippets = snippetResult.expanded;

    // Step 2: Process voice commands if enabled
    if (this.options.processCommands) {
      const commandResult = this.processVoiceCommands(processed);
      processed = commandResult.text;
      result.detectedCommands = commandResult.commands;
    }

    // Step 3: Process backtracking phrases
    if (this.options.processBacktracking) {
      processed = this.processBacktracking(processed);
    }

    // Step 4: Remove filler words (unless in strict coding mode)
    if (this.options.removeFillers && !this.options.codingMode) {
      processed = this.removeFillers(processed);
    }

    // Step 5: Apply custom dictionary corrections
    const dictResult = this.applyDictionary(processed);
    processed = dictResult.text;
    result.appliedCorrections = dictResult.corrections;

    // Step 6: Format numbered lists
    if (this.options.formatLists) {
      processed = this.formatLists(processed);
    }

    // Step 7: Auto punctuation
    if (this.options.autoPunctuation) {
      processed = this.autoPunctuation(processed);
    }

    // Step 8: Coding mode post-processing
    if (this.options.codingMode) {
      processed = this.applyCodingMode(processed);
    }

    // Step 9: Final cleanup
    processed = this.cleanupText(processed);

    result.refinedText = processed;
    return result;
  }

  /**
   * Update refinement options
   */
  setOptions(options: Partial<RefinementOptions>): void {
    this.options = { ...this.options, ...options };
  }

  /**
   * Expand snippets (cue phrase -> expanded text)
   */
  private expandSnippets(text: string): { text: string; expanded: string[] } {
    const expanded: string[] = [];
    let processed = text;

    for (const snippet of this.options.snippets) {
      const regex = new RegExp(`\\b${this.escapeRegex(snippet.cuePhrase)}\\b`, 'gi');
      if (regex.test(processed)) {
        processed = processed.replace(regex, snippet.expandedText);
        expanded.push(snippet.cuePhrase);
      }
    }

    return { text: processed, expanded };
  }

  /**
   * Process voice commands (new line, delete last sentence, etc.)
   */
  private processVoiceCommands(text: string): { text: string; commands: string[] } {
    const commands: string[] = [];
    let processed = text;

    // Handle simple substitution commands
    for (const [command, replacement] of Object.entries(VOICE_COMMANDS)) {
      const regex = new RegExp(`\\b${this.escapeRegex(command)}\\b`, 'gi');
      if (regex.test(processed)) {
        processed = processed.replace(regex, replacement);
        commands.push(command);
      }
    }

    // Handle "delete last sentence" command
    const deleteLastSentenceRegex = /\bdelete last sentence\b/gi;
    if (deleteLastSentenceRegex.test(processed)) {
      processed = processed.replace(deleteLastSentenceRegex, '');
      // Remove the last sentence
      const sentences = processed.split(/(?<=[.!?])\s+/);
      if (sentences.length > 1) {
        sentences.pop();
        processed = sentences.join(' ');
      }
      commands.push('delete last sentence');
    }

    // Handle "delete last word" command
    const deleteLastWordRegex = /\bdelete last word\b/gi;
    if (deleteLastWordRegex.test(processed)) {
      processed = processed.replace(deleteLastWordRegex, '');
      const words = processed.trim().split(/\s+/);
      if (words.length > 1) {
        words.pop();
        processed = words.join(' ');
      }
      commands.push('delete last word');
    }

    // Handle "replace X with Y" command
    const replaceRegex = /\breplace\s+(.+?)\s+with\s+(.+?)(?:\.|$)/gi;
    let match;
    while ((match = replaceRegex.exec(processed)) !== null) {
      const [fullMatch, searchTerm, replacement] = match;
      const beforeCommand = processed.substring(0, match.index);
      const afterCommand = processed.substring(match.index + fullMatch.length);
      
      // Replace in the text before the command
      const searchRegex = new RegExp(this.escapeRegex(searchTerm.trim()), 'gi');
      const updatedBefore = beforeCommand.replace(searchRegex, replacement.trim());
      
      processed = updatedBefore + afterCommand;
      commands.push(`replace "${searchTerm}" with "${replacement}"`);
    }

    return { text: processed, commands };
  }

  /**
   * Process backtracking phrases ("actually...", "I mean...")
   */
  private processBacktracking(text: string): string {
    let processed = text;

    for (const phrase of BACKTRACK_PHRASES) {
      // Pattern: [previous content] [backtrack phrase] [correction]
      // We want to remove the phrase immediately before the backtrack and keep the correction
      const regex = new RegExp(
        `([^.!?]*?)\\s*\\b${this.escapeRegex(phrase)}\\b\\s*`,
        'gi'
      );
      
      processed = processed.replace(regex, (_match, beforePhrase, _offset) => {
        // Find the last complete phrase/clause before the backtrack
        const words = beforePhrase.trim().split(/\s+/);
        if (words.length > 2) {
          // Remove the last few words (the phrase being corrected)
          const keepWords = Math.max(0, words.length - 3);
          return words.slice(0, keepWords).join(' ') + ' ';
        }
        return '';
      });
    }

    return processed;
  }

  /**
   * Remove filler words
   */
  private removeFillers(text: string): string {
    let processed = text;

    for (const filler of FILLER_WORDS) {
      // Match filler at word boundaries, with optional surrounding commas
      const regex = new RegExp(
        `(,?\\s*)\\b${this.escapeRegex(filler)}\\b(,?\\s*)`,
        'gi'
      );
      processed = processed.replace(regex, ' ');
    }

    // Clean up multiple spaces
    return processed.replace(/\s+/g, ' ').trim();
  }

  /**
   * Apply custom dictionary corrections
   */
  private applyDictionary(text: string): { text: string; corrections: string[] } {
    const corrections: string[] = [];
    let processed = text;

    for (const entry of this.options.customDictionary) {
      const flags = entry.caseSensitive ? 'g' : 'gi';
      const regex = new RegExp(`\\b${this.escapeRegex(entry.term)}\\b`, flags);
      
      if (regex.test(processed)) {
        processed = processed.replace(regex, entry.correction);
        corrections.push(`${entry.term} -> ${entry.correction}`);
      }
    }

    return { text: processed, corrections };
  }

  /**
   * Format spoken numbered lists
   */
  private formatLists(text: string): string {
    let processed = text;

    // Pattern: "first ... second ... third ..." or "1 ... 2 ... 3 ..."
    const ordinalPatterns = [
      { pattern: /\bfirst(?:ly)?\b/gi, replacement: '\n1. ' },
      { pattern: /\bsecond(?:ly)?\b/gi, replacement: '\n2. ' },
      { pattern: /\bthird(?:ly)?\b/gi, replacement: '\n3. ' },
      { pattern: /\bfourth(?:ly)?\b/gi, replacement: '\n4. ' },
      { pattern: /\bfifth(?:ly)?\b/gi, replacement: '\n5. ' },
      { pattern: /\bsixth(?:ly)?\b/gi, replacement: '\n6. ' },
      { pattern: /\bseventh(?:ly)?\b/gi, replacement: '\n7. ' },
      { pattern: /\beighth(?:ly)?\b/gi, replacement: '\n8. ' },
      { pattern: /\bninth(?:ly)?\b/gi, replacement: '\n9. ' },
      { pattern: /\btenth(?:ly)?\b/gi, replacement: '\n10. ' }
    ];

    // Detect if this looks like a list (has at least "first" and "second")
    const hasFirst = /\bfirst(?:ly)?\b/i.test(processed);
    const hasSecond = /\bsecond(?:ly)?\b/i.test(processed);

    if (hasFirst && hasSecond) {
      for (const { pattern, replacement } of ordinalPatterns) {
        processed = processed.replace(pattern, replacement);
      }
      // Clean up the beginning if it starts with newline
      processed = processed.replace(/^\n+/, '');
    }

    // Also handle "number one", "number two" patterns
    processed = processed.replace(/\bnumber one\b/gi, '\n1. ');
    processed = processed.replace(/\bnumber two\b/gi, '\n2. ');
    processed = processed.replace(/\bnumber three\b/gi, '\n3. ');
    processed = processed.replace(/\bnumber four\b/gi, '\n4. ');
    processed = processed.replace(/\bnumber five\b/gi, '\n5. ');

    return processed.replace(/^\n+/, '');
  }

  /**
   * Auto punctuation based on pauses and context
   */
  private autoPunctuation(text: string): string {
    let processed = text;

    // Capitalize first letter
    processed = processed.charAt(0).toUpperCase() + processed.slice(1);

    // Add period at end if missing punctuation
    if (!/[.!?]$/.test(processed.trim())) {
      processed = processed.trim() + '.';
    }

    // Capitalize after sentence-ending punctuation
    processed = processed.replace(/([.!?])\s+([a-z])/g, (_match, punct, letter) => {
      return `${punct} ${letter.toUpperCase()}`;
    });

    // Handle common question patterns
    const questionStarters = [
      'what', 'when', 'where', 'why', 'how', 'who', 'which',
      'is', 'are', 'was', 'were', 'do', 'does', 'did',
      'can', 'could', 'would', 'should', 'will', 'have', 'has'
    ];

    for (const starter of questionStarters) {
      const regex = new RegExp(`(^|[.!?]\\s+)(${starter}\\b[^.!?]+)\\.(?=\\s|$)`, 'gi');
      processed = processed.replace(regex, '$1$2?');
    }

    return processed;
  }

  /**
   * Apply coding mode transformations
   */
  private applyCodingMode(text: string): string {
    let processed = text;

    // Preserve coding terms with correct casing
    for (const term of CODING_TERMS) {
      const regex = new RegExp(`\\b${this.escapeRegex(term)}\\b`, 'gi');
      processed = processed.replace(regex, term);
    }

    // Convert spoken variable names to code format
    // "my variable name" with camelCase -> myVariableName
    processed = this.convertSpokenToCode(processed);

    return processed;
  }

  /**
   * Convert spoken code patterns to actual code
   */
  private convertSpokenToCode(text: string): string {
    let processed = text;

    // "camel case X Y Z" -> xYZ
    processed = processed.replace(
      /\bcamel\s*case\s+([a-z][a-z\s]*)/gi,
      (_match, words) => this.toCamelCase(words)
    );

    // "pascal case X Y Z" -> XYZ
    processed = processed.replace(
      /\bpascal\s*case\s+([a-z][a-z\s]*)/gi,
      (_match, words) => this.toPascalCase(words)
    );

    // "snake case X Y Z" -> x_y_z
    processed = processed.replace(
      /\bsnake\s*case\s+([a-z][a-z\s]*)/gi,
      (_match, words) => this.toSnakeCase(words)
    );

    // "kebab case X Y Z" -> x-y-z
    processed = processed.replace(
      /\bkebab\s*case\s+([a-z][a-z\s]*)/gi,
      (_match, words) => this.toKebabCase(words)
    );

    // "constant case X Y Z" -> X_Y_Z
    processed = processed.replace(
      /\bconstant\s*case\s+([a-z][a-z\s]*)/gi,
      (_match, words) => this.toConstantCase(words)
    );

    return processed;
  }

  private toCamelCase(words: string): string {
    const parts = words.trim().toLowerCase().split(/\s+/);
    return parts[0] + parts.slice(1).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
  }

  private toPascalCase(words: string): string {
    const parts = words.trim().toLowerCase().split(/\s+/);
    return parts.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
  }

  private toSnakeCase(words: string): string {
    return words.trim().toLowerCase().replace(/\s+/g, '_');
  }

  private toKebabCase(words: string): string {
    return words.trim().toLowerCase().replace(/\s+/g, '-');
  }

  private toConstantCase(words: string): string {
    return words.trim().toUpperCase().replace(/\s+/g, '_');
  }

  /**
   * Final text cleanup
   */
  private cleanupText(text: string): string {
    let processed = text;

    // Remove multiple spaces
    processed = processed.replace(/\s+/g, ' ');

    // Remove space before punctuation
    processed = processed.replace(/\s+([.!?,;:])/g, '$1');

    // Ensure space after punctuation
    processed = processed.replace(/([.!?,;:])([A-Za-z])/g, '$1 $2');

    // Remove multiple newlines (keep max 2)
    processed = processed.replace(/\n{3,}/g, '\n\n');

    // Trim
    processed = processed.trim();

    return processed;
  }

  /**
   * Escape special regex characters
   */
  private escapeRegex(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

/**
 * LLM-based polish function (to be called separately with API)
 */
export function generatePolishPrompt(
  text: string,
  options: {
    style: 'formal' | 'casual' | 'technical' | 'neutral';
    codingMode: boolean;
    preserveMeaning: boolean;
  }
): string {
  const styleInstructions = {
    formal: 'Use formal, professional language. Avoid contractions and colloquialisms.',
    casual: 'Use friendly, conversational language. Contractions are fine.',
    technical: 'Use precise technical language. Preserve all technical terms exactly.',
    neutral: 'Keep the original tone. Only fix grammar and clarity issues.'
  };

  const codingInstructions = options.codingMode
    ? `
CODING MODE IS ACTIVE:
- Preserve ALL technical terms, variable names, and code snippets exactly as written
- Do not modify anything that looks like code (camelCase, snake_case, etc.)
- Preserve exact spacing and formatting for code
- Only fix natural language portions`
    : '';

  return `Polish the following dictated text for clarity and readability.

STYLE: ${styleInstructions[options.style]}
${codingInstructions}

RULES:
1. ${options.preserveMeaning ? 'Preserve the original meaning exactly - only improve grammar and clarity' : 'You may slightly rephrase for better flow'}
2. Fix any remaining grammar issues
3. Ensure proper punctuation
4. Preserve numbered lists and formatting
5. Do not add new information or change facts
6. Keep the same approximate length

ORIGINAL TEXT:
${text}

POLISHED TEXT:`;
}

// Export a singleton for convenience
export const refinementPipeline = new RefinementPipeline();
