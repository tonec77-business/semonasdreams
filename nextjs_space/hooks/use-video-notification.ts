"use client";
import { useEffect, useRef, useCallback } from 'react';

/**
 * Hook that sends a browser notification when the video generation completes
 * while the user is in another tab or has the browser minimized.
 */
export function useVideoNotification() {
  const permissionRef = useRef<NotificationPermission>('default');

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    permissionRef.current = Notification.permission;
  }, []);

  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission === 'granted') {
      permissionRef.current = 'granted';
      return true;
    }
    if (Notification.permission === 'denied') return false;
    const result = await Notification.requestPermission();
    permissionRef.current = result;
    return result === 'granted';
  }, []);

  const notifyVideoComplete = useCallback((title: string, bookTitle: string) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (permissionRef.current !== 'granted') return;
    // Only notify if page is not visible (user switched tabs)
    if (document.visibilityState === 'visible') return;
    
    try {
      const notification = new Notification('🎬 Your Movie is Ready!', {
        body: `"${bookTitle}" — ${title} has finished generating. Come watch!`,
        icon: '/hummingbird-logo.png',
        badge: '/hummingbird-logo.png',
        tag: 'video-complete',
        requireInteraction: true,
      });
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    } catch (e) {
      console.error('[Notification] Error:', e);
    }
  }, []);

  return { requestPermission, notifyVideoComplete };
}
