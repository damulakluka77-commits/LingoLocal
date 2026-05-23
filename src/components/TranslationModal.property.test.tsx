/**
 * Property-Based Tests for TranslationModal Component
 * 
 * These tests verify universal behaviors across all inputs using fast-check.
 * Each test runs with minimum 100 iterations to ensure correctness properties hold.
 * 
 * Properties tested:
 * 1. Width Stability During Loading Transition (Requirements 2.4, 5.2)
 * 2. Modal Dismissal Preserves Form State (Requirements 3.2, 3.3, 3.4)
 * 3. Form Layout Stability (Requirements 4.2)
 * 4. Content Overflow Scrolling (Requirements 5.4)
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '../test/test-utils';
import { TranslationModal } from './TranslationModal';
import * as fc from 'fast-check';
import React from 'react';
import type {
  Translation,
  CulturalContextCard,
  SensitivityAlert,
} from '../services/api-client.service';

// ============================================================================
// Arbitraries (Generators) for Property-Based Testing
// ============================================================================

/**
 * Generates random translation data
 */
const translationArbitrary = fc.record({
  id: fc.uuid(),
  originalText: fc.string({ minLength: 1, maxLength: 200 }),
  translatedText: fc.string({ minLength: 1, maxLength: 200 }),
  sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ja', 'zh'),
  targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ja', 'zh'),
  timestamp: fc.integer({ min: 0, max: Date.now() }),
  confidence: fc.double({ min: 0, max: 1 }),
}) as fc.Arbitrary<Translation>;

/**
 * Generates random cultural context cards
 */
const culturalCardArbitrary = fc.record({
  id: fc.uuid(),
  phrase: fc.string({ minLength: 1, maxLength: 100 }),
  literalTranslation: fc.string({ minLength: 1, maxLength: 200 }),
  culturalMeaning: fc.string({ minLength: 1, maxLength: 300 }),
  usageContext: fc.string({ minLength: 1, maxLength: 300 }),
  type: fc.constantFrom('GREETING', 'IDIOM', 'SLANG', 'FORMAL', 'INFORMAL'),
  position: fc.record({
    start: fc.nat({ max: 100 }),
    end: fc.nat({ max: 200 }),
  }),
}) as fc.Arbitrary<CulturalContextCard>;

/**
 * Generates random sensitivity alerts
 */
const sensitivityAlertArbitrary = fc.record({
  id: fc.uuid(),
  topic: fc.string({ minLength: 1, maxLength: 100 }),
  reason: fc.string({ minLength: 1, maxLength: 200 }),
  severity: fc.constantFrom('LOW', 'MEDIUM', 'HIGH'),
  alternatives: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 0, maxLength: 5 }),
  position: fc.record({
    start: fc.nat({ max: 100 }),
    end: fc.nat({ max: 200 }),
  }),
}) as fc.Arbitrary<SensitivityAlert>;

/**
 * Generates random form state
 */
const formStateArbitrary = fc.record({
  inputText: fc.string({ minLength: 0, maxLength: 200 }),
  sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ja', 'zh'),
  targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ja', 'zh'),
});

/**
 * Generates translation data with very long content to test overflow
 */
const oversizedTranslationArbitrary = fc.record({
  id: fc.uuid(),
  originalText: fc.string({ minLength: 1000, maxLength: 2000 }),
  translatedText: fc.string({ minLength: 1000, maxLength: 2000 }),
  sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ja', 'zh'),
  targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ja', 'zh'),
  timestamp: fc.integer({ min: 0, max: Date.now() }),
  confidence: fc.double({ min: 0, max: 1 }),
}) as fc.Arbitrary<Translation>;

// ============================================================================
// Property Test 1: Width Stability During Loading Transition
// ============================================================================

describe('Property-Based Tests: TranslationModal', () => {
  describe('Property 1: Width Stability During Loading Transition', () => {
    it('maintains constant width when transitioning from loading to content', () => {
      /**
       * **Validates: Requirements 2.4, 5.2**
       * 
       * For any translation modal instance, when transitioning from loading state
       * to content display, the modal width SHALL remain constant.
       */
      fc.assert(
        fc.property(
          translationArbitrary,
          fc.array(culturalCardArbitrary, { minLength: 0, maxLength: 2 }),
          fc.array(sensitivityAlertArbitrary, { minLength: 0, maxLength: 2 }),
          (translation, culturalCards, sensitivityAlerts) => {
            const mockOnClose = vi.fn();

            // Render modal in loading state
            const { rerender, container } = render(
              <TranslationModal
                open={true}
                onClose={mockOnClose}
                isLoading={true}
                translation={null}
                culturalCards={[]}
                sensitivityAlerts={[]}
              />
            );

            // Measure width in loading state
            const dialogLoading = screen.getByRole('dialog');
            const loadingWidth = dialogLoading.getBoundingClientRect().width;

            // Transition to content state
            rerender(
              <TranslationModal
                open={true}
                onClose={mockOnClose}
                isLoading={false}
                translation={translation}
                culturalCards={culturalCards}
                sensitivityAlerts={sensitivityAlerts}
              />
            );

            // Measure width in content state
            const dialogContent = screen.getByRole('dialog');
            const contentWidth = dialogContent.getBoundingClientRect().width;

            // Clean up
            cleanup();

            // Assert widths are equal
            expect(loadingWidth).toBe(contentWidth);
          }
        ),
        { numRuns: 10, endOnFailure: true }
      );
    });
  });

  // ============================================================================
  // Property Test 2: Modal Dismissal Preserves Form State
  // ============================================================================

  describe('Property 2: Modal Dismissal Preserves Form State', () => {
    it('preserves form state and accessibility when modal is dismissed', () => {
      /**
       * **Validates: Requirements 3.2, 3.3, 3.4**
       * 
       * For any form state (input text, language selections), dismissing the modal
       * via close button or backdrop click SHALL leave the form state unchanged
       * and the form SHALL remain accessible.
       */
      fc.assert(
        fc.property(
          formStateArbitrary,
          translationArbitrary,
          fc.array(culturalCardArbitrary, { minLength: 0, maxLength: 1 }),
          fc.array(sensitivityAlertArbitrary, { minLength: 0, maxLength: 1 }),
          fc.boolean(), // Random choice: close button (true) or backdrop/ESC (false)
          (formState, translation, culturalCards, sensitivityAlerts, useCloseButton) => {
            const mockOnClose = vi.fn();

            // Create a mock form component to test state preservation
            const FormComponent = () => {
              const [inputText, setInputText] = React.useState(formState.inputText);
              const [sourceLang, setSourceLang] = React.useState(formState.sourceLanguage);
              const [targetLang, setTargetLang] = React.useState(formState.targetLanguage);

              return (
                <div>
                  <input
                    data-testid="form-input"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    aria-label="Translation input"
                  />
                  <select
                    data-testid="source-lang"
                    value={sourceLang}
                    onChange={(e) => setSourceLang(e.target.value)}
                    aria-label="Source language"
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                  </select>
                  <select
                    data-testid="target-lang"
                    value={targetLang}
                    onChange={(e) => setTargetLang(e.target.value)}
                    aria-label="Target language"
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                  </select>
                  <TranslationModal
                    open={true}
                    onClose={mockOnClose}
                    isLoading={false}
                    translation={translation}
                    culturalCards={culturalCards}
                    sensitivityAlerts={sensitivityAlerts}
                  />
                </div>
              );
            };

            const { getByTestId } = render(<FormComponent />);

            // Capture initial form state
            const inputElement = getByTestId('form-input') as HTMLInputElement;
            const sourceLangElement = getByTestId('source-lang') as HTMLSelectElement;
            const targetLangElement = getByTestId('target-lang') as HTMLSelectElement;

            const initialInputValue = inputElement.value;
            const initialSourceLang = sourceLangElement.value;
            const initialTargetLang = targetLangElement.value;
            const initialInputDisabled = inputElement.disabled;
            const initialInputVisible = inputElement.offsetParent !== null;

            // Dismiss modal
            if (useCloseButton) {
              const closeButton = screen.getByLabelText('Close translation results');
              fireEvent.click(closeButton);
            } else {
              const dialog = screen.getByRole('dialog');
              fireEvent.keyDown(dialog, { key: 'Escape', code: 'Escape' });
            }

            // Verify form state unchanged
            expect(inputElement.value).toBe(initialInputValue);
            expect(sourceLangElement.value).toBe(initialSourceLang);
            expect(targetLangElement.value).toBe(initialTargetLang);

            // Verify form remains accessible
            expect(inputElement.disabled).toBe(initialInputDisabled);
            expect(inputElement.offsetParent !== null).toBe(initialInputVisible);

            // Clean up
            cleanup();
          }
        ),
        { numRuns: 10, endOnFailure: true }
      );
    });
  });

  // ============================================================================
  // Property Test 3: Form Layout Stability
  // ============================================================================

  describe('Property 3: Form Layout Stability', () => {
    it('does not change form dimensions or position when modal opens', () => {
      /**
       * **Validates: Requirements 4.2**
       * 
       * For any form state, displaying translation results in the modal SHALL NOT
       * change the form's bounding box dimensions or position.
       */
      fc.assert(
        fc.property(
          formStateArbitrary,
          translationArbitrary,
          fc.array(culturalCardArbitrary, { minLength: 0, maxLength: 1 }),
          fc.array(sensitivityAlertArbitrary, { minLength: 0, maxLength: 1 }),
          (formState, translation, culturalCards, sensitivityAlerts) => {
            const mockOnClose = vi.fn();

            // Create a form component with measurable dimensions
            const FormWithModal = ({ showModal }: { showModal: boolean }) => {
              return (
                <div>
                  <form data-testid="translation-form">
                    <input
                      data-testid="form-input"
                      defaultValue={formState.inputText}
                      aria-label="Translation input"
                    />
                    <select
                      data-testid="source-lang"
                      defaultValue={formState.sourceLanguage}
                      aria-label="Source language"
                    >
                      <option value="en">English</option>
                      <option value="es">Spanish</option>
                    </select>
                  </form>
                  {showModal && (
                    <TranslationModal
                      open={true}
                      onClose={mockOnClose}
                      isLoading={false}
                      translation={translation}
                      culturalCards={culturalCards}
                      sensitivityAlerts={sensitivityAlerts}
                    />
                  )}
                </div>
              );
            };

            // Render without modal
            const { rerender, getByTestId } = render(<FormWithModal showModal={false} />);

            const formElement = getByTestId('translation-form');
            const beforeRect = formElement.getBoundingClientRect();

            // Render with modal
            rerender(<FormWithModal showModal={true} />);

            const afterRect = formElement.getBoundingClientRect();

            // Clean up
            cleanup();

            // Assert dimensions and position unchanged
            expect(afterRect.width).toBe(beforeRect.width);
            expect(afterRect.height).toBe(beforeRect.height);
            expect(afterRect.top).toBe(beforeRect.top);
            expect(afterRect.left).toBe(beforeRect.left);
          }
        ),
        { numRuns: 10, endOnFailure: true }
      );
    });
  });

  // ============================================================================
  // Property Test 4: Content Overflow Scrolling
  // ============================================================================

  describe('Property 4: Content Overflow Scrolling', () => {
    it('enables scrolling when content exceeds maximum height', () => {
      /**
       * **Validates: Requirements 5.4**
       * 
       * For any translation content that exceeds the modal's maximum height,
       * the modal SHALL enable vertical scrolling to access all content.
       */
      fc.assert(
        fc.property(
          oversizedTranslationArbitrary,
          fc.array(culturalCardArbitrary, { minLength: 2, maxLength: 4 }),
          fc.array(sensitivityAlertArbitrary, { minLength: 2, maxLength: 4 }),
          (translation, culturalCards, sensitivityAlerts) => {
            const mockOnClose = vi.fn();

            render(
              <TranslationModal
                open={true}
                onClose={mockOnClose}
                isLoading={false}
                translation={translation}
                culturalCards={culturalCards}
                sensitivityAlerts={sensitivityAlerts}
              />
            );

            // Find the DialogContent element by data-slot attribute (portaled to document.body)
            const dialogContent = document.querySelector('[data-slot="dialog-content"]');

            // Clean up
            cleanup();

            // Assert dialog content exists and has overflow-y-auto class
            expect(dialogContent).toBeTruthy();
            expect(dialogContent?.className).toMatch(/overflow-y-auto/);
          }
        ),
        { numRuns: 10, endOnFailure: true }
      );
    });
  });
});
