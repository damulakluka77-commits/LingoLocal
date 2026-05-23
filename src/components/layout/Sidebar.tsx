import { ReactNode } from 'react';

/**
 * Sidebar component - Fixed left column containing translation history
 * Requirements: 2.1, 2.2, 2.5, 5.5
 * 
 * This component provides:
 * - Fixed width container (280px)
 * - Consistent styling with Tailwind colors
 * - Scrollable content area
 * - Collapse/expand state for mobile
 * - Keyboard accessible navigation
 * 
 * Color Palette:
 * - Uses standard Tailwind colors (slate-800, slate-700, etc.)
 * 
 * Keyboard Navigation:
 * - Tab: Navigate through history items
 * - All interactive elements are keyboard accessible
 */

export interface SidebarProps {
  /**
   * Whether the sidebar is collapsed (typically on mobile)
   */
  isCollapsed?: boolean;
  
  /**
   * Callback to toggle collapse state
   */
  onToggleCollapse?: () => void;
  
  /**
   * Child components to render in the sidebar
   */
  children?: ReactNode;
}

export function Sidebar({ isCollapsed = false, children }: SidebarProps) {
  return (
    <aside
      className={`
        flex-shrink-0 transition-all duration-300 ease-in-out
        ${isCollapsed ? 'w-0' : 'w-[280px]'}
        ${isCollapsed ? 'overflow-hidden' : 'overflow-y-auto'}
        ${isCollapsed ? '' : 'bg-slate-800 border-r border-slate-700'}
      `}
      role="navigation"
      aria-label="Translation history"
      aria-hidden={isCollapsed}
      // Tab index -1 to allow programmatic focus but not in tab order
      tabIndex={-1}
    >
      {!isCollapsed && (
        <div className="flex flex-col h-full">
          {children}
        </div>
      )}
    </aside>
  );
}
