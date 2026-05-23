/**
 * useDateFormatter Hook
 * 
 * Provides utility functions for formatting dates and times consistently across the application.
 * 
 * @returns Object containing date/time formatting functions
 */

export function useDateFormatter() {
  /**
   * Formats a timestamp to a full date and time string
   * @param timestamp - Unix timestamp or Date object
   * @returns Formatted date string (e.g., "January 15, 2024, 02:30 PM")
   */
  const formatDateTime = (timestamp: number | Date): string => {
    return new Date(timestamp).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  /**
   * Extracts and formats only the time portion from a timestamp
   * @param timestamp - Unix timestamp or Date object
   * @returns Formatted time string (e.g., "02:30 PM")
   */
  const formatTime = (timestamp: number | Date): string => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  /**
   * Formats a timestamp to only the date portion
   * @param timestamp - Unix timestamp or Date object
   * @returns Formatted date string (e.g., "January 15, 2024")
   */
  const formatDate = (timestamp: number | Date): string => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return {
    formatDateTime,
    formatTime,
    formatDate,
  };
}
