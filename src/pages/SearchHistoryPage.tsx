import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { TranslationHistory } from '../components/TranslationHistory';
import { TranslationDetailsModal } from '../components/TranslationDetailsModal';
import type { Translation } from '../services/api-client.service';

/**
 * SearchHistoryPage component
 * Requirements: 4.2, 4.3, 4.4, 4.5, 10.3
 * 
 * Dedicated page for searching through full translation history.
 * Provides a full-screen interface with:
 * - Header with back button navigation
 * - Full translation history without 7-item limit
 * - Search input and filters (inherited from TranslationHistory)
 * - Translation details modal for viewing complete translation information
 */
export function SearchHistoryPage() {
  const navigate = useNavigate();
  const [selectedTranslation, setSelectedTranslation] = useState<Translation | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const handleTranslationClick = (translation: Translation) => {
    setSelectedTranslation(translation);
    setIsDetailsModalOpen(true);
  };
  

  const handleCloseDetailsModal = () => {
    setIsDetailsModalOpen(false);
    setSelectedTranslation(null);
  };

  return (
    <div className="h-screen flex flex-col p-8 gap-5" id='search'>
      {/* Header with back button */}
      <header className="p-4 bg-secondary/20 shadow-lg rounded-xl">
        <button
          onClick={() => navigate('/chat')}
          className="flex items-center gap-2 transition-colors cursor-pointer"
          aria-label="Back to chat"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Back to Chat</span>
        </button>
      </header>

      {/* Full translation history with search */}
      <main className={`flex-1 overflow-y-auto p-8 bg-secondary/20 shadow-xl`}>
        <TranslationHistory onTranslationClick={handleTranslationClick} />
      </main>

      {/* Translation Details Modal */}
      <TranslationDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={handleCloseDetailsModal}
        translation={selectedTranslation}
      />
    </div>
  );
}
