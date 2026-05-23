# Implementation Plan: Default Dark Mode

## Overview

This implementation changes the default theme preference from 'system' to 'dark' mode for first-time visitors. The change is minimal and focused on modifying the `getStoredTheme()` function in the useTheme hook. All existing functionality including theme persistence, system theme detection, and user preference storage remains unchanged.

## Tasks

- [x] 1. Update default theme value in useTheme hook
  - Modify `getStoredTheme()` function in `src/hooks/useTheme.ts`
  - Change server-side rendering fallback from 'system' to 'dark'
  - Change default fallback return value from 'system' to 'dark'
  - Verify that stored preference validation logic remains unchanged
  - _Requirements: 1.1, 1.2_

- [ ] 2. Update existing unit tests for new default behavior
  - [x] 2.1 Update default theme test in `src/hooks/useTheme.test.tsx`
    - Change expected default theme from 'system' to 'dark'
    - Change expected default resolved theme from 'light' to 'dark'
    - _Requirements: 1.1, 1.2_
  
  - [x] 2.2 Add backward compatibility test
    - Test that existing stored preferences ('light', 'dark', 'system') override the new default
    - Verify each stored value is respected over the default 'dark' value
    - _Requirements: 1.3, 2.1_

- [ ] 3. Checkpoint - Ensure all tests pass
  - Run the test suite to verify all tests pass
  - Ensure no regressions in existing functionality
  - Ask the user if questions arise

## Notes

- This is a minimal change affecting only two return statements in `getStoredTheme()`
- All existing theme functionality (persistence, system detection, DOM application) remains unchanged
- Users with existing stored preferences will see no change in behavior
- Only first-time visitors without a stored preference will see dark mode by default
