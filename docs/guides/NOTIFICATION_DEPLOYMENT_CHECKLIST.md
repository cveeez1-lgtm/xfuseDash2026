# ✅ Notification System V2.0 - Deployment Checklist

## Pre-Deployment Checklist

### 1. Database Migration (REQUIRED) ⚠️

- [ ] Open Supabase Dashboard
- [ ] Navigate to SQL Editor
- [ ] Copy content from `supabase/migrations/026_enhance_notifications_system.sql`
- [ ] Paste and execute in SQL Editor
- [ ] Verify no errors
- [ ] Copy content from `supabase/migrations/027_fix_notification_rls_security.sql`
- [ ] Paste and execute in SQL Editor
- [ ] Verify no errors

**Verification SQL:**
```sql
-- This should return data without errors
SELECT priority, state FROM notifications LIMIT 1;
SELECT * FROM notification_preferences LIMIT 1;
```

### 2. Code Verification

- [ ] All new files are present (15 files)
  - [ ] `src/lib/constants/notification-constants.ts`
  - [ ] `src/lib/repositories/notification-repository.ts`
  - [ ] `src/lib/services/notification-service.ts`
  - [ ] `src/hooks/use-notifications.ts`
  - [ ] `src/hooks/use-notification-preferences.ts`
  - [ ] `src/components/notifications/notification-item.tsx`
  - [ ] `src/components/notifications/notification-bell-dropdown.tsx`
  - [ ] `src/components/notifications/notification-list-page.tsx`
  - [ ] `src/components/notifications/notification-filters.tsx`
  - [ ] `src/components/notifications/notification-preferences-form.tsx`
  - [ ] `src/app/api/notifications/route.ts`

- [ ] Modified files updated (4 files)
  - [ ] `src/lib/types.ts` - New Notification & NotificationPreferences interfaces
  - [ ] `src/components/layout/page-header.tsx` - Uses NotificationBellDropdown
  - [ ] `src/app/(app)/notifications/page.tsx` - Uses NotificationListPage
  - [ ] `src/app/(app)/settings/page.tsx` - Integrated NotificationPreferencesForm

### 3. Environment Check

- [ ] Node modules installed (`npm install`)
- [ ] TypeScript compiles (`npm run typecheck`)
- [ ] No build errors (`npm run build` or just start dev server)

### 4. Initial Testing

- [ ] Start dev server (`npm run dev`)
- [ ] No console errors on startup
- [ ] Navigate to `/notifications` - page loads
- [ ] Click bell icon in header - dropdown opens
- [ ] Navigate to `/settings` - Notifications tab shows preferences

### 5. Feature Testing

#### Bell Icon
- [ ] Bell icon visible in header
- [ ] Unread count badge appears (if you have unread notifications)
- [ ] Dropdown shows recent notifications
- [ ] "Mark all as read" button works
- [ ] Clicking notification navigates to action_url

#### Notifications Page
- [ ] Statistics cards show correct counts
- [ ] Filters work (read/unread, type, priority, state)
- [ ] Notifications list displays
- [ ] Mark as read works
- [ ] Archive works
- [ ] Snooze works (1h, 1d, 1w)
- [ ] Delete works
- [ ] "Load More" button appears when there are more notifications
- [ ] Pagination works

#### Settings Page
- [ ] Notification tab loads
- [ ] Channel toggles work (in-app, email, push)
- [ ] Type toggles work (new_client, task_assigned, etc.)
- [ ] Digest frequency selector works
- [ ] Changes save successfully (check toast notification)

#### Realtime
- [ ] Create a test notification (see Testing section below)
- [ ] Notification appears in real-time without refresh
- [ ] Unread count updates
- [ ] Bell dropdown updates

### 6. API Testing

Test the API endpoint:

```bash
# In terminal (replace USER_ID with actual UUID from users table)
curl -X POST http://localhost:9002/api/notifications \
  -H "Content-Type: application/json" \
  -H "Cookie: YOUR_AUTH_COOKIE" \
  -d '{
    "type": "system",
    "title": "Test Notification",
    "message": "This is a test notification",
    "recipient_id": "USER_ID_HERE",
    "priority": "normal"
  }'
```

Or in browser console:
```javascript
fetch('/api/notifications', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify({
    type: 'system',
    title: 'Test Notification',
    message: 'This is a test notification from browser',
    recipient_id: 'YOUR_USER_ID',
    priority: 'high'
  })
}).then(r => r.json()).then(console.log)
```

### 7. Database Triggers Testing

Test automatic notifications:

```sql
-- Insert a test client (will trigger new client notification)
INSERT INTO clients (name, phone, registered_by)
VALUES ('Test Client', '1234567890', (SELECT id FROM users LIMIT 1));

-- Check notification was created
SELECT * FROM notifications ORDER BY created_at DESC LIMIT 1;
```

## Post-Deployment Verification

### Day 1
- [ ] Monitor for console errors
- [ ] Check Supabase logs for database errors
- [ ] Verify users can see notifications
- [ ] Check notification preferences are saving

### Week 1
- [ ] Review notification performance (query times)
- [ ] Check for memory leaks (realtime subscriptions)
- [ ] Gather user feedback
- [ ] Monitor notification volume

## Common Issues & Solutions

### Issue: "Column does not exist: priority"
**Solution:** Run migration 026

### Issue: "Table notification_preferences does not exist"
**Solution:** Run migration 026

### Issue: "Permission denied for notifications"
**Solution:** Run migration 027 (RLS policies)

### Issue: Can't create notification from frontend
**Solution:** This is intentional! Use API endpoint or create as admin in database

### Issue: Preferences not saving
**Solution:** 
1. Check browser console for errors
2. Verify RLS policies on notification_preferences table
3. Check user is authenticated

### Issue: Realtime not working
**Solution:**
1. Check browser console for subscription errors
2. Verify Supabase Realtime is enabled in dashboard
3. Check user authentication
4. Try manual refresh

### Issue: Old notifications still showing
**Solution:**
1. Clear browser cache
2. Restart dev server
3. Check for multiple realtime subscriptions

## Rollback Plan (If Needed)

If something goes wrong:

1. **Revert Database Changes:**
```sql
-- Remove new columns
ALTER TABLE notifications DROP COLUMN IF EXISTS priority;
ALTER TABLE notifications DROP COLUMN IF EXISTS state;

-- Drop new table
DROP TABLE IF EXISTS notification_preferences;

-- Restore old RLS policies (check git history)
```

2. **Revert Code Changes:**
```bash
# Check out previous commit
git log --oneline
git checkout <previous-commit-hash>
```

3. **Use Old Components:**
```typescript
// In page-header.tsx
import { NotificationsBell } from '@/components/notifications/notifications-bell';
// Instead of NotificationBellDropdown
```

## Success Criteria

The deployment is successful when:
- ✅ No console errors
- ✅ Notifications display correctly
- ✅ Realtime updates work
- ✅ Preferences save and load
- ✅ Filtering works
- ✅ Pagination works
- ✅ API endpoints respond correctly
- ✅ Database triggers create notifications
- ✅ RLS policies enforce security

## Performance Targets

After deployment, verify:
- Initial page load: < 2 seconds
- Notification dropdown: < 500ms
- Mark as read: < 200ms (optimistic)
- Filter change: < 300ms
- Load more: < 1 second

## Security Verification

Run these checks:

```sql
-- Verify RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename IN ('notifications', 'notification_preferences');
-- Both should return TRUE

-- Check policies exist
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE tablename IN ('notifications', 'notification_preferences');
-- Should return multiple policies

-- Test user can only see own notifications
-- (Run as different users and verify)
```

## Documentation Reference

- **Quick Start**: `NOTIFICATION_QUICK_START.md`
- **Full Documentation**: `NOTIFICATION_SYSTEM_README.md`
- **Implementation Details**: `NOTIFICATION_IMPLEMENTATION_SUMMARY.md`
- **This Checklist**: `NOTIFICATION_DEPLOYMENT_CHECKLIST.md`

---

## Final Sign-Off

- [ ] All checklist items completed
- [ ] No critical errors
- [ ] Users notified of new features
- [ ] Documentation updated
- [ ] Team trained on new system

**Deployed By:** _______________  
**Date:** _______________  
**Version:** 2.0.0  
**Status:** ⬜ Success  ⬜ Issues Found  ⬜ Rolled Back

---

*Good luck with the deployment! 🚀*
