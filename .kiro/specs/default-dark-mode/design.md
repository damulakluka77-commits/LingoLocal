# Design Document: Default Dark Mode

## Overview

This design implements a change to the default theme preference for LingoLocal from 'system' to 'dark' mode. The change is minimal and focused on modifying the initial theme value returned when no stored preference exists in localStorage.

The current implementation uses a React hook (`useTheme`) that manages theme state, persistence, and DOM application. The hook currently defaults to 'system' theme when no preference is stored. This design changes that default to 'dark' while maintaining all existing functionality including:

- Theme persistence to localStorage
- Support for all three theme options (light, dark, system)
- System theme detection and change listening
- DOM class application for styling

This is a low-risk change that affects only the initial default value, with no impact on users who have already set a theme preference.

## Architecture

### Current Architecture

The theme management system consists of:

1. **useTheme Hook** (`src/hooks/useTheme.ts`): Core theme management logic
   - Manages theme state (light, dark, system)
   - Handles localStorage persistence
   - Listens for system theme changes
   - Applies theme classes to DOM

2. **Theme Components**:
   - `SegmentedThemeSwitch`: UI component for theme selection
   - `SettingsPage`: Contains theme selection interface

3. **Storage Layer**:
   - localStorage key: `'lingolocal-theme'`
   - Stores user's theme preference

### Design Change

The modification is isolated to the `getStoredTheme()` function within `useTheme.ts`. This function is responsible for determining the initial theme value.

**Current behavior:**
```typescript
function getStoredTheme(): Theme {
  if (typeof window === 'undefined') return 'system';
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  return 'system'; // Default fallback
}
```

**New behavior:**
```typescript
function getStoredTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  return 'dark'; // Changed default fallback
}
```

The change affects two return statements:
1. Server-side rendering fallback (when `window` is undefined)
2. Default fallback when no valid stored preference exists

## Components and Interfaces

### Modified Component

**useTheme Hook**

The hook's public interface remains unchanged:

```typescript
interface UseThemeResult {
  theme: Theme;              // Current theme preference
  resolvedTheme: 'light' | 'dark';  // Actual applied theme
  setTheme: (theme: Theme) => void; // Theme setter
}

type Theme = 'light' | 'dark' | 'system';
```

**Internal Functions:**

- `getStoredTheme()`: Modified to return 'dark' instead of 'system' as default
- `getSystemTheme()`: Unchanged - detects OS theme preference
- `applyTheme()`: Unchanged - applies theme classes to DOM

### Unchanged Components

All other components remain unchanged:
- `SegmentedThemeSwitch`: Theme selection UI
- `SettingsPage`: Settings interface
- Theme-dependent UI components

## Data Models

No data model changes are required. The existing data structures remain:

**Theme Type:**
```typescript
type Theme = 'light' | 'dark' | 'system';
```

**Storage Format:**
- Key: `'lingolocal-theme'`
- Value: `'light' | 'dark' | 'system'`
- Storage: localStorage

**Resolved Theme:**
```typescript
type ResolvedTheme = 'light' | 'dark';
```

The resolved theme is computed based on:
- If theme is 'system': use OS preference
- Otherwise: use theme value directly


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Stored preferences override default

*For any* valid theme preference stored in localStorage ('light', 'dark', or 'system'), the Theme_Manager should return that stored preference instead of the default 'dark' value.

**Validates: Requirements 1.3, 2.1**

### Property 2: Theme persistence round trip

*For any* theme value ('light', 'dark', or 'system'), when a user sets that theme, it should be persisted to localStorage and retrievable on subsequent initialization.

**Validates: Requirements 2.2**

### Property 3: All theme options are supported

*For any* theme option ('light', 'dark', or 'system'), the Theme_Manager should accept it, apply it correctly, and maintain its state.

**Validates: Requirements 2.3**

### Property 4: System theme resolution

*For any* operating system theme preference (light or dark), when the user's theme is set to 'system', the resolved theme should match the OS preference.

**Validates: Requirements 3.1**

### Property 5: System theme change reactivity

*For any* OS theme change event (light to dark or dark to light), when the user's theme is set to 'system', the resolved theme should update to match the new OS preference.

**Validates: Requirements 3.2**

## Error Handling

This feature has minimal error handling requirements as it's a simple default value change. However, the existing error handling patterns are maintained:

### Invalid Stored Values

If localStorage contains an invalid theme value (not 'light', 'dark', or 'system'), the hook falls back to the default 'dark' theme. This is handled by the validation logic in `getStoredTheme()`:

```typescript
if (stored === 'light' || stored === 'dark' || stored === 'system') {
  return stored;
}
return 'dark'; // Fallback for invalid values
```

### Server-Side Rendering

When running in a server-side rendering context (where `window` is undefined), the hook returns 'dark' as the default. This prevents runtime errors:

```typescript
if (typeof window === 'undefined') return 'dark';
```

### localStorage Unavailable

If localStorage is unavailable (blocked by browser settings or privacy mode), the hook will:
1. Still function with in-memory state
2. Default to 'dark' theme
3. Not persist changes (graceful degradation)

The existing implementation already handles this gracefully by not throwing errors when localStorage operations fail.

## Testing Strategy

### Unit Testing Approach

The testing strategy uses a combination of unit tests and property-based tests to ensure comprehensive coverage.

**Unit Tests** focus on:
- Specific examples of first-visit behavior (no stored preference → dark default)
- Edge cases like invalid stored values
- Integration with DOM (class application)
- Event listener setup and cleanup

**Property-Based Tests** focus on:
- Universal behaviors across all theme values
- Round-trip persistence
- System theme resolution across different OS preferences

### Test Modifications Required

The existing test suite in `useTheme.test.tsx` needs updates:

1. **Update default theme test:**
   ```typescript
   it('defaults to dark theme when no stored preference', () => {
     const { result } = renderHook(() => useTheme());
     expect(result.current.theme).toBe('dark');
     expect(result.current.resolvedTheme).toBe('dark');
   });
   ```

2. **Add backward compatibility test:**
   ```typescript
   it('respects existing stored preferences over new default', () => {
     // Test with each stored value
     ['light', 'dark', 'system'].forEach(storedTheme => {
       localStorageMock['lingolocal-theme'] = storedTheme;
       const { result } = renderHook(() => useTheme());
       expect(result.current.theme).toBe(storedTheme);
     });
   });
   ```

### Property-Based Testing Configuration

**Library:** We'll use `fast-check` for TypeScript property-based testing.

**Configuration:**
- Minimum 100 iterations per property test
- Each test tagged with feature name and property reference

**Property Test Examples:**

```typescript
// Property 1: Stored preferences override default
it('property: stored preferences override default', () => {
  fc.assert(
    fc.property(
      fc.constantFrom('light', 'dark', 'system'),
      (storedTheme) => {
        localStorageMock['lingolocal-theme'] = storedTheme;
        const { result } = renderHook(() => useTheme());
        expect(result.current.theme).toBe(storedTheme);
      }
    ),
    { numRuns: 100 }
  );
  // Feature: default-dark-mode, Property 1: For any valid theme preference stored in localStorage, the Theme_Manager should return that stored preference instead of the default
});

// Property 2: Theme persistence round trip
it('property: theme persistence round trip', () => {
  fc.assert(
    fc.property(
      fc.constantFrom('light', 'dark', 'system'),
      (theme) => {
        const { result } = renderHook(() => useTheme());
        act(() => result.current.setTheme(theme));
        expect(localStorage.getItem('lingolocal-theme')).toBe(theme);
        
        // Verify round trip
        const { result: result2 } = renderHook(() => useTheme());
        expect(result2.current.theme).toBe(theme);
      }
    ),
    { numRuns: 100 }
  );
  // Feature: default-dark-mode, Property 2: For any theme value, when a user sets that theme, it should be persisted to localStorage and retrievable on subsequent initialization
});
```

### Test Coverage Goals

- 100% coverage of modified code paths in `getStoredTheme()`
- All existing tests continue to pass with updated expectations
- New property-based tests validate universal behaviors
- Edge cases covered: invalid stored values, missing localStorage, SSR context

### Manual Testing Checklist

1. Clear browser localStorage and verify dark mode appears on first visit
2. Set theme to 'light', refresh, verify light mode persists
3. Set theme to 'system', verify it follows OS preference
4. Change OS theme while app is open with 'system' mode, verify app updates
5. Test in incognito/private mode (localStorage may be restricted)
6. Test with browser DevTools to simulate different OS preferences

