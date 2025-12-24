# 🔔 Notification System Documentation

## Overview

The XFuse Notification System is a comprehensive, multi-layered notification infrastructure that supports in-app notifications with plans for email, push, and SMS channels.

## Architecture

### Layer Structure

```
┌─────────────────────────────────────┐
│         UI Components               │
│  - NotificationBellDropdown         │
│  - NotificationListPage             │
│  - NotificationItem                 │
│  - NotificationFilters              │
│  - NotificationPreferencesForm      │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│         React Hooks                 │
│  - useNotifications                 │
│  - useNotificationPreferences       │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│       Service Layer                 │
│  - NotificationService              │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│      Repository Layer               │
│  - NotificationRepository           │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│         Database                    │
│  - notifications table              │
│  - notification_preferences table   │
│  - Postgres triggers                │
└─────────────────────────────────────┘
```

## Features

### ✅ Implemented

1. **In-App Notifications**
   - Real-time notifications with Supabase Realtime
   - Unread count badge
   - Bell dropdown showing recent notifications
   - Full notifications page with pagination
   - Mark as read/unread
   - Delete notifications
   - Archive notifications
   - Snooze notifications (1 hour, 1 day, 1 week)

2. **Notification Types**
   - New Client
   - Task Assigned
   - Status Update
   - System
   - Message
   - Reminder

3. **Priority Levels**
   - Low
   - Normal
   - High
   - Critical

4. **Notification States**
   - Unread
   - Read
   - Archived
   - Snoozed

5. **Advanced Filtering**
   - Filter by read/unread
   - Filter by type
   - Filter by priority
   - Filter by state
   - Multiple filters simultaneously

6. **User Preferences**
   - Per-channel preferences (in-app, email, push)
   - Per-type preferences (new_client, task_assigned, etc.)
   - Digest frequency (none, daily, weekly)
   - Quiet hours (planned)

7. **Performance Optimizations**
   - Pagination with "Load More"
   - Optimistic UI updates
   - Realtime subscription management
   - Database indexing

### 🚧 Planned

1. **Email Notifications**
2. **Push Notifications (Web Push)**
3. **SMS Notifications**
4. **WhatsApp Notifications**
5. **Notification Templates**
6. **Analytics Dashboard**
7. **Bulk Operations**
8. **Advanced Search**

## Usage

### Creating a Notification (Frontend)

```typescript
import { notificationService } from '@/lib/services/notification-service';

// Simple notification
await notificationService.createNotification({
  type: 'task_assigned',
  title: 'مهمة جديدة',
  message: 'تم تعيين مهمة جديدة لك',
  recipient_id: userId,
  priority: 'high',
  action_url: '/tasks/123',
});

// Bulk notifications
await notificationService.createBulkNotifications(
  {
    type: 'system',
    title: 'صيانة النظام',
    message: 'سيتم إجراء صيانة للنظام غداً',
    priority: 'critical',
  },
  [userId1, userId2, userId3]
);
```

### Creating a Notification (API)

```typescript
// POST /api/notifications
const response = await fetch('/api/notifications', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    type: 'new_client',
    title: 'عميل جديد',
    message: 'تم إضافة عميل جديد: أحمد محمد',
    recipient_id: userId,
    priority: 'normal',
    action_url: '/clients/456',
    related_entity_id: '456',
    related_entity_type: 'client',
  }),
});
```

### Using the Notifications Hook

```typescript
import { useNotifications } from '@/hooks/use-notifications';

function MyComponent() {
  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    archiveNotification,
    snoozeNotification,
    hasMore,
    loadMore,
  } = useNotifications({
    userId: currentUserId,
    enabled: true,
    realtime: true,
    limit: 20,
    filter: { read: false }, // Only unread
  });

  // Mark notification as read
  await markAsRead(notificationId);

  // Snooze for 1 hour
  await snoozeNotification(notificationId, 60);

  // Load more
  if (hasMore) {
    await loadMore();
  }
}
```

### Managing Preferences

```typescript
import { useNotificationPreferences } from '@/hooks/use-notification-preferences';

function PreferencesComponent() {
  const { preferences, updatePreferences } = useNotificationPreferences(userId);

  // Disable email notifications
  await updatePreferences({ email_enabled: false });

  // Disable new client notifications
  await updatePreferences({ new_client_enabled: false });

  // Enable daily digest
  await updatePreferences({ digest_frequency: 'daily' });
}
```

## Database Schema

### notifications table

```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  recipient_id UUID NOT NULL REFERENCES users(id),
  recipient_role TEXT,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  read_at TIMESTAMPTZ,
  related_entity_id UUID,
  related_entity_type TEXT,
  action_url TEXT,
  sender_id UUID REFERENCES users(id),
  sender_name TEXT,
  priority TEXT DEFAULT 'normal',
  state TEXT DEFAULT 'unread',
  metadata JSONB
);
```

### notification_preferences table

```sql
CREATE TABLE notification_preferences (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES users(id),
  in_app_enabled BOOLEAN DEFAULT true,
  email_enabled BOOLEAN DEFAULT false,
  push_enabled BOOLEAN DEFAULT false,
  new_client_enabled BOOLEAN DEFAULT true,
  task_assigned_enabled BOOLEAN DEFAULT true,
  status_update_enabled BOOLEAN DEFAULT true,
  message_enabled BOOLEAN DEFAULT true,
  reminder_enabled BOOLEAN DEFAULT true,
  system_enabled BOOLEAN DEFAULT true,
  digest_frequency TEXT DEFAULT 'none',
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## Triggers

Automatic notifications are created via PostgreSQL triggers for:

1. **New Client Added** → Notifies PR and admins
2. **Client Assigned** → Notifies assigned PR
3. **Status Change** → Notifies PR and admins
4. **Service Request** → Notifies relevant team members

See `supabase/migrations/004_notification_triggers.sql` for details.

## File Structure

```
src/
├── lib/
│   ├── constants/
│   │   └── notification-constants.ts      # Constants and types
│   ├── repositories/
│   │   └── notification-repository.ts     # Database operations
│   ├── services/
│   │   └── notification-service.ts        # Business logic
│   └── types.ts                           # TypeScript types
├── hooks/
│   ├── use-notifications.ts               # Main hook
│   └── use-notification-preferences.ts    # Preferences hook
├── components/
│   └── notifications/
│       ├── notification-bell-dropdown.tsx
│       ├── notification-list-page.tsx
│       ├── notification-item.tsx
│       ├── notification-filters.tsx
│       └── notification-preferences-form.tsx
├── app/
│   ├── (app)/
│   │   └── notifications/
│   │       └── page.tsx                   # Notifications page
│   └── api/
│       └── notifications/
│           └── route.ts                   # API endpoints
└── supabase/
    └── migrations/
        ├── 004_notification_triggers.sql
        └── 026_enhance_notifications_system.sql
```

## Performance Considerations

1. **Pagination**: Notifications are paginated (20 per page) to avoid loading thousands of records
2. **Indexing**: Database indexes on recipient_id, read, created_at, priority, state
3. **Realtime Optimization**: Single shared channel per user
4. **Optimistic Updates**: UI updates immediately, syncs to DB in background
5. **Selective Fetching**: Bell dropdown only fetches 10 most recent unread notifications

## Security

1. **RLS Policies**: Users can only view their own notifications
2. **Authentication**: All operations require authenticated user
3. **API Validation**: Server-side validation of all inputs
4. **Preference Checking**: Respects user preferences before creating notifications

## Testing

```bash
# Run type checking
npm run typecheck

# Test notification creation
# Use the browser console or API testing tool

# Example test
fetch('/api/notifications', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    type: 'system',
    title: 'Test Notification',
    message: 'This is a test',
    recipient_id: 'USER_ID_HERE',
    priority: 'high'
  })
})
```

## Migration Guide

### From Old to New System

1. **Import New Components**:
   ```typescript
   // Old
   import { NotificationsBell } from '@/components/notifications/notifications-bell';
   
   // New
   import { NotificationBellDropdown } from '@/components/notifications/notification-bell-dropdown';
   ```

2. **Use New Hook**:
   ```typescript
   // Old
   const [notifications, setNotifications] = useState([]);
   useEffect(() => { fetchNotifications(); }, []);
   
   // New
   const { notifications, isLoading } = useNotifications({ userId, realtime: true });
   ```

3. **Apply Database Migration**:
   ```bash
   # Run migration 026 in Supabase dashboard
   ```

## Troubleshooting

### Notifications not appearing

1. Check user preferences: `SELECT * FROM notification_preferences WHERE user_id = 'USER_ID'`
2. Check RLS policies: User should have SELECT permission on notifications
3. Check realtime subscription: Look for console errors
4. Verify notification was created: `SELECT * FROM notifications WHERE recipient_id = 'USER_ID'`

### Realtime not working

1. Check Supabase realtime is enabled
2. Verify channel subscription in browser console
3. Check user is authenticated
4. Test with manual INSERT in database

### Performance issues

1. Check pagination is enabled
2. Verify database indexes exist
3. Check number of subscriptions (should be 1 per user)
4. Monitor database query performance

## Contributing

When adding new notification types:

1. Add type to `notification-constants.ts`
2. Add icon and label translations
3. Update triggers if automated
4. Add preference field to preferences table
5. Update TypeScript types
6. Document in this README

## Support

For issues or questions:
- Check this documentation first
- Review migration files for database schema
- Check browser console for errors
- Review server logs for API errors

---

**Last Updated**: November 17, 2024  
**Version**: 2.0.0
