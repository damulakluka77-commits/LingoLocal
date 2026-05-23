import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useState, useEffect } from 'react';
import { MainChatArea } from './MainChatArea';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { ChatProvider } from '../../providers/ChatContext';
import { ModalProvider } from '../../providers/ModalContext';
import { Cog, Home, Menu, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TranslationDetailsModal } from '../TranslationDetailsModal';
import type { Translation } from '../../services/api-client.service';
import { CollapseButton } from './CollapseButton';
import { SegmentedThemeSwitch } from '../SegmentedThemeSwitch';

/**
 * ChatLayout component - Two-column layout for AI chat interface
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.3, 2.4, 5.5
 * 
 * This component replaces AppLayout with a modern two-column chat interface:
 * - Fixed Sidebar (left column) containing translation history
 * - Flexible MainChatArea (right column) for translation interactions
 * 
 * Color Palette:
 * - #1b1f3b: Primary background (MainChatArea)
 * - #2b2d54: Sidebar background
 * - #4c4f94: Borders and highlights
 * 
 * Responsive Behavior:
 * - Desktop (≥768px): Two-column layout with fixed sidebar
 * - Mobile (<768px): Sidebar collapses, can be toggled
 * 
 * Navigation Changes:
 * - Removed multi-page routing (no /history or /settings routes)
 * - Single-page interface with integrated sidebar
 * 
 * Keyboard Navigation:
 * - Ctrl+/ (Cmd+/): Focus input textarea
 * - Tab: Navigate through interactive elements (Sidebar → MainChatArea → InputPanel)
 * - Escape: Close modals, clear focus
 */
export function ChatLayout() {
  const { isMobile } = useBreakpoint();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(isMobile);
  const navigate = useNavigate();

  // Desktop sidebar collapse state with sessionStorage initialization
  // Requirements: 1.6
  const [isDesktopSidebarCollapsed, setIsDesktopSidebarCollapsed] = useState<boolean>(() => {
    try {
      const stored = sessionStorage.getItem('desktopSidebarCollapsed');
      return stored ? JSON.parse(stored) : true;
    } catch (error) {
      console.warn('Failed to read sidebar state from sessionStorage:', error);
      return true; // Default to expanded
    }
  });

  // Translation Details Modal state
  const [selectedTranslation, setSelectedTranslation] = useState<Translation | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  // Persist desktop sidebar collapse state to sessionStorage
  // Requirements: 1.6
  useEffect(() => {
    try {
      sessionStorage.setItem('desktopSidebarCollapsed', JSON.stringify(isDesktopSidebarCollapsed));
    } catch (error) {
      console.warn('Failed to persist sidebar state to sessionStorage:', error);
      // Continue without persistence - state will reset on page reload
    }
  }, [isDesktopSidebarCollapsed]);

  // Enable keyboard shortcuts for the entire layout
  useKeyboardShortcuts({
    enableFocusInput: true,
    enableEscape: true,
  });

  // Handler for clicking a translation item
  // const handleTranslationClick = (translation: Translation) => {
  //   setSelectedTranslation(translation);
  //   setIsDetailsModalOpen(true);
  // };

  // Handler for closing the modal
  const handleCloseDetailsModal = () => {
    setIsDetailsModalOpen(false);
    setSelectedTranslation(null);
  };

  // Announcement text for screen readers
  // Requirements: 7.5
  const announcementText = isDesktopSidebarCollapsed ? 'Sidebar collapsed' : 'Sidebar expanded';

  return (
    <ChatProvider>
      <ModalProvider>
        {/* Aria-live announcement region for sidebar state changes */}
        {/* Requirements: 7.5 */}
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        >
          {announcementText}
        </div>

        <div
          className="md:p-10 flex gap-16 h-screen overflow-hidden"
          role="application"
          aria-label="LingoLocal Translation Application"
        >
          {/* Sidebar - Fixed width column */}
          <aside
            className={`
              border border-border backdrop-blur-sm 
              shadow-xl dark:shadow-none rounded-2xl
              bg-secondary/80 dark:bg-secondary/60
              shrink-0 transition-all duration-300 ease-in-out
              ${isMobile && isSidebarCollapsed ? 'w-0' : 
                !isMobile && isDesktopSidebarCollapsed ? 'w-24' : 'w-[320px]'}
              ${isSidebarCollapsed && isMobile ? 'overflow-hidden' : 'overflow-y-auto'}
              [scrollbar-width:none] [&::-webkit-scrollbar]:hidden
            `}
            role="complementary"
            aria-label="Sidebar"
            aria-hidden={isSidebarCollapsed && isMobile}
          >
            {/* Sidebar content - TranslationHistory integrated */}
            {!isSidebarCollapsed && (
              <div className="h-full md:py-16 flex flex-col justify-between gap-8">
                {/* Collapse button and Search history button */}
                <div className={`w-full space-y-6 flex flex-col`}>
                  <div className={`flex items-center ${isDesktopSidebarCollapsed ? 'flex-col' : ''} px-4`}>
                    <h1 className={`${isDesktopSidebarCollapsed && 'hidden'} text-3xl font-black tracking-widest leading-relaxed`}>LingoLocal</h1>
                    {isDesktopSidebarCollapsed && <img src={'/lingo.png'} alt={'image'} className={`mb-16`} />}
                  </div>
                  {isDesktopSidebarCollapsed && <SegmentedThemeSwitch 
                    orientation={'vertical'}
                    className={`self-center`}
                    aria-label="Switch theme"
                  />}
                  <div className={`p-4 flex ${isDesktopSidebarCollapsed ? 'flex-col gap-2' : 'flex-row justify-between items-center'}`}>
                    <CollapseButton 
                      isCollapsed={isDesktopSidebarCollapsed}
                      onToggle={() => setIsDesktopSidebarCollapsed(!isDesktopSidebarCollapsed)}
                    />
                    <button
                      onClick={() => navigate('/search-history')}
                      className={`
                        cursor-pointer p-3 rounded-md transition-colors
                        text-slate-600 hover:bg-white/10
                      `}
                      style={{ minHeight: '44px', minWidth: '44px' }}
                      aria-label="Search translation history"
                    >
                      <Search size={24} strokeWidth={1}/>
                    </button>
                  </div>
                </div>

                {/* TranslationHistory component - preserves existing functionality */}
                {/* <div className="p-4">
                  <TranslationHistory
                    limitToRecent={7}
                    simplified={true}
                    onTranslationClick={handleTranslationClick}
                    isCollapsed={isDesktopSidebarCollapsed}
                  />
                </div> */}

                <div className='p-4'>
                  <button 
                    type='button' 
                    className={`
                      w-full flex ${isDesktopSidebarCollapsed ? 'justify-center' : 'justify-start'} 
                      gap-2 items-center cursor-pointer p-3 rounded-md
                    `}
                    onClick={() => navigate('/settings')}
                    aria-label="Settings"
                  >
                    {!isDesktopSidebarCollapsed && (
                      <span className='dark:text-white md:text-xl tracking-wider'>Settings</span>
                    )}
                    <Cog size={28} strokeWidth={1}/>
                  </button>
                  <button 
                    type='button' 
                    className={`
                      w-full flex ${isDesktopSidebarCollapsed ? 'justify-center' : 'justify-start'} 
                      gap-2 items-center cursor-pointer p-3 rounded-md
                    `}
                    onClick={() => navigate('/')}
                    aria-label="Go to homepage"
                  >
                    {!isDesktopSidebarCollapsed && (
                      <span className='dark:text-white md:text-xl tracking-wider'>Home page</span>
                    )}
                    <Home size={28} strokeWidth={1}/>
                  </button>
                </div>
              </div>
            )}
          </aside>

          {/* MainChatArea - Flexible column */}
          <main
            className={`
              bg-secondary/80 dark:bg-secondary/60
              flex-1 flex flex-col overflow-hidden
              border border-border rounded-2xl
              shadow-xl dark:shadow-none
            `}
            role="main"
            aria-label="Main chat area"
          >
            {/* Mobile sidebar toggle button - minimum 44x44px touch target */}
            {isMobile && (
              <button
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className="p-3 text-white/90 hover:text-white transition-colors"
                style={{ minHeight: '44px', minWidth: '44px' }}
                aria-label={isSidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
                aria-expanded={!isSidebarCollapsed}
              >
                <Menu />
              </button>
            )}

            {/* Main content area - contains ChatScrollRegion and InputPanel */}
            <MainChatArea />
          </main>
        </div>

        {/* Translation Details Modal */}
        <TranslationDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={handleCloseDetailsModal}
          translation={selectedTranslation}
        />
      </ModalProvider>
    </ChatProvider>
  );
}
