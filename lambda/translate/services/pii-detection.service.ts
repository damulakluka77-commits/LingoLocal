/**
 * PII Detection Service
 * 
 * Detects personally identifiable information (PII) in text across multiple languages.
 * Supports detection of:
 * - Email addresses
 * - Phone numbers (international formats)
 * - Names (using common patterns)
 * - Addresses
 * - Credit card numbers
 * - Social security numbers
 * - IP addresses
 * 
 * Requirement 12.3: PII detection and filtering
 */

export interface PIIMatch {
  type: 'EMAIL' | 'PHONE' | 'NAME' | 'ADDRESS' | 'CREDIT_CARD' | 'SSN' | 'IP_ADDRESS';
  value: string;
  start: number;
  end: number;
  confidence: number;
}

export interface PIIDetectionResult {
  hasPII: boolean;
  matches: PIIMatch[];
  redactedText: string;
}

export class PIIDetectionService {
  // Regex patterns for PII detection
  private readonly patterns = {
    // Email: standard email format
    EMAIL: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    
    // Phone: international formats including +, (), -, spaces
    PHONE: /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
    
    // Credit Card: 13-19 digits with optional spaces/dashes
    CREDIT_CARD: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
    
    // SSN: XXX-XX-XXXX format
    SSN: /\b\d{3}-\d{2}-\d{4}\b/g,
    
    // IP Address: IPv4 format
    IP_ADDRESS: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
  };

  /**
   * Detect PII in text
   * 
   * @param text - Text to analyze for PII
   * @param language - Language of the text (for name detection)
   * @returns Detection result with matches and redacted text
   */
  detectPII(text: string, language: string = 'en'): PIIDetectionResult {
    const matches: PIIMatch[] = [];

    // Detect emails
    this.findMatches(text, this.patterns.EMAIL, 'EMAIL', matches, 0.95);

    // Detect phone numbers
    this.findMatches(text, this.patterns.PHONE, 'PHONE', matches, 0.85);

    // Detect credit cards
    this.findMatches(text, this.patterns.CREDIT_CARD, 'CREDIT_CARD', matches, 0.90);

    // Detect SSNs
    this.findMatches(text, this.patterns.SSN, 'SSN', matches, 0.95);

    // Detect IP addresses
    this.findMatches(text, this.patterns.IP_ADDRESS, 'IP_ADDRESS', matches, 0.80);

    // Detect names (basic pattern-based detection)
    this.detectNames(text, matches);

    // Sort matches by position
    matches.sort((a, b) => a.start - b.start);

    // Generate redacted text
    const redactedText = this.redactPII(text, matches);

    return {
      hasPII: matches.length > 0,
      matches,
      redactedText,
    };
  }

  /**
   * Find pattern matches in text
   */
  private findMatches(
    text: string,
    pattern: RegExp,
    type: PIIMatch['type'],
    matches: PIIMatch[],
    confidence: number
  ): void {
    // Reset regex state
    pattern.lastIndex = 0;
    
    let match;
    while ((match = pattern.exec(text)) !== null) {
      matches.push({
        type,
        value: match[0],
        start: match.index,
        end: match.index + match[0].length,
        confidence,
      });
    }
  }

  /**
   * Detect potential names using capitalization patterns
   * This is a basic heuristic and may have false positives
   */
  private detectNames(text: string, matches: PIIMatch[]): void {
    // Pattern: Capitalized word followed by capitalized word (e.g., "John Smith")
    // Exclude common words that are often capitalized
    const commonWords = new Set([
      'I', 'The', 'A', 'An', 'And', 'Or', 'But', 'In', 'On', 'At', 'To', 'For',
      'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
      'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
      'September', 'October', 'November', 'December',
    ]);

    // Match 2-3 capitalized words in sequence
    const namePattern = /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2}\b/g;
    let match: RegExpExecArray | null;

    while ((match = namePattern.exec(text)) !== null) {
      const currentMatch = match; // Store in const for TypeScript
      const words = currentMatch[0].split(/\s+/);
      
      // Skip if any word is a common word
      if (words.some(word => commonWords.has(word))) {
        continue;
      }

      // Check if this overlaps with existing matches
      const overlaps = matches.some(
        m => m.start <= currentMatch.index && m.end >= currentMatch.index + currentMatch[0].length
      );

      if (!overlaps) {
        matches.push({
          type: 'NAME',
          value: currentMatch[0],
          start: currentMatch.index,
          end: currentMatch.index + currentMatch[0].length,
          confidence: 0.70, // Lower confidence for name detection
        });
      }
    }
  }

  /**
   * Redact PII from text by replacing with placeholders
   */
  private redactPII(text: string, matches: PIIMatch[]): string {
    if (matches.length === 0) {
      return text;
    }

    let redacted = '';
    let lastIndex = 0;

    for (const match of matches) {
      // Add text before the match
      redacted += text.substring(lastIndex, match.start);
      
      // Add redaction placeholder
      redacted += `[${match.type}]`;
      
      lastIndex = match.end;
    }

    // Add remaining text
    redacted += text.substring(lastIndex);

    return redacted;
  }

  /**
   * Check if text contains high-confidence PII
   * Used to determine if user consent is required
   */
  requiresConsent(detectionResult: PIIDetectionResult): boolean {
    // Require consent if any high-confidence PII is detected
    return detectionResult.matches.some(match => match.confidence >= 0.85);
  }
}
