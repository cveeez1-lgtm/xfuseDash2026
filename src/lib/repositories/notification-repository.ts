import { createBrowserClient } from '@/lib/supabase/client';
import type { Notification } from '@/lib/types';
import { NOTIFICATIONS_PER_PAGE } from '@/lib/constants/notification-constants';

export interface FetchNotificationsParams {
  userId: string;
  limit?: number;
  offset?: number;
  search?: string;
  filter?: {
    read?: boolean;
    type?: string;
    priority?: string;
    state?: string;
  };
  orderBy?: {
    column: string;
    ascending?: boolean;
  };
}

export interface NotificationRepository {
  fetchUserNotifications(params: FetchNotificationsParams): Promise<{ data: Notification[]; error: Error | null; count: number | null }>;
  markAsRead(notificationId: string): Promise<{ error: Error | null }>;
  markAllAsRead(userId: string): Promise<{ error: Error | null }>;
  deleteNotification(notificationId: string): Promise<{ error: Error | null }>;
  deleteBulkNotifications(notificationIds: string[]): Promise<{ error: Error | null; count: number }>;
  archiveNotification(notificationId: string): Promise<{ error: Error | null }>;
  archiveBulkNotifications(notificationIds: string[]): Promise<{ error: Error | null; count: number }>;
  snoozeNotification(notificationId: string, snoozeUntil: string): Promise<{ error: Error | null }>;
  createNotification(notification: Partial<Notification>): Promise<{ data: Notification | null; error: Error | null }>;
}

class NotificationRepositoryImpl implements NotificationRepository {
  private supabase = createBrowserClient();

  async fetchUserNotifications(params: FetchNotificationsParams) {
    try {
      let query = this.supabase
        .from('notifications')
        .select('*', { count: 'exact' })
        .eq('user_id', params.userId);

      // Apply search
      if (params.search && params.search.trim()) {
        const searchTerm = `%${params.search.trim()}%`;
        query = query.or(`title.ilike.${searchTerm},message.ilike.${searchTerm}`);
      }

      // Apply filters
      if (params.filter) {
        if (params.filter.read !== undefined) {
          query = query.eq('is_read', params.filter.read);
        }
        // Handle state filter by converting to is_read
        if (params.filter.state === 'unread') {
          query = query.eq('is_read', false);
        } else if (params.filter.state === 'read') {
          query = query.eq('is_read', true);
        }
        if (params.filter.type) {
          query = query.eq('type', params.filter.type);
        }
        if (params.filter.priority) {
          query = query.eq('priority', params.filter.priority);
        }
      }

      // Apply ordering
      if (params.orderBy) {
        query = query.order(params.orderBy.column, { ascending: params.orderBy.ascending ?? false });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      // Apply pagination
      if (params.limit) {
        query = query.limit(params.limit);
      }
      if (params.offset) {
        query = query.range(params.offset, params.offset + (params.limit || NOTIFICATIONS_PER_PAGE) - 1);
      }

      const { data, error, count } = await query;

      if (error) {
        throw error;
      }

      return { data: data as Notification[], error: null, count };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('Error fetching notifications:', error);
      return { data: [], error, count: null };
    }
  }

  async markAsRead(notificationId: string) {
    try {
      const { error } = await this.supabase
        .from('notifications')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('id', notificationId);

      if (error) throw error;
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('Error marking notification as read:', error);
      return { error };
    }
  }

  async markAllAsRead(userId: string) {
    try {
      const { error } = await this.supabase
        .from('notifications')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('is_read', false);

      if (error) throw error;
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('Error marking all notifications as read:', error);
      return { error };
    }
  }

  async deleteNotification(notificationId: string) {
    try {
      const { error } = await this.supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw error;
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('Error deleting notification:', error);
      return { error };
    }
  }

  async deleteBulkNotifications(notificationIds: string[]) {
    try {
      if (notificationIds.length === 0) {
        return { error: null, count: 0 };
      }

      const { error, count } = await this.supabase
        .from('notifications')
        .delete({ count: 'exact' })
        .in('id', notificationIds);

      if (error) throw error;
      return { error: null, count: count || 0 };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('Error deleting bulk notifications:', error);
      return { error, count: 0 };
    }
  }

  async archiveNotification(notificationId: string) {
    try {
      const { error } = await this.supabase
        .from('notifications')
        .update({ state: 'archived', read: true, read_at: new Date().toISOString() })
        .eq('id', notificationId);

      if (error) throw error;
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('Error archiving notification:', error);
      return { error };
    }
  }

  async archiveBulkNotifications(notificationIds: string[]) {
    try {
      if (notificationIds.length === 0) {
        return { error: null, count: 0 };
      }

      const { error, count } = await this.supabase
        .from('notifications')
        .update({ state: 'archived', read: true, read_at: new Date().toISOString() }, { count: 'exact' })
        .in('id', notificationIds);

      if (error) throw error;
      return { error: null, count: count || 0 };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('Error archiving bulk notifications:', error);
      return { error, count: 0 };
    }
  }

  async snoozeNotification(notificationId: string, snoozeUntil: string) {
    try {
      const { error } = await this.supabase
        .from('notifications')
        .update({ 
          state: 'snoozed',
          metadata: { snooze_until: snoozeUntil }
        })
        .eq('id', notificationId);

      if (error) throw error;
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('Error snoozing notification:', error);
      return { error };
    }
  }

  async createNotification(notification: Partial<Notification>) {
    try {
      const { data, error } = await this.supabase
        .from('notifications')
        .insert([{
          ...notification,
          created_at: notification.created_at || new Date().toISOString(),
          is_read: notification.is_read ?? false,
          state: notification.state || 'unread',
        }])
        .select()
        .single();

      if (error) throw error;
      return { data: data as Notification, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('Error creating notification:', error);
      return { data: null, error };
    }
  }
}

export const notificationRepository = new NotificationRepositoryImpl();
