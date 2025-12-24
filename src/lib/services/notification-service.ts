import type { Notification } from '@/lib/types';
import { notificationRepository, type FetchNotificationsParams } from '@/lib/repositories/notification-repository';
import { toast } from '@/hooks/use-toast';

export interface CreateNotificationParams {
  type: Notification['type'];
  title: string;
  message: string;
  recipient_id: string;
  recipient_role?: string;
  action_url?: string;
  sender_id?: string;
  sender_name?: string;
  priority?: 'low' | 'normal' | 'high' | 'critical';
  related_entity_id?: string;
  related_entity_type?: string;
  metadata?: any;
}

export class NotificationService {
  /**
   * Fetch user notifications with pagination and filtering
   */
  async getUserNotifications(params: FetchNotificationsParams) {
    const result = await notificationRepository.fetchUserNotifications(params);
    
    if (result.error) {
      console.error('Failed to fetch notifications:', result.error);
      toast({
        title: 'خطأ',
        description: 'فشل تحميل الإشعارات',
        variant: 'destructive',
      });
    }
    
    return result;
  }

  /**
   * Mark a notification as read
   */
  async markNotificationAsRead(notificationId: string) {
    const result = await notificationRepository.markAsRead(notificationId);
    
    if (result.error) {
      console.error('Failed to mark notification as read:', result.error);
      toast({
        title: 'خطأ',
        description: 'فشل تحديث الإشعار',
        variant: 'destructive',
      });
      return false;
    }
    
    return true;
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllNotificationsAsRead(userId: string) {
    const result = await notificationRepository.markAllAsRead(userId);
    
    if (result.error) {
      console.error('Failed to mark all notifications as read:', result.error);
      toast({
        title: 'خطأ',
        description: 'فشل تحديث الإشعارات',
        variant: 'destructive',
      });
      return false;
    }
    
    toast({
      title: 'نجح',
      description: 'تم تحديد جميع الإشعارات كمقروءة',
    });
    
    return true;
  }

  /**
   * Delete a notification
   */
  async deleteNotification(notificationId: string) {
    const result = await notificationRepository.deleteNotification(notificationId);
    
    if (result.error) {
      console.error('Failed to delete notification:', result.error);
      toast({
        title: 'خطأ',
        description: 'فشل حذف الإشعار',
        variant: 'destructive',
      });
      return false;
    }
    
    toast({
      title: 'نجح',
      description: 'تم حذف الإشعار',
    });
    
    return true;
  }

  /**
   * Archive a notification
   */
  async archiveNotification(notificationId: string) {
    const result = await notificationRepository.archiveNotification(notificationId);
    
    if (result.error) {
      console.error('Failed to archive notification:', result.error);
      toast({
        title: 'خطأ',
        description: 'فشل أرشفة الإشعار',
        variant: 'destructive',
      });
      return false;
    }
    
    toast({
      title: 'نجح',
      description: 'تم أرشفة الإشعار',
    });
    
    return true;
  }

  /**
   * Snooze a notification until a specific time
   */
  async snoozeNotification(notificationId: string, snoozeMinutes: number) {
    const snoozeUntil = new Date(Date.now() + snoozeMinutes * 60 * 1000).toISOString();
    const result = await notificationRepository.snoozeNotification(notificationId, snoozeUntil);
    
    if (result.error) {
      console.error('Failed to snooze notification:', result.error);
      toast({
        title: 'خطأ',
        description: 'فشل تأجيل الإشعار',
        variant: 'destructive',
      });
      return false;
    }
    
    const hours = Math.floor(snoozeMinutes / 60);
    const minutes = snoozeMinutes % 60;
    let timeText = '';
    if (hours > 0) timeText += `${hours} ساعة `;
    if (minutes > 0) timeText += `${minutes} دقيقة`;
    
    toast({
      title: 'نجح',
      description: `تم تأجيل الإشعار لمدة ${timeText}`,
    });
    
    return true;
  }

  /**
   * Create a new notification
   */
  async createNotification(params: CreateNotificationParams) {
    const result = await notificationRepository.createNotification({
      ...params,
      is_read: false,
      state: 'unread',
      priority: params.priority || 'normal',
    });
    
    if (result.error) {
      console.error('Failed to create notification:', result.error);
      return null;
    }
    
    return result.data;
  }

  /**
   * Batch create notifications for multiple recipients
   */
  async createBulkNotifications(
    params: Omit<CreateNotificationParams, 'recipient_id'>,
    recipientIds: string[]
  ) {
    const promises = recipientIds.map(recipientId =>
      this.createNotification({ ...params, recipient_id: recipientId })
    );
    
    const results = await Promise.allSettled(promises);
    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;
    
    if (failed > 0) {
      console.error(`Failed to create ${failed} notifications out of ${recipientIds.length}`);
    }
    
    return { successful, failed, total: recipientIds.length };
  }

  /**
   * Get notification statistics for a user
   */
  async getNotificationStats(userId: string) {
    const [allResult, unreadResult, priorityResult] = await Promise.all([
      notificationRepository.fetchUserNotifications({ userId, limit: 1 }),
      notificationRepository.fetchUserNotifications({ userId, filter: { read: false }, limit: 1 }),
      notificationRepository.fetchUserNotifications({ userId, filter: { priority: 'critical', read: false }, limit: 1 }),
    ]);
    
    return {
      total: allResult.count || 0,
      unread: unreadResult.count || 0,
      critical: priorityResult.count || 0,
    };
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
