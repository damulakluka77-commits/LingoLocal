# Requirements Document

## Introduction

This feature changes the default theme preference for LingoLocal from 'system' (which follows OS preference) to 'dark' mode. When users first visit the application without any stored theme preference, they will see dark mode by default. Users can still manually change their theme preference to light or system mode through the settings.

## Glossary

- **Theme_Manager**: The useTheme hook that manages theme state and persistence
- **Theme_Preference**: The user's selected theme setting (light, dark, or system)
- **Resolved_Theme**: The actual theme applied to the UI (either light or dark)
- **Storage_Key**: The localStorage key 'lingolocal-theme' used to persist theme preference
- **First_Visit**: When no theme preference exists in localStorage

## Requirements

### Requirement 1: Default Dark Mode on First Visit

**User Story:** As a new user, I want to see dark mode by default when I first visit LingoLocal, so that I have a modern, eye-friendly interface without needing to configure settings.

#### Acceptance Criteria

1. WHEN a user visits the application for the first time, THE Theme_Manager SHALL return 'dark' as the default Theme_Preference
2. WHEN no value exists in localStorage for the Storage_Key, THE Theme_Manager SHALL apply dark mode as the Resolved_Theme
3. THE Theme_Manager SHALL maintain backward compatibility with existing stored preferences

### Requirement 2: Preserve User Theme Preferences

**User Story:** As a returning user, I want my previously selected theme preference to be remembered, so that my choice is respected across sessions.

#### Acceptance Criteria

1. WHEN a Theme_Preference exists in localStorage, THE Theme_Manager SHALL use the stored preference instead of the default
2. WHEN a user changes their Theme_Preference, THE Theme_Manager SHALL persist the new preference to localStorage
3. THE Theme_Manager SHALL support all three theme options: light, dark, and system

### Requirement 3: System Theme Option Remains Available

**User Story:** As a user who prefers OS-level theme control, I want to still be able to select 'system' theme mode, so that LingoLocal follows my operating system's theme preference.

#### Acceptance Criteria

1. WHERE the user selects 'system' as their Theme_Preference, THE Theme_Manager SHALL detect and apply the operating system's theme preference
2. WHEN the operating system theme changes, THE Theme_Manager SHALL update the Resolved_Theme accordingly
3. THE Theme_Manager SHALL continue to listen for system theme changes when 'system' mode is selected
