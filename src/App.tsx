import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ChatLayout } from './components/layout/ChatLayout';
import { SearchHistoryPage } from './pages/SearchHistoryPage';
import { SettingsPanel } from './components/layout/SettingsPanel';
import { LandingPage } from './pages/LandingPage';

/**
 * Main App component with routing and error boundary
 * Requirements: 2.3, 2.4
 * 
 * This component sets up the core application structure:
 * - React Router for client-side navigation
 * - Global error boundary for graceful error handling
 * - Single-page chat interface with integrated sidebar
 * 
 * Provider hierarchy (configured in main.tsx):
 * 1. AuthProvider - AWS Cognito authentication context
 * 2. QueryProvider - TanStack Query with offline persistence
 * 3. ErrorBoundary - catches React errors globally
 * 4. BrowserRouter - enables routing
 * 5. Routes - defines application routes
 * 
 * Route structure:
 * - / - Single-page chat interface (ChatLayout)
 * - /search-history - Dedicated search history page (SearchHistoryPage)
 * 
 * The ChatLayout component provides:
 * - Two-column layout (Sidebar + MainChatArea)
 * - Integrated translation history in Sidebar
 * - Integrated settings panel in Sidebar
 * - Chat-style translation interface in MainChatArea
 * - Responsive layout for mobile and desktop
 * 
 * Previous multi-page navigation (HistoryPage, SettingsPage) has been
 * consolidated into the single-page interface for improved UX.
 */
function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path='/' element={<LandingPage />}/>
          <Route path="/chat" element={<ChatLayout />} />
          <Route path="/search-history" element={<SearchHistoryPage />} />
          <Route path="/settings" element={<SettingsPanel />}/>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
