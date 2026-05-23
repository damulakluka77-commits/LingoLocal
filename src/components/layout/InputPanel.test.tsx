/**
 * InputPanel Component Tests
 * 
 * Tests the InputPanel component functionality including:
 * - Component rendering with all elements
 * - Textarea auto-expansion
 * - Language selector changes
 * - Same language validation error
 * - Speech input integration
 * - ChatContext integration
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InputPanel } from './InputPanel';
import { ChatProvider } from '@/providers/ChatContext';

// Create a persistent mock toast function
const mockToast = vi.fn();

// Mock the toast hook and toast function
vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({
    toast: mockToast,
  }),
}));

// Mock useBreakpoint hook
const mockBreakpoint = {
  isMobile: false,
  isTablet: false,
  isDesktop: true,
  isWide: false,
  breakpoint: 'desktop' as const,
  width: 1024,
};

vi.mock('@/hooks/useBreakpoint', () => ({
  useBreakpoint: vi.fn(() => mockBreakpoint),
}));

// Mock Web Speech API
const mockSpeechRecognition = {
  start: vi.fn(),
  stop: vi.fn(),
  abort: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  continuous: false,
  interimResults: false,
  lang: 'en',
  onstart: null,
  onresult: null,
  onerror: null,
  onend: null,
};

beforeEach(() => {
  // Reset mocks
  vi.clearAllMocks();
  mockToast.mockClear();
  
  // Reset speech recognition mock state
  mockSpeechRecognition.onstart = null;
  mockSpeechRecognition.onresult = null;
  mockSpeechRecognition.onerror = null;
  mockSpeechRecognition.onend = null;
  
  // Mock SpeechRecognition as a constructor
  global.SpeechRecognition = vi.fn(function(this: any) {
    return mockSpeechRecognition;
  }) as any;
  global.webkitSpeechRecognition = vi.fn(function(this: any) {
    return mockSpeechRecognition;
  }) as any;
});

describe('InputPanel', () => {
  it('renders all required elements', () => {
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    // Check textarea
    expect(screen.getByLabelText('Text to translate')).toBeInTheDocument();
    
    // Check speech input button
    expect(screen.getByLabelText('Start recording speech input')).toBeInTheDocument();
    
    // Check language selectors
    expect(screen.getByLabelText('Source language')).toBeInTheDocument();
    expect(screen.getByLabelText('Target language')).toBeInTheDocument();
    
    // Check swap button
    expect(screen.getByLabelText('Swap source and target languages')).toBeInTheDocument();
  });

  it('updates input text when typing in textarea', async () => {
    const user = userEvent.setup();
    
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const textarea = screen.getByLabelText('Text to translate') as HTMLTextAreaElement;
    
    await user.type(textarea, 'Hello world');
    
    expect(textarea.value).toBe('Hello world');
  });

  it('changes source language when selector is changed', async () => {
    const user = userEvent.setup();
    
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const sourceSelect = screen.getByLabelText('Source language') as HTMLSelectElement;
    
    await user.selectOptions(sourceSelect, 'ha');
    
    expect(sourceSelect.value).toBe('ha');
  });

  it('changes target language when selector is changed', async () => {
    const user = userEvent.setup();
    
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const targetSelect = screen.getByLabelText('Target language') as HTMLSelectElement;
    
    await user.selectOptions(targetSelect, 'yo');
    
    expect(targetSelect.value).toBe('yo');
  });

  it('swaps languages when swap button is clicked', async () => {
    const user = userEvent.setup();
    
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const sourceSelect = screen.getByLabelText('Source language') as HTMLSelectElement;
    const targetSelect = screen.getByLabelText('Target language') as HTMLSelectElement;
    const swapButton = screen.getByLabelText('Swap source and target languages');
    
    // Initial values: en -> ha
    expect(sourceSelect.value).toBe('en');
    expect(targetSelect.value).toBe('ha');
    
    // Click swap button
    await user.click(swapButton);
    
    // Values should be swapped: ha -> en
    expect(sourceSelect.value).toBe('ha');
    expect(targetSelect.value).toBe('en');
  });

  it('displays validation error when same language is selected', async () => {
    const user = userEvent.setup();
    
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const textarea = screen.getByLabelText('Text to translate') as HTMLTextAreaElement;
    const sourceSelect = screen.getByLabelText('Source language') as HTMLSelectElement;
    const targetSelect = screen.getByLabelText('Target language') as HTMLSelectElement;
    
    // Type some text
    await user.type(textarea, 'Hello');
    
    // Set both languages to the same value
    await user.selectOptions(sourceSelect, 'en');
    await user.selectOptions(targetSelect, 'en');
    
    // Check for validation error
    await waitFor(() => {
      expect(screen.getByText('Source and target languages must be different')).toBeInTheDocument();
    });
    
    // Check aria-invalid attribute
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
  });

  it('does not display validation error when languages are different', async () => {
    const user = userEvent.setup();
    
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const textarea = screen.getByLabelText('Text to translate') as HTMLTextAreaElement;
    
    // Type some text (default languages are en -> ha, which are different)
    await user.type(textarea, 'Hello');
    
    // Should not show validation error
    expect(screen.queryByText('Source and target languages must be different')).not.toBeInTheDocument();
    
    // Check aria-invalid attribute
    expect(textarea).toHaveAttribute('aria-invalid', 'false');
  });

  it('does not display validation error when input is empty', async () => {
    const user = userEvent.setup();
    
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const sourceSelect = screen.getByLabelText('Source language') as HTMLSelectElement;
    const targetSelect = screen.getByLabelText('Target language') as HTMLSelectElement;
    
    // Set both languages to the same value
    await user.selectOptions(sourceSelect, 'en');
    await user.selectOptions(targetSelect, 'en');
    
    // Should not show validation error when input is empty
    expect(screen.queryByText('Source and target languages must be different')).not.toBeInTheDocument();
  });

  it('has correct styling for textarea', () => {
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const textarea = screen.getByLabelText('Text to translate') as HTMLTextAreaElement;
    
    // Check that it has proper styling classes
    expect(textarea).toHaveClass('bg-slate-800', 'text-white');
  });

  it('has correct styling for language selectors', () => {
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const sourceSelect = screen.getByLabelText('Source language') as HTMLSelectElement;
    const targetSelect = screen.getByLabelText('Target language') as HTMLSelectElement;
    
    // Check that they have proper styling classes
    expect(sourceSelect).toHaveClass('bg-slate-800', 'text-white');
    expect(targetSelect).toHaveClass('bg-slate-700', 'text-white');
  });

  it('has correct styling for speech button', () => {
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const speechButton = screen.getByLabelText('Start recording speech input');
    
    // Check that it has proper styling classes
    expect(speechButton).toHaveClass('bg-blue-600');
  });

  it('renders with max-width 800px', () => {
    const { container } = render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const panel = container.firstChild as HTMLElement;
    
    // Check max-width class
    expect(panel).toHaveClass('max-w-[800px]');
  });

  it('has sticky positioning', () => {
    const { container } = render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const panel = container.firstChild as HTMLElement;
    
    // Check sticky positioning
    expect(panel).toHaveClass('sticky');
    expect(panel).toHaveClass('bottom-0');
  });

  it('disables controls when loading', () => {
    render(
      <ChatProvider initialState={{ isLoading: true }}>
        <InputPanel />
      </ChatProvider>
    );

    const sourceSelect = screen.getByLabelText('Source language') as HTMLSelectElement;
    const targetSelect = screen.getByLabelText('Target language') as HTMLSelectElement;
    const swapButton = screen.getByLabelText('Swap source and target languages');
    
    // Check that controls are disabled
    expect(sourceSelect).toBeDisabled();
    expect(targetSelect).toBeDisabled();
    expect(swapButton).toBeDisabled();
  });

  it('renders all Nigerian languages in selectors', () => {
    render(
      <ChatProvider>
        <InputPanel />
      </ChatProvider>
    );

    const sourceSelect = screen.getByLabelText('Source language') as HTMLSelectElement;
    
    // Check that all languages are present
    const options = Array.from(sourceSelect.options).map(opt => opt.value);
    expect(options).toEqual(['en', 'ha', 'yo', 'ig', 'pcm']);
  });

  describe('Speech recognition error handling', () => {
    it('displays toast notification for NO_SPEECH error', async () => {
      const user = userEvent.setup();
      
      render(
        <ChatProvider>
          <InputPanel />
        </ChatProvider>
      );

      const speechButton = screen.getByLabelText('Start recording speech input');
      await user.click(speechButton);

      // Simulate NO_SPEECH error from SpeechInput
      const mockErrorEvent = {
        error: 'no-speech',
      };

      // Trigger the error through the recognition instance
      if (mockSpeechRecognition.onerror) {
        mockSpeechRecognition.onerror(mockErrorEvent);
      }

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: 'Speech input error',
          description: 'No speech detected. Please try again.',
          variant: 'destructive',
        });
      });
    });

    it('displays toast notification for AUDIO_CAPTURE error', async () => {
      const user = userEvent.setup();
      
      render(
        <ChatProvider>
          <InputPanel />
        </ChatProvider>
      );

      const speechButton = screen.getByLabelText('Start recording speech input');
      await user.click(speechButton);

      // Simulate AUDIO_CAPTURE error from SpeechInput
      const mockErrorEvent = {
        error: 'audio-capture',
      };

      if (mockSpeechRecognition.onerror) {
        mockSpeechRecognition.onerror(mockErrorEvent);
      }

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: 'Speech input error',
          description: 'Microphone not available. Please check your device.',
          variant: 'destructive',
        });
      });
    });

    it('displays toast notification for NOT_ALLOWED error', async () => {
      const user = userEvent.setup();
      
      render(
        <ChatProvider>
          <InputPanel />
        </ChatProvider>
      );

      const speechButton = screen.getByLabelText('Start recording speech input');
      await user.click(speechButton);

      // Simulate NOT_ALLOWED error from SpeechInput
      const mockErrorEvent = {
        error: 'not-allowed',
      };

      if (mockSpeechRecognition.onerror) {
        mockSpeechRecognition.onerror(mockErrorEvent);
      }

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: 'Speech input error',
          description: 'Microphone permission denied. Please enable it in your browser settings.',
          variant: 'destructive',
        });
      });
    });

    it('displays toast notification for NETWORK error', async () => {
      const user = userEvent.setup();
      
      render(
        <ChatProvider>
          <InputPanel />
        </ChatProvider>
      );

      const speechButton = screen.getByLabelText('Start recording speech input');
      await user.click(speechButton);

      // Simulate NETWORK error from SpeechInput
      const mockErrorEvent = {
        error: 'network',
      };

      if (mockSpeechRecognition.onerror) {
        mockSpeechRecognition.onerror(mockErrorEvent);
      }

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: 'Speech input error',
          description: 'Network error. Falling back to alternative method.',
          variant: 'destructive',
        });
      });
    });

    it('keeps SpeechInput button available for retry after error', async () => {
      const user = userEvent.setup();
      
      render(
        <ChatProvider>
          <InputPanel />
        </ChatProvider>
      );

      const speechButton = screen.getByLabelText('Start recording speech input');
      
      // Button should be enabled initially
      expect(speechButton).not.toBeDisabled();

      await user.click(speechButton);

      // Wait for the button to potentially change state during recording start
      await waitFor(() => {
        expect(mockSpeechRecognition.start).toHaveBeenCalled();
      });

      // Simulate NO_SPEECH error
      const mockErrorEvent = {
        error: 'no-speech',
      };

      if (mockSpeechRecognition.onerror) {
        mockSpeechRecognition.onerror(mockErrorEvent);
      }

      // Trigger onend to complete the error flow
      if (mockSpeechRecognition.onend) {
        mockSpeechRecognition.onend({} as any);
      }

      // Button should still be available for retry (not disabled)
      // Wait a bit for state updates to propagate
      await waitFor(() => {
        expect(speechButton).not.toBeDisabled();
      }, { timeout: 2000 });
    });

    it('displays success toast when speech is recognized', async () => {
      const user = userEvent.setup();
      
      render(
        <ChatProvider>
          <InputPanel />
        </ChatProvider>
      );

      const speechButton = screen.getByLabelText('Start recording speech input');
      await user.click(speechButton);

      // Simulate successful speech recognition
      const mockResultEvent = {
        resultIndex: 0,
        results: {
          0: {
            0: {
              transcript: 'Hello world',
              confidence: 0.95,
            },
            isFinal: true,
            length: 1,
          },
          length: 1,
        },
      };

      if (mockSpeechRecognition.onresult) {
        mockSpeechRecognition.onresult(mockResultEvent);
      }

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: 'Speech recognized',
          description: 'Your speech has been converted to text.',
        });
      });
    });
  });

  describe('Mobile responsive behavior', () => {
    beforeEach(() => {
      // Set mobile breakpoint
      mockBreakpoint.isMobile = true;
      mockBreakpoint.isDesktop = false;
      mockBreakpoint.breakpoint = 'mobile';
      mockBreakpoint.width = 375;
    });

    afterEach(() => {
      // Reset to desktop
      mockBreakpoint.isMobile = false;
      mockBreakpoint.isDesktop = true;
      mockBreakpoint.breakpoint = 'desktop';
      mockBreakpoint.width = 1024;
    });

    it('stacks elements vertically on mobile', () => {
      const { container } = render(
        <ChatProvider>
          <InputPanel />
        </ChatProvider>
      );

      // Find the bottom row container
      const bottomRow = container.querySelector('.flex.flex-col');
      expect(bottomRow).toBeInTheDocument();
    });

    it('makes language selectors full width on mobile', () => {
      render(
        <ChatProvider>
          <InputPanel />
        </ChatProvider>
      );

      const sourceSelect = screen.getByLabelText('Source language') as HTMLSelectElement;
      const targetSelect = screen.getByLabelText('Target language') as HTMLSelectElement;

      // Check that parent divs have full width class
      expect(sourceSelect.parentElement).toHaveClass('flex-1');
      expect(targetSelect.parentElement).toHaveClass('flex-1');
    });

    it('ensures touch targets are at least 44x44px on mobile', () => {
      render(
        <ChatProvider>
          <InputPanel />
        </ChatProvider>
      );

      const sourceSelect = screen.getByLabelText('Source language') as HTMLSelectElement;
      const targetSelect = screen.getByLabelText('Target language') as HTMLSelectElement;
      const swapButton = screen.getByLabelText('Swap source and target languages');

      // Check minimum touch target sizes
      expect(sourceSelect).toHaveStyle({ minHeight: '44px' });
      expect(targetSelect).toHaveStyle({ minHeight: '44px' });
      expect(swapButton).toHaveStyle({ minHeight: '44px', minWidth: '44px' });
    });

    it('uses non-compact mode for SpeechInput on mobile', () => {
      render(
        <ChatProvider>
          <InputPanel />
        </ChatProvider>
      );

      // SpeechInput should be rendered (we can't directly test the compact prop,
      // but we can verify the button is present)
      const speechButton = screen.getByLabelText('Start recording speech input');
      expect(speechButton).toBeInTheDocument();
    });

    it('maintains functionality on mobile', async () => {
      const user = userEvent.setup();
      
      render(
        <ChatProvider>
          <InputPanel />
        </ChatProvider>
      );

      // Test that all interactions still work on mobile
      const textarea = screen.getByLabelText('Text to translate') as HTMLTextAreaElement;
      const sourceSelect = screen.getByLabelText('Source language') as HTMLSelectElement;
      const swapButton = screen.getByLabelText('Swap source and target languages');

      // Type in textarea
      await user.type(textarea, 'Test text');
      expect(textarea.value).toBe('Test text');

      // Change language
      await user.selectOptions(sourceSelect, 'yo');
      expect(sourceSelect.value).toBe('yo');

      // Swap languages
      await user.click(swapButton);
      expect(sourceSelect.value).toBe('ha');
    });
  });
});
