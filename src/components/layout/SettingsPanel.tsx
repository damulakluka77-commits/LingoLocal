import { useState } from 'react';
import { Trash2, MessageSquare, ChevronDown, ChevronUp, Settings, ArrowLeft } from 'lucide-react';
import { Button } from '../ui/button';
import { SegmentedThemeSwitch } from '../SegmentedThemeSwitch';
import { useLogout } from '@/hooks/useLogout';
import { useQueryClient } from '@tanstack/react-query';
import { offlineCacheService } from '@/services/offline-cache.service';
import { useNavigate } from 'react-router-dom';
import { motion } from "framer-motion";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../ui/alert-dialog';
import { toast } from 'sonner';
import { Toaster } from '../ui/sonner';

/**
 * SettingsPanel component - Settings interface integrated into Sidebar
 * Requirements: 2.2, 8.2, 8.4
 * 
 * This component provides:
 * - Theme toggle using SegmentedThemeSwitch
 * - Data management options (clear cache, clear all data)
 * - Feedback link
 * - Collapse/expand behavior
 * - Sticky positioning at bottom of Sidebar
 * 
 * Color Palette:
 * - Uses standard Tailwind colors (slate-800, slate-700, etc.)
 */

export interface SettingsPanelProps {
  /**
   * Whether the settings panel is expanded
   */
  isExpanded?: boolean;
  
  /**
   * Callback to toggle expand state
   */
  onToggle?: () => void;
}

export function SettingsPanel({ isExpanded: controlledExpanded, onToggle }: SettingsPanelProps) {
  const [internalExpanded, setInternalExpanded] = useState(true);
  const { logout } = useLogout();
  const queryClient = useQueryClient();
  const [isClearing, setIsClearing] = useState(false);

  // Use controlled state if provided, otherwise use internal state
  const isExpanded = controlledExpanded !== undefined ? controlledExpanded : internalExpanded;
  const handleToggle = onToggle || (() => setInternalExpanded(!internalExpanded));

  const handleClearAllData = async () => {
    setIsClearing(true);
    try {
      await logout();
      toast.success('Logged out and data cleared.',{
        description: 'You have been logged out and all local data has been cleared.',
        duration: 1000,
      });
    } catch (error) {
      console.error('Error clearing data:', error);
      toast.error('Error',{
        description: 'Failed to clear data. Please try again.',
        duration: 1000,
      });
    } finally {
      setIsClearing(false);
    }
  };

  const handleClearCache = async () => {
    setIsClearing(true);
    try {
      await offlineCacheService.clearAll();
      queryClient.clear();
      toast.success('Cache cleared.',{
        description: 'Local cache has been cleared successfully.',
        duration: 1000,
      });
    } catch (error) {
      console.error('Error clearing cache:', error);
      toast.error('Error',{
        description: 'Failed to clear cache. Try again later.',
        duration: 1000,
      });
    } finally {
      setIsClearing(false);
    }
  };

  const handleFeedbackClick = () => {
    window.open('mailto:feedback@lingolocal.app?subject=LingoLocal Feedback', '_blank');
  };

  const navigate = useNavigate();

  return (
    <div className={`max-h-screen h-screen flex flex-col p-5 md:px-10 md:pt-10 md:pb-16`} role='region' aria-label='Application Setting'>
      {/* toast element */}
      <Toaster position='bottom-right' richColors/>

      {/* Settings navigation */}
      <div className={`border border-border shadow-lg py-2 px-8 rounded-2xl flex justify-between items-center`}>
        <h1 className={`text-2xl font-light text-black dark:text-slate-100`}>Settings</h1>
        <button 
          type='button'
          onClick={handleToggle}
          className={`
            text-slate-800 hover:text-slate-600
            dark:text-slate-400 hover:dark:text-white 
            flex items-center gap-2 cursor-pointer
          `}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Collapse settings panel' : 'Expand settings panel'}
          aria-controls='settings-panel-content'
        >
          <Settings size={24} strokeWidth={1.1}/>
          {isExpanded ? (
            <ChevronUp size={24} strokeWidth={1} aria-hidden="true" />
          ) : (
            <ChevronDown size={24} strokeWidth={1} aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Settings content */}
      {isExpanded && ( 
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          transition={{ duration: 1 }}
          className={`h-full`}
        >
          <div
            id="settings-panel-content"
            className={`h-full border border-border shadow-lg rounded-lg py-10 px-8 mt-5 space-y-6 transition-all duration-300 ease-in-out`}
            role="group"
            aria-label="Settings options"
          >
            {/* Theme Settings */}
            <div className={`flex justify-between items-center`}>
              <button
                onClick={() => navigate('/chat')}
                className={`flex items-center gap-2 
                  text-slate-900 hover:text-gray-700
                  dark:text-slate-300 hover:dark:text-slate-200 
                  transition-colors cursor-pointer
                `}
                aria-label="Back to chat"
              >
                <ArrowLeft className="h-5 w-5" />
                <span>Back to Chat</span>
              </button>
              <div className="flex justify-center">
                <SegmentedThemeSwitch orientation='horizontal'/>
              </div>
            </div>

            {/* Data Management */}
            <div className={`border border-slate-500 rounded-xl space-y-2 p-4`} role="group" aria-labelledby="data-management-label">
              <h2 
                id={"data-management-label"} 
                className={`text-lg font-semibold text-black dark:text-slate-200`}>
                Data Management
              </h2>
              <div className="w-full flex flex-col gap-4">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      variant={'outline'}
                      className={`cursor-pointer`}
                      aria-label="Clear cached translations and cultural context"
                    >
                      <Trash2 />
                      <span>Clear cache</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Clear cached translations and cultural context? 
                        This will not affect your translation history on the server.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className={`cursor-pointer`}>Cancel</AlertDialogCancel>
                      <AlertDialogAction className={`cursor-pointer`} onClick={handleClearCache}>Continue</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      variant={'destructive'}
                      className={`cursor-pointer`}
                      aria-label='Delete chat translations and cultural contexts'
                    >
                      <Trash2 />
                      <span>Clear data</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to clear all local data? This will remove all cached translations, cultural context, and offline queue. 
                        This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className={`cursor-pointer`}>Cancel</AlertDialogCancel>
                      <AlertDialogAction variant={'destructive'} className={`cursor-pointer`} onClick={handleClearAllData}>Continue</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                {/* <Button
                  variant={'default'}
                  size={'lg'}
                  onClick={handleClearCache}
                  disabled={isClearing}
                  className={`cursor-pointer`}
                  aria-label="Clear cached translations and cultural context"
                >
                  <Trash2 className="h-4 w-4 mr-2" aria-hidden="true" />
                  Clear Cache
                </Button>
                <Button
                  variant="destructive"
                  size={'lg'}
                  onClick={handleClearAllData}
                  disabled={isClearing}
                  className={`cursor-pointer`}
                  aria-label="Clear all local data including history and settings"
                >
                  <Trash2 className="h-4 w-4 mr-2" aria-hidden="true" />
                  Clear All Data
                </Button> */}
              </div>
            </div>

            {/* Feedback */}
            <div className={`border border-slate-500 rounded-2xl p-4 space-y-2`} role="group" aria-labelledby="feedback-label">
              <h2 
                id={"feedback-label"} 
                className={`text-lg font-semibold text-black dark:text-slate-200`}>
                Feedback
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={handleFeedbackClick}
                className={`cursor-pointer`}
                aria-label="Send feedback via email"
              >
                <MessageSquare className="h-4 w-4 mr-2" aria-hidden="true" />
                Send Feedback
              </Button>
            </div>  
          </div>
        </motion.div>
      )}
    </div>
  );
}
