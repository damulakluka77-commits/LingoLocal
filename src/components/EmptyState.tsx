/**
 * EmptyState Component
 * 
 * Displays a centered message when no translation is available.
 * Used for initial page load and when input text is cleared.
 * 
 * Features:
 * - Centered content with Languages icon
 * - "Ready to Translate" heading
 * - Instructional text for user guidance
 * - Minimum height of 400px to match TranslationCard
 * 
 * Requirements: 6.1, 6.2, 6.3
 */

import { Languages } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTypewriter } from '@/hooks/useTypewriter';

export const EmptyState = () => {
  const typewriterText = useTypewriter('Use text or speech input to see your translation', 50, 1500);

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.5, ease: [0, 0.71, 0.2, 1.01] }}
      >
        <Languages size={32 * 4} strokeWidth={1}/>
        <h3 className={`tracking-wide font-mono text-3xl`}>Ready to translate</h3>
        <p>{typewriterText}<span className="animate-pulse">|</span></p>
      </motion.div>
    </>
  )
};
