import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import type { Notification } from '@/lib/types';
import { notificationService } from '@/lib/services/notification-service';
import { NOTIFICATION_CHANNEL_NAME } from '@/lib/constants/notification-constants';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface UseNotificationsOptions {
  userId: string;
  enabled?: boolean;
  realtime?: boolean;
  limit?: number;
  filter?: {
    read?: boolean;
    type?: string;
    priority?: string;
    state?: string;
  };
}

export interface UseNotificationsResult {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: Error | null;
  markAsRead: (notificationId: string) => Promise<boolean>;
  markAllAsRead: () => Promise<boolean>;
  deleteNotification: (notificationId: string) => Promise<boolean>;
  archiveNotification: (notificationId: string) => Promise<boolean>;
  snoozeNotification: (notificationId: string, minutes: number) => Promise<boolean>;
  refetch: () => Promise<void>;
  hasMore: boolean;
  loadMore: () => Promise<void>;
}

export function useNotifications(options: UseNotificationsOptions): UseNotificationsResult {
  const supabase = createBrowserClient();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [offset, setOffset] = useState(0);
  const [totalCount, setTotalCount] = useState(0);

  // Use ref to store channel to prevent memory leaks
  const channelRef = useRef<RealtimeChannel | null>(null);
  const isMountedRef = useRef(true);

  // Memoize filter to prevent infinite loops
  const filterString = useMemo(() => JSON.stringify(options.filter || {}), [options.filter]);
  const parsedFilter = useMemo(() => options.filter || {}, [filterString]);

  const fetchNotifications = useCallback(async (reset = false) => {
    if (!options.enabled && options.enabled !== undefined) {
      setIsLoading(false);
      return;
    }

    // Prevent race conditions - only one fetch at a time
    if (isFetching) return;

    try {
      setIsFetching(true);
      setIsLoading(true);
      setError(null);

      const currentOffset = reset ? 0 : offset;

      const result = await notificationService.getUserNotifications({
        userId: options.userId,
        limit: options.limit,
        offset: currentOffset,
        filter: parsedFilter,
      });

      if (result.error) {
        throw result.error;
      }

      // Only update state if component is still mounted
      if (!isMountedRef.current) return;

      if (reset) {
        setNotifications(result.data);
        setOffset(result.data.length);
      } else {
        setNotifications(prev => [...prev, ...result.data]);
        setOffset(prev => prev + result.data.length);
      }

      setTotalCount(result.count || 0);

      // Fetch unread count separately
      const unreadResult = await notificationService.getUserNotifications({
        userId: options.userId,
        filter: { read: false },
        limit: 1,
      });

      if (isMountedRef.current) {
        setUnreadCount(unreadResult.count || 0);
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      if (isMountedRef.current) {
        setError(error);
      }
      console.error('useNotifications error:', error);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
        setIsFetching(false);
      }
    }
  }, [options.userId, options.enabled, options.limit, parsedFilter, offset, isFetching]);

  const refetch = useCallback(async () => {
    await fetchNotifications(true);
  }, [fetchNotifications]);

  const loadMore = useCallback(async () => {
    if (isLoading || notifications.length >= totalCount) return;
    await fetchNotifications(false);
  }, [fetchNotifications, isLoading, notifications.length, totalCount]);

  // Setup realtime subscription with proper cleanup
  useEffect(() => {
    if (!options.realtime || !options.enabled) {
      return;
    }

    // Cleanup existing channel before creating a new one
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    const realtimeChannel = supabase
      .channel(`${NOTIFICATION_CHANNEL_NAME}_${options.userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${options.userId}`,
        },
        (payload) => {
          if (!isMountedRef.current) return;
          const newNotification = payload.new as Notification;
          setNotifications(prev => [newNotification, ...prev]);
          setUnreadCount(prev => prev + 1);
          setTotalCount(prev => prev + 1);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${options.userId}`,
        },
        (payload) => {
          if (!isMountedRef.current) return;
          const updatedNotification = payload.new as Notification;
          setNotifications(prev =>
            prev.map(n => n.id === updatedNotification.id ? updatedNotification : n)
          );
          // Recalculate unread count without full refetch
          setUnreadCount(prev => {
            const wasRead = prev === 0 ? false : true;
            const isRead = updatedNotification.is_read;
            if (!wasRead && isRead) return Math.max(0, prev - 1);
            if (wasRead && !isRead) return prev + 1;
            return prev;
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${options.userId}`,
        },
        (payload) => {
          if (!isMountedRef.current) return;
          const deletedNotification = payload.old as Notification;
          setNotifications(prev => prev.filter(n => n.id !== deletedNotification.id));
          setTotalCount(prev => prev - 1);
          if (!deletedNotification.is_read) {
            setUnreadCount(prev => Math.max(0, prev - 1));
          }
        }
      )
      .subscribe();

    channelRef.current = realtimeChannel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [options.userId, options.realtime, options.enabled, supabase]);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [supabase]);

  // Initial fetch
  useEffect(() => {
    fetchNotifications(true);
  }, [options.userId, filterString, options.limit]);

  // Actions
  const markAsRead = useCallback(async (notificationId: string) => {
    const success = await notificationService.markNotificationAsRead(notificationId);
    
    if (success) {
      // Optimistic update
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, read: true, state: 'read' } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
    
    return success;
  }, []);

  const markAllAsRead = useCallback(async () => {
    const success = await notificationService.markAllNotificationsAsRead(options.userId);
    
    if (success) {
      setNotifications(prev => prev.map(n => ({ ...n, read: true, state: 'read' })));
      setUnreadCount(0);
    }
    
    return success;
  }, [options.userId]);

  const deleteNotification = useCallback(async (notificationId: string) => {
    const success = await notificationService.deleteNotification(notificationId);
    
    if (success) {
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      setTotalCount(prev => prev - 1);
    }
    
    return success;
  }, []);

  const archiveNotification = useCallback(async (notificationId: string) => {
    const success = await notificationService.archiveNotification(notificationId);
    
    if (success) {
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, state: 'archived', read: true } : n)
      );
    }
    
    return success;
  }, []);

  const snoozeNotification = useCallback(async (notificationId: string, minutes: number) => {
    const success = await notificationService.snoozeNotification(notificationId, minutes);
    
    if (success) {
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, state: 'snoozed' } : n)
      );
    }
    
    return success;
  }, []);

  return {
    notifications,
    unreadCount,
    isLoading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    archiveNotification,
    snoozeNotification,
    refetch,
    hasMore: notifications.length < totalCount,
    loadMore,
  };
}
