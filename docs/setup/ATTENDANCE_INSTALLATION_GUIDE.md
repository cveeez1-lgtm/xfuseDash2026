# Quick Installation Guide - Attendance System

## 🚀 Quick Start (5 Minutes)

### Step 1: Apply Database Migration

1. Open your Supabase Dashboard
2. Go to SQL Editor
3. Copy and paste the entire content of:
   ```
   supabase/migrations/011_comprehensive_attendance_system.sql
   ```
4. Click "Run"
5. Wait for "Success" message

### Step 2: Verify Installation

Run this query to verify tables were created:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('shifts', 'user_shifts', 'holidays', 'attendance_adjustments', 'attendance_points');
```

You should see all 5 tables listed.

### Step 3: Access the System

1. Navigate to: `http://localhost:9002/attendance` (or your deployment URL)
2. The system will automatically show:
   - **Employee Dashboard** for regular users
   - **Manager Dashboard** for admin/moderator/team_leader roles

### Step 4: Test Employee Features

1. **As an Employee**:
   - Between 8:00-9:00 AM, click "Check-In"
   - Select work location
   - View live timer
   - Click "Check-Out" when done

### Step 5: Test Manager Features

1. **As an Admin**:
   - View team overview
   - Navigate between tabs:
     - Overview (live team status)
     - Analytics (team metrics)
     - Attendance (manage records)
     - Leaves (approve requests)
     - Holidays (add holidays)
     - Shifts (configure shifts)
     - Payroll (export reports)

## 🔧 Configuration

### Set Weekend Day

Default is Friday. To change:

```sql
-- In attendance-utils.ts
export const WEEKEND_DAY = 5; // 0=Sunday, 5=Friday, 6=Saturday
```

### Adjust Work Hours

```sql
UPDATE shifts 
SET start_time = '08:00:00', 
    end_time = '17:00:00'
WHERE is_default = true;
```

### Set Leave Balances

```sql
UPDATE users 
SET vacation_balance = 21,
    sick_leave_balance = 14;
```

## ✅ Verification Checklist

- [ ] Database migration completed successfully
- [ ] Default shift created
- [ ] RLS policies active
- [ ] All 5 new tables visible
- [ ] Attendance page loads without errors
- [ ] Can check-in/check-out (during allowed hours)
- [ ] Manager dashboard shows team data
- [ ] Leave requests work
- [ ] Payroll export generates CSV

## 🐛 Troubleshooting

### Error: "relation does not exist"
→ Database migration not run. Go to Step 1.

### Error: "permission denied"
→ RLS policies issue. Verify user has correct role in users table.

### Check-in button disabled
→ Check current time. Must be 8:00-9:00 AM and not Friday.

### Auto-checkout not working
→ Trigger function needs to be scheduled. Add cron job or run manually:
```sql
SELECT auto_checkout_missed_employees();
```

### No team data visible
→ User role must be 'admin', 'moderator', or 'team_leader'.

## 📊 Testing Data

### Add Test Holidays

```sql
INSERT INTO holidays (name, date, description) VALUES
('New Year', '2025-01-01', 'New Year Holiday'),
('National Day', '2025-09-23', 'Saudi National Day'),
('Eid Al-Fitr', '2025-04-01', 'Eid Holiday');
```

### Add Test Attendance

```sql
-- Manually add attendance for testing (replace user_id)
INSERT INTO attendance (user_id, date, check_in, check_out, work_location, status)
VALUES 
('your-user-id', '2025-11-17', '2025-11-17 09:00:00+00', '2025-11-17 18:00:00+00', 'office', 'present');
```

## 🔄 Daily Maintenance

### Auto-Checkout Script

Schedule this to run daily at 6:05 PM:

```sql
SELECT auto_checkout_missed_employees();
```

### Points Award

Points are automatically awarded via trigger when check-in happens.

## 📱 Mobile Access

The system is fully responsive. Access from any device:
- Mobile phones
- Tablets  
- Desktop computers

## 🎯 Next Steps

1. ✅ Install the system
2. ✅ Test with your account
3. ✅ Add company holidays
4. ✅ Configure default shift if needed
5. ✅ Train employees on check-in/check-out
6. ✅ Train managers on approval workflows
7. ✅ Schedule auto-checkout cron job
8. ✅ Export first payroll report

## 💡 Pro Tips

1. **Test First**: Test all features with a test account before rollout
2. **Set Reminders**: Set up reminders for employees to check in/out
3. **Weekly Review**: Review analytics weekly to identify trends
4. **Monthly Export**: Export payroll data monthly on the 1st
5. **Backup**: Regularly backup attendance data

## 📞 Support

If you encounter issues:

1. Check browser console (F12) for errors
2. Verify database migration logs
3. Check RLS policies in Supabase Dashboard
4. Review user role assignments
5. Test with different user accounts

## 🎉 Success Indicators

You'll know everything is working when:

✅ Employees can check in between 8-9 AM
✅ Live timer counts up during work hours
✅ Late arrivals are flagged automatically
✅ Overtime is calculated after 6 PM
✅ Auto-checkout happens if forgotten
✅ Managers see real-time team status
✅ Leave requests go to pending queue
✅ Payroll export downloads CSV
✅ Points accumulate for on-time arrivals
✅ Analytics show team metrics

---

**Estimated Setup Time**: 5-10 minutes
**Difficulty Level**: Easy
**Prerequisites**: Supabase project, Admin access

Ready to launch! 🚀
