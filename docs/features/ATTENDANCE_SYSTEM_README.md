# Comprehensive Employee Attendance System

## 📋 Overview

A robust and feature-rich attendance management system built with Next.js, TypeScript, and Supabase. The system provides two distinct interfaces based on user roles (Employee and Manager/Admin) with comprehensive tracking, analytics, and payroll integration.

## ✨ Key Features

### 🎯 Core Business Logic

- **Standard Work Schedule**: 9:00 AM to 6:00 PM (configurable via shifts)
- **Work Days**: All days except Friday (Weekend: Friday)
- **Check-In Window**: 8:00 AM - 9:00 AM
- **Automatic Lateness Calculation**: Any check-in after 9:00 AM
- **Auto-Checkout Penalty**: Automatically logs checkout at 4:00 PM if employee forgets to check out by 6:00 PM
- **Overtime Tracking**: All hours after 6:00 PM counted as overtime
- **Hybrid Work Support**: Office, Remote, or Client Visit locations

## 👤 Part 1: Employee Features

### Live Status & Actions
- ✅ Check-In button (available 8:00 AM - 9:00 AM only)
- ✅ Check-Out button (available after check-in until 6:00 PM)
- ✅ Work location selection (Office/Remote/Client Visit)
- ✅ Current status display with timestamps
- ✅ Live running timer showing today's total hours
- ✅ Late status indicator with minutes late

### Personal Analytics & Comparison
- ✅ Total hours this week vs last week with trend indicators
- ✅ Total hours this month vs last month with comparison
- ✅ Absence count for the current month
- ✅ Late days tracking
- ✅ On-time check-in count
- ✅ Overtime hours this month

### Gamification System
- ✅ Points system for on-time check-ins
- ✅ Achievement badges:
  - Perfect Attendance (no absences)
  - Punctuality Champion (20+ on-time days)
  - Star of the Month (200+ points)
- ✅ Visual progress indicators

### Leave Management
- ✅ Request leave interface (Vacation/Sick/Personal/Emergency)
- ✅ Leave request status tracking (Pending/Approved/Rejected)
- ✅ Leave balance display (Vacation: 21 days, Sick: 14 days)
- ✅ Leave days calculator
- ✅ Date range picker

## 👔 Part 2: Manager/Admin Features

### Team Overview Dashboard
- ✅ Real-time "Who's In" widget showing all team members' current status
- ✅ Live employee cards with:
  - Check-in/out times
  - Work location
  - Status badges
  - Profile pictures

### Advanced Analytics
- ✅ **Punctuality Rate**: Percentage of on-time check-ins
- ✅ **Absence Rate**: Team-wide absence tracking
- ✅ **Work Trends**: Distribution charts
  - Remote work percentage
  - Office work percentage
  - Client visit percentage
- ✅ **Burnout Predictor**: Flags employees with:
  - Excessive overtime (>40 hours/month)
  - Working on off-days (Fridays)
  - Frequent absences (>3 days/month)

### Attendance & Roster Management
- ✅ **Manual Adjustment**: Edit attendance records with reason logging
- ✅ **Adjustment History**: Track all manual changes
- ✅ **Holiday Management**: Define company-wide public holidays
- ✅ **Shift Management**: Create and assign different work schedules
  - Custom start/end times
  - Flexible check-in windows
  - Shift-specific rules

### Leave Approval
- ✅ Queue of pending leave requests
- ✅ One-click approve/reject functionality
- ✅ Leave history tracking
- ✅ Reviewer information

### Payroll Integration
- ✅ **Export Function**: Generate monthly payroll reports (CSV)
- ✅ **Report Includes**:
  - Total regular hours worked
  - Total overtime hours
  - Total absence days
  - Total paid leave days
  - Late days count
  - Gamification points
- ✅ Month/Year selector
- ✅ Employee-wise breakdown

## 🗄️ Database Schema

### Tables Created

1. **attendance** (extended)
   - work_location (office/remote/client_visit)
   - late_minutes (auto-calculated)
   - overtime_minutes (auto-calculated)
   - is_late (boolean flag)
   - auto_checkout (penalty flag)
   - work_hours, regular_hours, overtime_hours (intervals)
   - points (gamification)

2. **shifts**
   - Configurable work schedules
   - Custom time windows
   - Default shift support

3. **user_shifts**
   - Assign shifts to employees
   - Date-effective assignments

4. **holidays**
   - Company-wide holidays
   - Excluded from work day calculations

5. **attendance_adjustments**
   - Audit trail for manual changes
   - Reason logging
   - Old/new value tracking

6. **attendance_points**
   - Gamification points history
   - Reason for award
   - Date-based tracking

7. **leave_requests** (extended)
   - days_count (auto-calculated)
   - Type, status, reviewer tracking

### Database Functions

- `get_user_shift()`: Retrieve active shift for user
- `calculate_late_minutes()`: Auto-calculate lateness
- `calculate_overtime_minutes()`: Auto-calculate overtime
- `calculate_work_hours_interval()`: Calculate work hours breakdown
- `auto_checkout_missed_employees()`: Penalty system
- `update_attendance_calculations()`: Trigger for auto-calculations
- `award_attendance_points()`: Gamification trigger

## 📁 File Structure

```
src/
├── app/
│   └── (app)/
│       └── attendance/
│           └── page.tsx                    # Main attendance page with role detection
├── components/
│   └── attendance/
│       ├── employee-dashboard.tsx          # Employee-facing dashboard
│       ├── manager-dashboard.tsx           # Manager-facing dashboard
│       ├── team-overview.tsx               # Live team status widget
│       ├── analytics-dashboard.tsx         # Advanced analytics charts
│       ├── attendance-management.tsx       # Manual attendance editing
│       ├── leave-approval.tsx              # Leave request queue
│       ├── payroll-export.tsx              # Payroll report generator
│       ├── holiday-management.tsx          # Holiday CRUD
│       └── shift-management.tsx            # Shift configuration
├── lib/
│   ├── types.ts                            # TypeScript definitions
│   └── attendance-utils.ts                 # Utility functions & calculations
└── supabase/
    └── migrations/
        └── 011_comprehensive_attendance_system.sql  # Database migration

```

## 🚀 Installation & Setup

### 1. Apply Database Migration

Run the migration in your Supabase SQL editor:

```sql
-- Execute file: supabase/migrations/011_comprehensive_attendance_system.sql
```

### 2. Install Dependencies

All required dependencies are already included in your package.json:
- date-fns (date handling)
- Radix UI components
- Supabase client

### 3. Usage

Navigate to `/attendance` route. The system automatically detects:
- **Employees**: See employee dashboard
- **Managers/Admins**: See manager dashboard with full team view

## 🎮 How to Use

### For Employees:

1. **Check-In**:
   - Visit attendance page between 8:00 AM - 9:00 AM
   - Select work location (Office/Remote/Client Visit)
   - Click "Check-In" button

2. **Check-Out**:
   - Click "Check-Out" button before 6:00 PM
   - After 6:00 PM counts as overtime
   - Forgetting to check out = automatic 4:00 PM logout

3. **Request Leave**:
   - Click "Request Leave" button
   - Select leave type and dates
   - Provide reason (optional)
   - Submit for approval

4. **Track Performance**:
   - View weekly/monthly hour comparisons
   - Check accumulated points
   - Monitor attendance trends

### For Managers:

1. **Monitor Team**:
   - View real-time team status
   - Check who's in office/remote/absent
   - Identify late arrivals

2. **Review Analytics**:
   - Check punctuality rates
   - Monitor work location trends
   - Identify at-risk employees

3. **Manage Attendance**:
   - Manually adjust records with reason
   - Define holidays
   - Assign custom shifts

4. **Approve Leaves**:
   - Review pending requests
   - Approve or reject with one click

5. **Export Payroll**:
   - Select month/year
   - Download CSV with all data
   - Import to payroll system

## 🔧 Configuration

### Work Schedule

Default configuration in `DEFAULT_SHIFT`:
```typescript
{
  START_TIME: '09:00',
  END_TIME: '18:00',
  CHECK_IN_WINDOW_START: '08:00',
  CHECK_IN_WINDOW_END: '09:00',
  AUTO_CHECKOUT_TIME: '16:00',
}
```

### Gamification Points

```typescript
{
  ON_TIME_CHECK_IN: 10,
  PERFECT_WEEK: 50,
  PERFECT_MONTH: 200,
  NO_ABSENCES_MONTH: 100,
}
```

### Leave Balances

Set in users table:
- `vacation_balance`: 21 days (default)
- `sick_leave_balance`: 14 days (default)

## 🔐 Row Level Security (RLS)

All tables have RLS enabled with policies:
- Employees can view/edit only their own data
- Admins can view/edit all data
- Proper audit trails maintained

## 📊 Key Metrics Tracked

1. **Individual**:
   - Hours worked (weekly/monthly)
   - Late arrivals
   - Absences
   - Overtime
   - Points earned

2. **Team**:
   - Punctuality rate
   - Absence rate
   - Work location distribution
   - Average overtime
   - At-risk employees

## ⚡ Auto-Calculations

The system automatically:
- Calculates late minutes on check-in
- Calculates overtime on check-out
- Breaks down work hours (regular vs overtime)
- Awards points for on-time arrivals
- Applies auto-checkout penalty at 6:00 PM
- Counts leave days

## 🎯 Business Rules Implemented

✅ Check-in only between 8:00 AM - 9:00 AM
✅ Late = any check-in after 9:00 AM  
✅ Auto-checkout at 4:00 PM if not checked out by 6:00 PM
✅ Overtime = hours after 6:00 PM
✅ Friday is weekend (no work)
✅ Holidays excluded from work days
✅ Points awarded for on-time arrivals
✅ Shift-based rule adaptation

## 🔄 Future Enhancements (Ready to Implement)

- Advanced analytics charts (Chart.js/Recharts)
- Mobile app notifications
- QR code check-in
- Geolocation verification
- Biometric integration
- Team performance comparisons
- Automated email reports
- Multi-language support expansion

## 📝 Notes

- All times are stored in UTC and converted for display
- Arabic (RTL) UI fully supported
- Real-time updates via Supabase subscriptions
- Responsive design for mobile/tablet/desktop
- Optimized queries with proper indexing

## 🆘 Support

For issues or questions:
1. Check database migration completed successfully
2. Verify RLS policies are active
3. Ensure user has proper role assigned
4. Check browser console for errors

## 📜 License

Part of the XFuse Marketing Management System

---

**Built with**: Next.js 14, TypeScript, Supabase, Tailwind CSS, Radix UI
**Last Updated**: 2025-11-17
