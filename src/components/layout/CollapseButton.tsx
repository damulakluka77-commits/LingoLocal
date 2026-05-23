import { ArrowBigLeftDash, ArrowBigRightDash } from 'lucide-react';

/**
 * CollapseButton component - Toggle button for sidebar collapse/expand
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.4
 * 
 * This component renders a button that toggles the sidebar between collapsed and expanded states.
 * - Displays ListIndentDecrease icon when expanded (indicating collapse action)
 * - Displays ListIndentIncrease icon when collapsed (indicating expand action)
 * - Maintains 44x44px minimum touch target size
 * - Includes hover state styling with bg-white/10
 * - Provides proper accessibility attributes (aria-label, aria-expanded)
 */

interface CollapseButtonProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

export function CollapseButton({ isCollapsed, onToggle }: CollapseButtonProps) {
  return (
    <button
      onClick={onToggle}
      className={`
        p-3 cursor-pointer rounded-md transition-colors
        text-green-700 hover:bg-white/10
        dark:text-green-600 dark:hover:bg-green-400/10
      `}
      style={{ minHeight: '44px', minWidth: '44px' }}
      aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      aria-expanded={!isCollapsed}
      type="button"
    >
      {isCollapsed ? (
        <ArrowBigRightDash size={28} strokeWidth={1}/>
      ) : (
        <ArrowBigLeftDash size={28} strokeWidth={1}/>
      )}
    </button>
  );
}
