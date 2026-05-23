import { Link, Outlet, useLocation } from 'react-router-dom';
import { Languages, History, Settings } from 'lucide-react';
import { SegmentedThemeSwitch } from '../SegmentedThemeSwitch';

/**
 * Main application layout with navigation
 * Requirements: 6.7, 7.1, 7.2
 */
export function AppLayout() {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Translate', icon: Languages },
    { path: '/history', label: 'History', icon: History },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Offline status banner */}

      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/lingo.png" alt="LingoLocal" className="hidden md:block h-24 w-[9.5rem] object-contain mix-blend-multiply dark:mix-blend-screen" />
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">LingoLocal</h1>
          </div>
          
          <SegmentedThemeSwitch />
        </div>
      </header>

      {/* Navigation */}
      <nav className="border-b border-border bg-card">
        <div className="mx-auto px-4 md:px-16">
          <ul className="flex gap-1">
            {navItems.map(({ path, label, icon: Icon }) => {
              const isActive = location.pathname === path;
              return (
                <li key={path}>
                  <Link
                    to={path}
                    aria-label={label}
                    className={`
                      flex items-center gap-2 px-4 py-3 text-base font-medium transition-colors
                      min-h-[44px] min-w-[44px]
                      ${
                        isActive
                          ? 'text-primary border-b-2 border-primary'
                          : 'text-muted-foreground hover:text-foreground'
                      }
                    `}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
