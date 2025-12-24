// ========================================
// Notification Types
// ========================================

export type NotificationType = 
  | 'task_assigned'      // تم تعيين مهمة
  | 'task_completed'     // تم إكمال مهمة
  | 'task_comment'       // تعليق جديد على مهمة
  | 'task_due_soon'      // مهمة قريبة من الموعد
  | 'task_overdue'       // مهمة متأخرة
  | 'client_added'       // عميل جديد
  | 'client_updated'     // تحديث بيانات عميل
  | 'follow_up_reminder' // تذكير متابعة
  | 'meeting_reminder'   // تذكير اجتماع
  | 'mention'            // تم ذكرك
  | 'system'             // إشعار نظام
  | 'announcement';      // إعلان عام

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  
  // Optional reference data
  reference_id?: string;    // ID of related entity (task, client, etc.)
  reference_type?: 'task' | 'client' | 'user' | 'meeting' | 'follow_up';
  
  // Actor - who triggered the notification
  actor_id?: string;
  actor?: {
    id: string;
    name: string;
    photo_url?: string;
  };
  
  // Metadata
  metadata?: Record<string, any>;
  action_url?: string;
  
  // Timestamps
  created_at: string;
  read_at?: string;
}

export interface NotificationPreferences {
  id: string;
  user_id: string;
  
  // Email notifications
  email_enabled: boolean;
  email_task_assigned: boolean;
  email_task_completed: boolean;
  email_task_comment: boolean;
  email_follow_up_reminder: boolean;
  email_meeting_reminder: boolean;
  email_announcements: boolean;
  
  // Push notifications
  push_enabled: boolean;
  push_task_assigned: boolean;
  push_task_completed: boolean;
  push_task_comment: boolean;
  push_follow_up_reminder: boolean;
  push_meeting_reminder: boolean;
  push_announcements: boolean;
  
  // In-app notifications
  inapp_enabled: boolean;
  
  created_at: string;
  updated_at: string;
}

// Notification type configuration
export const NOTIFICATION_TYPE_CONFIG: Record<NotificationType, {
  label: string;
  icon: string;
  color: string;
  bgColor: string;
}> = {
  task_assigned: {
    label: 'مهمة جديدة',
    icon: 'ClipboardList',
    color: 'text-blue-600',
    bgColor: 'bg-blue-100',
  },
  task_completed: {
    label: 'مهمة مكتملة',
    icon: 'CheckCircle',
    color: 'text-green-600',
    bgColor: 'bg-green-100',
  },
  task_comment: {
    label: 'تعليق جديد',
    icon: 'MessageSquare',
    color: 'text-purple-600',
    bgColor: 'bg-purple-100',
  },
  task_due_soon: {
    label: 'مهمة قريبة',
    icon: 'Clock',
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-100',
  },
  task_overdue: {
    label: 'مهمة متأخرة',
    icon: 'AlertTriangle',
    color: 'text-red-600',
    bgColor: 'bg-red-100',
  },
  client_added: {
    label: 'عميل جديد',
    icon: 'UserPlus',
    color: 'text-cyan-600',
    bgColor: 'bg-cyan-100',
  },
  client_updated: {
    label: 'تحديث عميل',
    icon: 'UserCog',
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-100',
  },
  follow_up_reminder: {
    label: 'تذكير متابعة',
    icon: 'PhoneCall',
    color: 'text-orange-600',
    bgColor: 'bg-orange-100',
  },
  meeting_reminder: {
    label: 'تذكير اجتماع',
    icon: 'Calendar',
    color: 'text-pink-600',
    bgColor: 'bg-pink-100',
  },
  mention: {
    label: 'تم ذكرك',
    icon: 'AtSign',
    color: 'text-violet-600',
    bgColor: 'bg-violet-100',
  },
  system: {
    label: 'إشعار نظام',
    icon: 'Settings',
    color: 'text-gray-600',
    bgColor: 'bg-gray-100',
  },
  announcement: {
    label: 'إعلان',
    icon: 'Megaphone',
    color: 'text-amber-600',
    bgColor: 'bg-amber-100',
  },
};

// Create notification input type
export interface CreateNotificationInput {
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  reference_id?: string;
  reference_type?: 'task' | 'client' | 'user' | 'meeting' | 'follow_up';
  actor_id?: string;
  metadata?: Record<string, any>;
  action_url?: string;
}
