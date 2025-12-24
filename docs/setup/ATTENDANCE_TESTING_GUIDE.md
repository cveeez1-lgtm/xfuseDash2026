# Attendance System - Testing Guide

## 🧪 Pre-Deployment Testing Checklist

### 1. Database Migration Testing

#### Step 1: Verify Migration
```sql
-- Check all tables created
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
  'attendance', 'shifts', 'user_shifts', 
  'holidays', 'attendance_adjustments', 'attendance_points'
);
-- Expected: 6 rows
```

#### Step 2: Verify Functions
```sql
-- Check all functions exist
SELECT routine_name FROM information_schema.routines 
WHERE routine_schema = 'public'
AND routine_name LIKE '%attendance%' OR routine_name LIKE '%shift%';
-- Expected: 8+ functions
```

#### Step 3: Verify Triggers
```sql
-- Check triggers
SELECT trigger_name, event_object_table 
FROM information_schema.triggers 
WHERE trigger_schema = 'public';
-- Expected: 3+ triggers on attendance and leave_requests
```

### 2. Employee Portal Testing

#### Test Case 1: Check-In (Happy Path)
- [ ] Navigate to /attendance
- [ ] Current time is between 8:00-9:00 AM
- [ ] Current day is NOT Friday
- [ ] Check-in button is ENABLED
- [ ] Select work location: Office
- [ ] Click "Check-In"
- [ ] Toast notification appears: "تم تسجيل الحضور"
- [ ] Status card shows check-in time
- [ ] Live timer starts counting
- [ ] Check-in button becomes DISABLED
- [ ] Check-out button becomes ENABLED

**Expected Result**: ✅ Check-in recorded successfully

#### Test Case 2: Late Check-In
- [ ] Current time is AFTER 9:00 AM
- [ ] Click "Check-In"
- [ ] Status shows "Late" badge
- [ ] Late minutes calculated correctly
- [ ] Points NOT awarded (late arrival)

**Expected Result**: ✅ Late status recorded

#### Test Case 3: Check-Out (Happy Path)
- [ ] Already checked in
- [ ] Current time is BEFORE 6:00 PM
- [ ] Click "Check-Out"
- [ ] Toast notification appears
- [ ] Status card shows check-out time
- [ ] Timer stops
- [ ] Work hours calculated and displayed
- [ ] Check-out button becomes DISABLED

**Expected Result**: ✅ Check-out recorded successfully

#### Test Case 4: Overtime Check-Out
- [ ] Current time is AFTER 6:00 PM
- [ ] Click "Check-Out"
- [ ] Overtime hours calculated
- [ ] Overtime badge displayed
- [ ] Regular hours + overtime hours = total

**Expected Result**: ✅ Overtime tracked correctly

#### Test Case 5: Forgot to Check-Out
- [ ] Check-in recorded
- [ ] DO NOT check-out
- [ ] Wait until 6:05 PM (or run cron manually)
- [ ] Verify auto-checkout at 4:00 PM
- [ ] Verify auto_checkout flag is TRUE
- [ ] Verify penalty applied (only 7 hours counted)

**Expected Result**: ✅ Auto-checkout penalty applied

#### Test Case 6: Leave Request
- [ ] Click "Request Leave" button
- [ ] Select leave type: Vacation
- [ ] Select start date: Tomorrow
- [ ] Select end date: Day after tomorrow
- [ ] Enter reason: "Family vacation"
- [ ] Click "Submit"
- [ ] Toast notification appears
- [ ] Request appears in list with "Pending" status
- [ ] Days count = 2

**Expected Result**: ✅ Leave request submitted

#### Test Case 7: Personal Analytics
- [ ] View weekly hours card
- [ ] View monthly hours card
- [ ] Verify comparison with last week
- [ ] Verify comparison with last month
- [ ] Check trend indicators (up/down arrows)
- [ ] View absence count
- [ ] View points total

**Expected Result**: ✅ All statistics displayed correctly

#### Test Case 8: Gamification
- [ ] Check-in on-time (before 9:00 AM)
- [ ] Verify 10 points awarded
- [ ] Check total points
- [ ] If perfect attendance: verify achievement badge
- [ ] If 20+ on-time days: verify punctuality badge

**Expected Result**: ✅ Points and badges working

### 3. Manager Portal Testing

#### Test Case 9: Team Overview
- [ ] Login as admin/manager
- [ ] Navigate to /attendance
- [ ] Verify manager dashboard loads
- [ ] See 6 quick stats cards
- [ ] See "Who's In" widget
- [ ] Verify all employees listed
- [ ] Verify real-time status for each
- [ ] Check work location indicators
- [ ] View KPI cards (punctuality, absence, etc.)

**Expected Result**: ✅ Team overview displays correctly

#### Test Case 10: Analytics Dashboard
- [ ] Click "Analytics" tab
- [ ] Verify punctuality rate calculated
- [ ] Verify absence rate calculated
- [ ] View work trends (remote/office percentages)
- [ ] Check average overtime
- [ ] If applicable: see burnout alerts

**Expected Result**: ✅ Analytics accurate

#### Test Case 11: Manual Adjustment
- [ ] Click "Attendance" tab
- [ ] Select a past date with records
- [ ] Click edit icon on a record
- [ ] Enter reason: "System error correction"
- [ ] Modify check-in time
- [ ] Click "Save"
- [ ] Verify adjustment logged
- [ ] Verify adjustment history shows adjuster ID

**Expected Result**: ✅ Manual adjustment saved with audit trail

#### Test Case 12: Leave Approval
- [ ] Click "Leaves" tab
- [ ] See pending requests (from Test Case 6)
- [ ] Click "Approve" on a request
- [ ] Verify status changes to "Approved"
- [ ] Verify reviewed_by = current user
- [ ] Verify reviewed_at timestamp
- [ ] Check processed requests list

**Expected Result**: ✅ Leave approved successfully

#### Test Case 13: Leave Rejection
- [ ] Find another pending request
- [ ] Click "Reject"
- [ ] Verify status = "Rejected"
- [ ] Verify appears in processed list

**Expected Result**: ✅ Leave rejected successfully

#### Test Case 14: Holiday Management
- [ ] Click "Holidays" tab
- [ ] Click "Add Holiday"
- [ ] Enter name: "Test Holiday"
- [ ] Select date: Next week
- [ ] Enter description: "Testing"
- [ ] Click "Save"
- [ ] Verify holiday appears in list
- [ ] Verify created_by = current user

**Expected Result**: ✅ Holiday created

#### Test Case 15: Delete Holiday
- [ ] Find test holiday
- [ ] Click delete icon
- [ ] Confirm deletion
- [ ] Verify holiday removed from list

**Expected Result**: ✅ Holiday deleted

#### Test Case 16: Payroll Export
- [ ] Click "Payroll" tab
- [ ] Select current month
- [ ] Select current year
- [ ] View preview table
- [ ] Verify all users listed
- [ ] Check regular hours column
- [ ] Check overtime hours column
- [ ] Check absence days column
- [ ] Click "Export CSV"
- [ ] Verify file downloads
- [ ] Open CSV in Excel/Sheets
- [ ] Verify Arabic text displays correctly
- [ ] Verify all columns present

**Expected Result**: ✅ CSV exported with correct data

### 4. Edge Cases & Validation Testing

#### Test Case 17: Friday Check-In Blocked
- [ ] Set system date to Friday
- [ ] Try to check-in
- [ ] Verify button is DISABLED
- [ ] Verify error message: "Friday is weekend"

**Expected Result**: ✅ Friday check-in prevented

#### Test Case 18: Outside Check-In Window
- [ ] Set time to 7:00 AM (before window)
- [ ] Verify check-in button DISABLED
- [ ] Set time to 10:00 AM (after window)
- [ ] Verify can still check-in (but marked late)

**Expected Result**: ✅ Time window enforced

#### Test Case 19: Duplicate Check-In Prevention
- [ ] Check-in once
- [ ] Try to check-in again same day
- [ ] Verify prevented by database unique constraint

**Expected Result**: ✅ Duplicate prevented

#### Test Case 20: Work Hours Calculation
- [ ] Check-in: 9:00 AM
- [ ] Check-out: 6:00 PM
- [ ] Verify total hours = 9.0
- [ ] Verify regular hours = 9.0
- [ ] Verify overtime hours = 0.0

**Expected Result**: ✅ Calculation correct

#### Test Case 21: Overtime Calculation
- [ ] Check-in: 9:00 AM
- [ ] Check-out: 8:00 PM
- [ ] Verify total hours = 11.0
- [ ] Verify regular hours = 9.0
- [ ] Verify overtime hours = 2.0

**Expected Result**: ✅ Overtime calculated correctly

### 5. Security Testing

#### Test Case 22: RLS - Employee Access
- [ ] Login as regular employee
- [ ] Try to view other employees' records
- [ ] Verify can only see own data
- [ ] Try to edit other employees' attendance
- [ ] Verify blocked by RLS

**Expected Result**: ✅ RLS enforced for employees

#### Test Case 23: RLS - Admin Access
- [ ] Login as admin
- [ ] Verify can see all employees' data
- [ ] Verify can edit any attendance record
- [ ] Verify can approve any leave request

**Expected Result**: ✅ Admin has full access

### 6. Real-Time Testing

#### Test Case 24: Real-Time Updates
- [ ] Open attendance page in two browsers
- [ ] Browser 1: Employee checks in
- [ ] Browser 2: Manager dashboard
- [ ] Verify manager sees update WITHOUT refresh
- [ ] Verify status changes real-time

**Expected Result**: ✅ Real-time updates working

### 7. Mobile Responsive Testing

#### Test Case 25: Mobile Layout
- [ ] Open on mobile device (or DevTools mobile view)
- [ ] Verify layout responsive
- [ ] Verify all buttons accessible
- [ ] Verify cards stack vertically
- [ ] Verify forms usable
- [ ] Verify tables scrollable

**Expected Result**: ✅ Mobile-friendly

### 8. Performance Testing

#### Test Case 26: Load Test
- [ ] Add 100+ attendance records
- [ ] Navigate to attendance page
- [ ] Measure load time (should be < 2 seconds)
- [ ] Check browser console for errors
- [ ] Verify pagination works

**Expected Result**: ✅ Performs well with data

### 9. Data Integrity Testing

#### Test Case 27: Points Accumulation
- [ ] Check-in on-time Day 1: +10 points
- [ ] Check-in on-time Day 2: +20 points total
- [ ] Check-in late Day 3: Still 20 points
- [ ] Verify points display correctly
- [ ] Verify points persist across sessions

**Expected Result**: ✅ Points tracked accurately

#### Test Case 28: Leave Balance Deduction
- [ ] Check initial vacation balance: 21 days
- [ ] Request 5-day leave
- [ ] Get approved
- [ ] Verify balance = 16 days
- [ ] Request another leave
- [ ] Verify balance updates

**Expected Result**: ✅ Balance calculated correctly

## 📊 Testing Summary Report Template

```
ATTENDANCE SYSTEM - TEST REPORT
Date: _______________
Tester: _______________

RESULTS:
[ ] Database Migration: PASS / FAIL
[ ] Employee Portal: PASS / FAIL
[ ] Manager Portal: PASS / FAIL
[ ] Edge Cases: PASS / FAIL
[ ] Security: PASS / FAIL
[ ] Real-Time: PASS / FAIL
[ ] Mobile: PASS / FAIL
[ ] Performance: PASS / FAIL
[ ] Data Integrity: PASS / FAIL

TOTAL TEST CASES: 28
PASSED: _____ / 28
FAILED: _____ / 28
PASS RATE: _____%

ISSUES FOUND:
1. ______________________________
2. ______________________________
3. ______________________________

RECOMMENDATIONS:
1. ______________________________
2. ______________________________
3. ______________________________

APPROVED FOR PRODUCTION: YES / NO

Signature: _______________
```

## 🔧 Manual Testing SQL Scripts

### Check Today's Attendance
```sql
SELECT 
  u.full_name,
  a.check_in,
  a.check_out,
  a.work_location,
  a.late_minutes,
  a.overtime_minutes,
  a.status
FROM attendance a
JOIN users u ON a.user_id = u.id
WHERE a.date = CURRENT_DATE
ORDER BY a.check_in;
```

### Check User Points
```sql
SELECT 
  u.full_name,
  SUM(ap.points) as total_points
FROM attendance_points ap
JOIN users u ON ap.user_id = u.id
GROUP BY u.full_name
ORDER BY total_points DESC;
```

### Check Auto-Checkouts
```sql
SELECT 
  u.full_name,
  a.date,
  a.check_in,
  a.check_out,
  a.auto_checkout
FROM attendance a
JOIN users u ON a.user_id = u.id
WHERE a.auto_checkout = true
ORDER BY a.date DESC
LIMIT 10;
```

### Manually Trigger Auto-Checkout (For Testing)
```sql
SELECT auto_checkout_missed_employees();
```

### View Pending Leave Requests
```sql
SELECT 
  u.full_name,
  lr.type,
  lr.start_date,
  lr.end_date,
  lr.days_count,
  lr.reason,
  lr.status
FROM leave_requests lr
JOIN users u ON lr.user_id = u.id
WHERE lr.status = 'pending'
ORDER BY lr.created_at;
```

---

**Note**: All test cases should be run in a test/staging environment before production deployment.

**Recommended Testing Order**:
1. Database (Test Cases 1-3)
2. Employee Portal (Test Cases 4-8)
3. Manager Portal (Test Cases 9-16)
4. Edge Cases (Test Cases 17-21)
5. Security (Test Cases 22-23)
6. Real-Time (Test Case 24)
7. Mobile (Test Case 25)
8. Performance (Test Case 26)
9. Data Integrity (Test Cases 27-28)

**Estimated Testing Time**: 2-3 hours for complete suite
