import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SplitViewContainerProps {
  inputPanel: ReactNode;
  resultPanel: ReactNode;
  culturalPanel?: ReactNode;
  className?: string;
}

/**
 * SplitViewContainer provides a responsive layout
 * for displaying input, result, and optionally cultural context panels
 * - 2 panels when culturalPanel is not provided (50/50 split)
 * - 3 panels when culturalPanel is provided (33/33/33 split)
 * Stacks vertically on mobile
 */
export const SplitViewContainer = ({
  inputPanel,
  resultPanel,
  culturalPanel,
  className
}: SplitViewContainerProps) => {
  return (
    <div
      className={cn(
        'flex flex-col lg:flex-row lg:items-stretch gap-4',
        className
      )}
    >
      <div className="w-full lg:flex-1">
        {inputPanel}
      </div>
      <div className="w-full lg:flex-1">
        {resultPanel}
      </div>
      {culturalPanel && (
        <div className="w-full lg:flex-1">
          {culturalPanel}
        </div>
      )}
    </div>
  );
};
