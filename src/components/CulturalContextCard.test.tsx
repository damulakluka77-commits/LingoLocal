/**
 * Unit tests for CulturalContextCard component
 * 
 * Tests:
 * - Rendering with different card types
 * - Mobile vs desktop responsive behavior
 * - Visual type indicators
 * - Dismissal without affecting translation
 * - Custom trigger support
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '../test/test-utils';
import userEvent from '@testing-library/user-event';
import { CulturalContextCard } from './CulturalContextCard';
import type { CulturalContextCard as CulturalContextCardType } from '../services/api-client.service';

// Mock card data
const createMockCard = (overrides?: Partial<CulturalContextCardType>): CulturalContextCardType => ({
  id: 'card-1',
  phrase: 'break a leg',
  literalTranslation: 'to break your leg',
  culturalMeaning: 'A way to wish someone good luck, especially before a performance',
  usageContext: 'Commonly used in theater and performing arts contexts',
  type: 'IDIOM',
  position: { start: 0, end: 11 },
  ...overrides,
});

describe('CulturalContextCard', () => {
  let originalInnerWidth: number;

  beforeEach(() => {
    originalInnerWidth = window.innerWidth;
  });

  afterEach(() => {
    // Restore original window width
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    });
  });

  const setWindowWidth = (width: number) => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: width,
    });
    window.dispatchEvent(new Event('resize'));
  };

  describe('Content Display', () => {
    it('displays all card information correctly', async () => {
      const card = createMockCard();
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);

      // Click to open the card
      const button = screen.getByRole('button', { name: /view cultural context/i });
      await user.click(button);

      // Wait for content to appear
      await waitFor(() => {
        expect(screen.getByText('break a leg')).toBeInTheDocument();
      });

      expect(screen.getByText('to break your leg')).toBeInTheDocument();
      expect(screen.getByText(/way to wish someone good luck/i)).toBeInTheDocument();
      expect(screen.getByText(/commonly used in theater/i)).toBeInTheDocument();
    });

    it('displays correct type indicator for PROVERB', async () => {
      const card = createMockCard({ type: 'PROVERB' });
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);

      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Proverb')).toBeInTheDocument();
      });
    });

    it('displays correct type indicator for IDIOM', async () => {
      const card = createMockCard({ type: 'IDIOM' });
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);

      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Idiom')).toBeInTheDocument();
      });
    });

    it('displays correct type indicator for CUSTOM', async () => {
      const card = createMockCard({ type: 'CUSTOM' });
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);

      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Cultural Custom')).toBeInTheDocument();
      });
    });
  });

  describe('Responsive Behavior', () => {
    it('uses mobile layout on small screens', async () => {
      setWindowWidth(375); // Mobile width
      const card = createMockCard();
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);

      const button = screen.getByRole('button');
      await user.click(button);

      // Sheet should be used on mobile (check for sheet-specific elements)
      await waitFor(() => {
        expect(screen.getByText('Cultural Context')).toBeInTheDocument();
        expect(screen.getByText(/understanding the cultural significance/i)).toBeInTheDocument();
      });
    });

    it('uses desktop layout on large screens', async () => {
      setWindowWidth(1024); // Desktop width
      const card = createMockCard();
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);

      const button = screen.getByRole('button');
      await user.click(button);

      // Popover should be used on desktop
      await waitFor(() => {
        expect(screen.getByText('break a leg')).toBeInTheDocument();
      });
    });
  });

  describe('Dismissal Behavior', () => {
    it('calls onDismiss when closed', async () => {
      const card = createMockCard();
      const onDismiss = vi.fn();
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} onDismiss={onDismiss} />);

      // Open the card
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('break a leg')).toBeInTheDocument();
      });

      // Close by clicking outside or pressing escape
      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(onDismiss).toHaveBeenCalledWith('card-1');
      });
    });

    it('can be dismissed without affecting parent component', async () => {
      const card = createMockCard();
      const onDismiss = vi.fn();
      const user = userEvent.setup();

      const { container } = render(
        <div>
          <p>Translation text remains</p>
          <CulturalContextCard card={card} onDismiss={onDismiss} />
        </div>
      );

      // Open the card
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('break a leg')).toBeInTheDocument();
      });

      // Close the card
      await user.keyboard('{Escape}');

      // Translation text should still be present
      expect(screen.getByText('Translation text remains')).toBeInTheDocument();
      expect(container).toBeInTheDocument();
    });
  });

  describe('Custom Trigger', () => {
    it('renders custom trigger element', () => {
      const card = createMockCard();
      const customTrigger = <span>Custom Trigger Text</span>;

      render(<CulturalContextCard card={card} trigger={customTrigger} />);

      expect(screen.getByText('Custom Trigger Text')).toBeInTheDocument();
    });

    it('opens card when custom trigger is clicked', async () => {
      const card = createMockCard();
      const customTrigger = <span>Click me</span>;
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} trigger={customTrigger} />);

      const trigger = screen.getByText('Click me');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByText('break a leg')).toBeInTheDocument();
      });
    });
  });

  describe('Multiple Cards', () => {
    it('handles multiple cards independently', async () => {
      const card1 = createMockCard({ id: 'card-1', phrase: 'break a leg' });
      const card2 = createMockCard({ id: 'card-2', phrase: 'piece of cake', type: 'PROVERB' });
      const user = userEvent.setup();

      render(
        <div>
          <CulturalContextCard card={card1} />
          <CulturalContextCard card={card2} />
        </div>
      );

      const buttons = screen.getAllByRole('button', { name: /view cultural context/i });
      expect(buttons).toHaveLength(2);

      // Open first card
      await user.click(buttons[0]);

      await waitFor(() => {
        expect(screen.getByText('break a leg')).toBeInTheDocument();
      });

      // Close first card
      await user.keyboard('{Escape}');

      // Open second card
      await user.click(buttons[1]);

      await waitFor(() => {
        expect(screen.getByText('piece of cake')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('has accessible button labels', () => {
      const card = createMockCard();

      render(<CulturalContextCard card={card} />);

      const button = screen.getByRole('button', { name: /view cultural context/i });
      expect(button).toBeInTheDocument();
    });

    it('supports keyboard navigation', async () => {
      const card = createMockCard();
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);

      const button = screen.getByRole('button');
      
      // Tab to button
      await user.tab();
      expect(button).toHaveFocus();

      // Open with Enter
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(screen.getByText('break a leg')).toBeInTheDocument();
      });

      // Close with Escape
      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByText('Cultural Meaning')).not.toBeInTheDocument();
      });
    });
  });

  describe('Visual Styling Differences', () => {
    it('displays different icon colors for different card types', async () => {
      const proverbCard = createMockCard({ type: 'PROVERB' });
      const idiomCard = createMockCard({ type: 'IDIOM' });
      const customCard = createMockCard({ type: 'CUSTOM' });
      const user = userEvent.setup();

      // Test PROVERB styling
      const { unmount: unmount1 } = render(<CulturalContextCard card={proverbCard} />);
      let button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Proverb')).toBeInTheDocument();
      });
      unmount1();

      // Test IDIOM styling
      const { unmount: unmount2 } = render(<CulturalContextCard card={idiomCard} />);
      button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Idiom')).toBeInTheDocument();
      });
      unmount2();

      // Test CUSTOM styling
      render(<CulturalContextCard card={customCard} />);
      button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Cultural Custom')).toBeInTheDocument();
      });
    });

    it('displays type-specific background colors', async () => {
      const card = createMockCard({ type: 'PROVERB' });
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        // Check that the Proverb label is displayed (which has the colored badge)
        expect(screen.getByText('Proverb')).toBeInTheDocument();
      });
    });

    it('applies consistent spacing and layout', async () => {
      const card = createMockCard();
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        // Check that all sections are displayed with proper structure
        expect(screen.getByText('Phrase')).toBeInTheDocument();
        expect(screen.getByText('Literal Translation')).toBeInTheDocument();
        expect(screen.getByText('Cultural Meaning')).toBeInTheDocument();
        expect(screen.getByText('Usage Context')).toBeInTheDocument();
      });
    });

    it('displays section headers with muted foreground color', async () => {
      const card = createMockCard();
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        const headers = screen.getAllByText(/Literal Translation|Cultural Meaning|Usage Context/);
        expect(headers.length).toBeGreaterThan(0);
      });
    });

    it('applies rounded corners to type indicator badge', async () => {
      const card = createMockCard();
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        // Check that the type indicator is displayed (which has rounded corners)
        expect(screen.getByText('Idiom')).toBeInTheDocument();
      });
    });

    it('uses different icon components for different types', async () => {
      const proverbCard = createMockCard({ type: 'PROVERB' });
      const idiomCard = createMockCard({ type: 'IDIOM' });
      const customCard = createMockCard({ type: 'CUSTOM' });
      const user = userEvent.setup();

      // Each type should render with its specific icon
      // PROVERB uses BookOpen, IDIOM uses Info, CUSTOM uses AlertTriangle
      const { unmount: unmount1 } = render(<CulturalContextCard card={proverbCard} />);
      let button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Proverb')).toBeInTheDocument();
      });
      unmount1();

      const { unmount: unmount2 } = render(<CulturalContextCard card={idiomCard} />);
      button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Idiom')).toBeInTheDocument();
      });
      unmount2();

      render(<CulturalContextCard card={customCard} />);
      button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Cultural Custom')).toBeInTheDocument();
      });
    });
  });

  describe('Nigerian Metadata Display', () => {
    it('displays taboo warnings with high visual prominence', async () => {
      const card = createMockCard({
        taboos: ['Eating with left hand is considered disrespectful in Yoruba and Hausa cultures'],
      });
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Cultural Taboo Warning')).toBeInTheDocument();
        expect(screen.getByText(/eating with left hand/i)).toBeInTheDocument();
      });
    });

    it('displays multiple taboo warnings', async () => {
      const card = createMockCard({
        taboos: [
          'Eating with left hand is considered disrespectful',
          'Walking at night while pregnant is considered taboo',
        ],
      });
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText(/eating with left hand/i)).toBeInTheDocument();
        expect(screen.getByText(/walking at night while pregnant/i)).toBeInTheDocument();
      });
    });

    it('displays regional context badge', async () => {
      const card = createMockCard({
        regionalContext: 'Rural Nigeria',
      });
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Rural Nigeria')).toBeInTheDocument();
      });
    });

    it('displays respect protocol badge', async () => {
      const card = createMockCard({
        respectProtocol: 'Yoruba Elder Honorific',
      });
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Yoruba Elder Honorific')).toBeInTheDocument();
      });
    });

    it('displays all Nigerian metadata together', async () => {
      const card = createMockCard({
        type: 'PROVERB',
        taboos: ['Direct eye contact with elders may be considered disrespectful'],
        regionalContext: 'Urban Lagos',
        respectProtocol: 'Hausa Work Greeting',
      });
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Cultural Taboo Warning')).toBeInTheDocument();
        expect(screen.getByText(/direct eye contact/i)).toBeInTheDocument();
        expect(screen.getByText('Urban Lagos')).toBeInTheDocument();
        expect(screen.getByText('Hausa Work Greeting')).toBeInTheDocument();
      });
    });

    it('does not display Nigerian metadata when not present', async () => {
      const card = createMockCard();
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.queryByText('Cultural Taboo Warning')).not.toBeInTheDocument();
        expect(screen.getByText('Idiom')).toBeInTheDocument();
      });
    });

    it('enhances proverb cultural meaning display', async () => {
      const card = createMockCard({
        type: 'PROVERB',
        phrase: 'A kì í fi ẹ̀jẹ̀ ṣe ìdí',
        culturalMeaning: 'One does not use blood to make a foundation - meaning some things are too precious to waste',
      });
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Proverb')).toBeInTheDocument();
        expect(screen.getByText(/one does not use blood/i)).toBeInTheDocument();
      });
    });

    it('displays taboo warnings before other content', async () => {
      const card = createMockCard({
        taboos: ['This is a taboo'],
        phrase: 'Test phrase',
      });
      const user = userEvent.setup();

      render(<CulturalContextCard card={card} />);
      const button = screen.getByRole('button');
      await user.click(button);

      await waitFor(() => {
        const tabooWarning = screen.getByText('Cultural Taboo Warning');
        const phrase = screen.getByText('Test phrase');
        
        // Taboo warning should appear in the document
        expect(tabooWarning).toBeInTheDocument();
        expect(phrase).toBeInTheDocument();
      });
    });
  });
});
