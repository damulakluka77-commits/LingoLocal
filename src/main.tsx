import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './App.css'
import App from './App.tsx'
import { AuthProvider } from './providers/AuthProvider'
import { QueryProvider } from './providers/QueryProvider'
import { registerSW } from 'virtual:pwa-register'

/**
 * Application entry point
 * Requirements: 6.1, 6.2, 10.7, 12.4
 * 
 * This file bootstraps the LingoLocal application with:
 * - Service worker registration for PWA offline support
 * - Provider hierarchy for authentication and data management
 * - React strict mode for development checks
 */

// Register service worker with auto-update
// Requirements: 6.1, 6.2 - PWA with service worker support
const updateSW = registerSW({
  onNeedRefresh() {
    if (confirm('New content available. Reload to update?')) {
      updateSW(true)
    }
  },
  onOfflineReady() {
    console.log('App ready to work offline')
  },
})

/**
 * Provider hierarchy (outer to inner):
 * 
 * 1. StrictMode - React development checks and warnings
 * 
 * 2. AuthProvider - AWS Cognito authentication context (Requirement 12.4)
 *    - Manages user authentication state
 *    - Provides login/logout functionality
 *    - Handles auth token retrieval
 *    - Clears sensitive data on logout (Requirement 12.6)
 * 
 * 3. QueryProvider - TanStack Query with persistence (Requirement 10.7)
 *    - Client-side caching and request deduplication
 *    - Offline-first data persistence to localStorage
 *    - Automatic background refetching
 *    - Optimistic updates and cache management
 * 
 * 4. App - Main application component
 *    - React Router for navigation
 *    - Global error boundary
 *    - Route definitions and layout
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <QueryProvider>
        <App />
      </QueryProvider>
    </AuthProvider>
  </StrictMode>,
)
