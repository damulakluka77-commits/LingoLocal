/**
 * MainChatArea Component Tests
 * 
 * Tests for the MainChatArea component structure and styling.
 * Requirements: 1.3, 4.6
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MainChatArea } from './MainChatArea';
import { ChatProvider } from '../../providers/ChatContext';
import { ModalProvider } from '../../providers/ModalContext';

// Create a test QueryClient
const createTestQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
      mutations: {
        retry: false,
      },
    },
    logger: {
      log: console.log,
      warn: console.warn,
      error: () => {},
    },
  });
};

// Helper function to render MainChatArea with required providers
const renderMainChatArea = (props = {}) => {
  const queryClient = createTestQueryClient();
  
  return render(
    <QueryClientProvider client={queryClient}>
      <ChatProvider>
        <ModalProvider>
          <MainChatArea {...props} />
        </ModalProvider>
      </ChatProvider>
    </QueryClientProvider>
  );
};

describe('MainChatArea', () => {
  it('should render with correct structure', () => {
    renderMainChatArea();
    
    const mainArea = screen.getByLabelText('Main chat area');
    expect(mainArea).toBeInTheDocument();
  });

  it('should apply flex-1 and flex-col classes', () => {
    renderMainChatArea();
    
    const mainArea = screen.getByLabelText('Main chat area');
    expect(mainArea).toHaveClass('flex-1', 'flex', 'flex-col');
  });

  it('should apply correct background color (bg-slate-950)', () => {
    renderMainChatArea();
    
    const mainArea = screen.getByLabelText('Main chat area');
    expect(mainArea).toHaveClass('bg-slate-950');
  });

  it('should display empty state by default', () => {
    renderMainChatArea();
    
    // EmptyState component should be visible
    expect(screen.getByText('Ready to Translate')).toBeInTheDocument();
  });

  it('should accept custom className prop', () => {
    renderMainChatArea({ className: 'custom-class' });
    
    const mainArea = screen.getByLabelText('Main chat area');
    expect(mainArea).toHaveClass('custom-class');
  });
});
