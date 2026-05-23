/**
 * CulturalContextCard Component
 * 
 * Displays cultural context information for phrases, proverbs, and idioms.
 * Rendered as a sibling component to the translation panels with delayed animation.
 * 
 * Features:
 * - Display phrase, literal translation, cultural meaning, usage context
 * - Responsive flex layout: column on mobile, row on desktop
 * - Visual type indicators (proverb vs taboo)
 * - Scale-in animation with 1 second delay
 * 
 * Requirements: 3.2, 3.5, 3.6, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3
 */

import { useState, useEffect } from 'react';
import { Info, BookOpen, AlertTriangle, MapPin, Shield } from 'lucide-react';
import type { CulturalContextCard as CulturalContextCardType } from '../services/api-client.service';

interface CulturalContextCardProps {
  card: CulturalContextCardType;
}

/**
 * Get icon and color based on cultural element type
 */
const getTypeIndicator = (type: CulturalContextCardType['type']) => {
  switch (type) {
    case 'PROVERB':
      return {
        icon: BookOpen,
        color: 'text-chart-3',
        bgColor: 'bg-chart-3/10',
        label: 'Proverb',
      };
    case 'IDIOM':
      return {
        icon: Info,
        color: 'text-chart-1',
        bgColor: 'bg-chart-1/10',
        label: 'Idiom',
      };
    case 'CUSTOM':
      return {
        icon: AlertTriangle,
        color: 'text-chart-5',
        bgColor: 'bg-chart-5/10',
        label: 'Cultural Custom',
      };
    default:
      return {
        icon: Info,
        color: 'text-muted-foreground',
        bgColor: 'bg-muted',
        label: 'Cultural Element',
      };
  }
};

/**
 * Main CulturalContextCard component
 * Displays cultural context as a standalone card
 */
export const CulturalContextCard: React.FC<CulturalContextCardProps> = ({ card }) => {
  const typeIndicator = getTypeIndicator(card.type);
  const Icon = typeIndicator.icon;
  
  // Animation key state to trigger re-animation on content updates
  const [animationKey, setAnimationKey] = useState(0);
  
  // Update animation key when card content changes
  useEffect(() => {
    setAnimationKey(prev => prev + 1);
  }, [card.id, card.phrase]);

  return (
    <div key={animationKey} className="space-y-4 animate-scale-in">
      {/* Taboo warnings - displayed first with high visual prominence */}
      {card.taboos && card.taboos.length > 0 && (
        <section 
          className="bg-destructive/10 border border-destructive/30 rounded-lg p-3"
          aria-labelledby="taboo-warning-heading"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <h3 id="taboo-warning-heading" className="text-base font-bold text-destructive mb-2">
                Cultural Taboo Warning
              </h3>
              <ul className="space-y-1">
                {card.taboos.map((taboo, index) => (
                  <li key={index} className="text-base text-destructive">
                    {taboo}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Responsive flex container: column on mobile, row on desktop (>= 1024px) */}
      <div className="flex-col space-y-4 lg:flex lg:flex-row lg:gap-6 lg:space-y-0">
        {/* Left column: Type indicator, phrase, and literal translation */}
        <section className="lg:flex-1 space-y-4" aria-labelledby="phrase-section-heading">
          <h3 className="sr-only" id="phrase-section-heading">Phrase Information</h3>
          
          {/* Type indicator badge with regional context and respect protocol */}
          <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Cultural context indicators">
            <div className={`p-2 rounded-lg ${typeIndicator.bgColor}`}>
              <Icon className={`h-5 w-5 ${typeIndicator.color}`} aria-hidden="true" />
            </div>
            <span className={`text-base font-semibold ${typeIndicator.color}`}>
              {typeIndicator.label}
            </span>
            
            {/* Regional context badge */}
            {card.regionalContext && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-chart-2/10 border border-chart-2/30">
                <MapPin className="h-4 w-4 text-chart-2" aria-hidden="true" />
                <span className="text-sm font-medium text-chart-2">
                  {card.regionalContext}
                </span>
              </div>
            )}
            
            {/* Respect protocol badge */}
            {card.respectProtocol && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-chart-4/10 border border-chart-4/30">
                <Shield className="h-4 w-4 text-chart-4" aria-hidden="true" />
                <span className="text-sm font-medium text-chart-4">
                  {card.respectProtocol}
                </span>
              </div>
            )}
          </div>

          {/* Phrase */}
          <div>
            <p className="text-base font-medium text-muted-foreground mb-1">Phrase</p>
            <p className="text-lg font-semibold">{card.phrase}</p>
          </div>

          {/* Literal Translation */}
          <div>
            <p className="text-base font-medium text-muted-foreground mb-1">Literal Translation</p>
            <p className="text-base">{card.literalTranslation}</p>
          </div>
        </section>

        {/* Right column: Cultural meaning and usage context */}
        <section className="lg:flex-1 space-y-4" aria-labelledby="meaning-section-heading">
          <h3 className="sr-only" id="meaning-section-heading">Cultural Meaning and Usage</h3>
          
          {/* Cultural Meaning - enhanced for proverbs */}
          <div>
            <p className="text-base font-medium text-muted-foreground mb-1">Cultural Meaning</p>
            {card.type === 'PROVERB' ? (
              <div className="border-l-4 border-chart-3 pl-3 py-1">
                <p className="text-base font-medium">{card.culturalMeaning}</p>
              </div>
            ) : (
              <p className="text-base">{card.culturalMeaning}</p>
            )}
          </div>

          {/* Usage Context */}
          <div>
            <p className="text-base font-medium text-muted-foreground mb-1">Usage Context</p>
            <p className="text-base text-muted-foreground">{card.usageContext}</p>
          </div>
        </section>
      </div>
    </div>
  );
};
