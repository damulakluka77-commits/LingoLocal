import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';
import { useState } from 'react';

/**
 * Props for the SegmentedThemeSwitch component
 */
interface SegmentedThemeSwitchProps {
  className?: string;
  orientation: 'horizontal' | 'vertical';
}

/**
 * Theme option type
 */
type ThemeOption = 'light' | 'dark' | 'system';

/**
 * Theme button configuration
 */
interface ThemeButton {
  value: ThemeOption;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * SegmentedThemeSwitch component
 * A segmented control for switching between light, dark, and system themes
 * Features circular buttons with polymorphism effects and icon animations
 */
export function SegmentedThemeSwitch({ className, orientation }: SegmentedThemeSwitchProps) {
  const { theme, setTheme } = useTheme();
  const [announcement, setAnnouncement] = useState<string>('');

  // Theme options with icons
  const options: ThemeButton[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  // Handle theme change and announce to screen readers
  const handleThemeChange = (newTheme: ThemeOption) => {
    setTheme(newTheme);
    const label = options.find((opt) => opt.value === newTheme)?.label || newTheme;
    setAnnouncement(`${label} theme activated`);
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = options.findIndex((opt) => opt.value === theme);
    let newIndex = currentIndex;

    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        newIndex = currentIndex > 0 ? currentIndex - 1 : options.length - 1;
        handleThemeChange(options[newIndex].value);
        break;
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        newIndex = currentIndex < options.length - 1 ? currentIndex + 1 : 0;
        handleThemeChange(options[newIndex].value);
        break;
      case 'Home':
        e.preventDefault();
        handleThemeChange(options[0].value);
        break;
      case 'End':
        e.preventDefault();
        handleThemeChange(options[options.length - 1].value);
        break;
    }
  };

  return (
    <>
      <div
        className={cn(`
          ${orientation === 'vertical' ? 'flex flex-col items-center justify-center' : 'inline-flex'} gap-4`, 
          className
        )}
        role="radiogroup"
        aria-label="Theme selection"
        onKeyDown={handleKeyDown}
      >
        {/* Theme buttons - each in its own container */}
        {options.map(({ value, label, icon: Icon }) => (
          <div key={value} className="flex items-center justify-center">
            <button
              onClick={() => handleThemeChange(value)}
              className={cn(
                // Circular button shape
                'flex items-center justify-center rounded-full p-3',
                // Polymorphism effects - inset for unselected, outset for selected
                'transition-all duration-300',
                // Active state styling with outset effect (raised)
                theme === value
                  ? 'bg-primary text-primary-foreground shadow-[0_4px_8px_rgba(0,0,0,0.15),0_2px_4px_rgba(0,0,0,0.1)] scale-110 hover:shadow-[0_6px_12px_rgba(0,0,0,0.2),0_3px_6px_rgba(0,0,0,0.15)]'
                  : 'bg-muted text-muted-foreground shadow-[inset_0_2px_4px_rgba(0,0,0,0.1),inset_0_1px_2px_rgba(0,0,0,0.06)] hover:shadow-[inset_0_3px_6px_rgba(0,0,0,0.12),inset_0_1px_3px_rgba(0,0,0,0.08)]',
                // Scale transforms for interaction feedback
                'hover:scale-105 active:scale-95',
                // Focus state
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                // Minimum touch target size
                'min-h-[44px] min-w-[44px]'
              )}
              role="radio"
              aria-checked={theme === value}
              aria-label={`${label} theme`}
              type="button"
              tabIndex={theme === value ? 0 : -1}
            >
              {/* Icon with animation on active state */}
              <Icon
                className={cn(
                  'h-5 w-5 transition-transform duration-300',
                  // Icon animation: rotate and scale on active state
                  theme === value && 'rotate-12 scale-110'
                )}
                aria-hidden="true"
              />
            </button>
          </div>
        ))}
      </div>

      {/* ARIA live region for theme change announcements */}
      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </div>
    </>
  );
}

export type { SegmentedThemeSwitchProps, ThemeOption, ThemeButton };
