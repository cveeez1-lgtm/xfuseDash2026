// Notification System Constants

export const NOTIFICATION_TYPES = {
  NEW_CLIENT: 'new_client',
  TASK_ASSIGNED: 'task_assigned',
  STATUS_UPDATE: 'status_update',
  SYSTEM: 'system',
  MESSAGE: 'message',
  REMINDER: 'reminder',
} as const;

export type NotificationType = typeof NOTIFICATION_TYPES[keyof typeof NOTIFICATION_TYPES];

export const NOTIFICATION_PRIORITIES = {
  LOW: 'low',
  NORMAL: 'normal',
  HIGH: 'high',
  CRITICAL: 'critical',
} as const;

export type NotificationPriority = typeof NOTIFICATION_PRIORITIES[keyof typeof NOTIFICATION_PRIORITIES];

export const NOTIFICATION_STATES = {
  UNREAD: 'unread',
  READ: 'read',
  ARCHIVED: 'archived',
  SNOOZED: 'snoozed',
} as const;

export type NotificationState = typeof NOTIFICATION_STATES[keyof typeof NOTIFICATION_STATES];

export const NOTIFICATION_CHANNELS = {
  IN_APP: 'in_app',
  EMAIL: 'email',
  PUSH: 'push',
  SMS: 'sms',
} as const;

export type NotificationChannel = typeof NOTIFICATION_CHANNELS[keyof typeof NOTIFICATION_CHANNELS];

// Pagination
export const NOTIFICATIONS_PER_PAGE = 20;
export const BELL_DROPDOWN_LIMIT = 10;

// Retention
export const NOTIFICATION_RETENTION_DAYS = 90;
export const ARCHIVE_RETENTION_DAYS = 365;

// Realtime
export const NOTIFICATION_CHANNEL_NAME = 'notifications_realtime';

// Priority Colors
export const PRIORITY_COLORS = {
  low: 'text-gray-600',
  normal: 'text-blue-600',
  high: 'text-orange-600',
  critical: 'text-red-600',
} as const;

// Type Icons
export const TYPE_ICONS = {
  new_client: '👤',
  task_assigned: '📋',
  status_update: '🔄',
  system: '⚙️',
  message: '💬',
  reminder: '⏰',
} as const;

// Type Labels (Arabic)
export const TYPE_LABELS = {
  new_client: 'عميل جديد',
  task_assigned: 'مهمة جديدة',
  status_update: 'تحديث حالة',
  system: 'نظام',
  message: 'رسالة',
  reminder: 'تذكير',
} as const;

// Priority Labels (Arabic)
export const PRIORITY_LABELS = {
  low: 'منخفضة',
  normal: 'عادية',
  high: 'عالية',
  critical: 'حرجة',
} as const;

// State Labels (Arabic)
export const STATE_LABELS = {
  unread: 'غير مقروء',
  read: 'مقروء',
  archived: 'مؤرشف',
  snoozed: 'مؤجل',
} as const;
