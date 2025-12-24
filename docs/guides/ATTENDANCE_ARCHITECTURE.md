# Attendance System Architecture

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                 │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌────────────────────┐              ┌──────────────────────────┐  │
│  │  Employee Portal   │              │   Manager Portal         │  │
│  ├────────────────────┤              ├──────────────────────────┤  │
│  │ • Check-In/Out     │              │ • Team Overview          │  │
│  │ • Live Timer       │              │ • Analytics Dashboard    │  │
│  │ • Work Location    │              │ • Attendance Management  │  │
│  │ • Leave Requests   │              │ • Leave Approval         │  │
│  │ • Personal Stats   │              │ • Holiday Management     │  │
│  │ • Gamification     │              │ • Shift Configuration    │  │
│  └────────────────────┘              │ • Payroll Export         │  │
│           │                           └──────────────────────────┘  │
│           │                                      │                   │
│           └──────────────┬───────────────────────┘                   │
│                          │                                           │
└──────────────────────────┼───────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    COMPONENTS LAYER                                  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌───────────────────────────────────────────────────────────────┐ │
│  │         attendance/page.tsx (Role Detection)                   │ │
│  └───────────────────────────────────────────────────────────────┘ │
│                     │                        │                       │
│         ┌───────────┴────────┐   ┌──────────┴──────────┐           │
│         ▼                    ▼   ▼                      ▼           │
│  ┌─────────────┐    ┌──────────────┐         ┌──────────────────┐ │
│  │  Employee   │    │   Manager    │         │  Shared          │ │
│  │  Dashboard  │    │   Dashboard  │         │  Components      │ │
│  └─────────────┘    └──────────────┘         └──────────────────┘ │
│         │                    │                         │            │
│         │           ┌────────┴────────┐               │            │
│         │           ▼                 ▼               │            │
│         │    ┌──────────┐    ┌──────────────┐        │            │
│         │    │  Team    │    │  Analytics   │        │            │
│         │    │ Overview │    │  Dashboard   │        │            │
│         │    └──────────┘    └──────────────┘        │            │
│         │                                             │            │
│         │           ┌─────────────────────────────────┤            │
│         │           │                                 │            │
│         │           ▼                                 ▼            │
│         │    ┌──────────────┐              ┌──────────────────┐  │
│         │    │ Attendance   │              │ Leave Approval   │  │
│         │    │ Management   │              │                  │  │
│         │    └──────────────┘              └──────────────────┘  │
│         │                                                         │
│         │    ┌──────────────┐              ┌──────────────────┐  │
│         │    │   Holiday    │              │   Shift          │  │
│         │    │  Management  │              │  Management      │  │
│         │    └──────────────┘              └──────────────────┘  │
│         │                                                         │
│         │              ┌──────────────────┐                       │
│         │              │   Payroll        │                       │
│         │              │   Export         │                       │
│         │              └──────────────────┘                       │
│         │                                                         │
└─────────┼─────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      UTILITIES LAYER                                 │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  attendance-utils.ts                                         │   │
│  ├─────────────────────────────────────────────────────────────┤   │
│  │ • Time Validation Functions                                  │   │
│  │ • Calculation Functions (late, overtime, hours)             │   │
│  │ • Statistics Calculators                                     │   │
│  │ • Report Generators                                          │   │
│  │ • Helper Functions (formatting, labels)                      │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  types.ts                                                    │   │
│  ├─────────────────────────────────────────────────────────────┤   │
│  │ • Attendance, Shift, Holiday, LeaveRequest                  │   │
│  │ • Stats interfaces                                           │   │
│  │ • Enums and type definitions                                │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                       │
└───────────────────────────────┬───────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      DATABASE LAYER (Supabase)                       │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │  Tables                                                     │    │
│  ├────────────────────────────────────────────────────────────┤    │
│  │  • attendance (extended)                                    │    │
│  │  • shifts                                                   │    │
│  │  • user_shifts                                              │    │
│  │  • holidays                                                 │    │
│  │  • attendance_adjustments                                   │    │
│  │  • attendance_points                                        │    │
│  │  • leave_requests (extended)                                │    │
│  │  • users (existing)                                         │    │
│  └────────────────────────────────────────────────────────────┘    │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │  Functions & Triggers                                       │    │
│  ├────────────────────────────────────────────────────────────┤    │
│  │  • get_user_shift()                                         │    │
│  │  • calculate_late_minutes()                                 │    │
│  │  • calculate_overtime_minutes()                             │    │
│  │  • calculate_work_hours_interval()                          │    │
│  │  • auto_checkout_missed_employees()                         │    │
│  │  • update_attendance_calculations() [TRIGGER]              │    │
│  │  • award_attendance_points() [TRIGGER]                      │    │
│  │  • calculate_leave_days() [TRIGGER]                         │    │
│  └────────────────────────────────────────────────────────────┘    │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │  Security (RLS Policies)                                    │    │
│  ├────────────────────────────────────────────────────────────┤    │
│  │  • User-level access policies                               │    │
│  │  • Admin-level access policies                              │    │
│  │  • Audit trail protection                                   │    │
│  └────────────────────────────────────────────────────────────┘    │
│                                                                       │
└─────────────────────────────────────────────────────────────────────┘
```

## Data Flow Diagrams

### Check-In Flow

```
Employee Action          →  Validation           →  Database            →  UI Update
┌─────────────┐         ┌──────────────┐       ┌──────────────┐       ┌───────────┐
│ Click       │         │ • Time check │       │ INSERT       │       │ Show      │
│ "Check-In"  │────────▶│ • Day check  │──────▶│ attendance   │──────▶│ status    │
│ + Location  │         │ • Duplicate  │       │              │       │ + timer   │
└─────────────┘         └──────────────┘       └──────────────┘       └───────────┘
                               │                       │
                               │                       ▼
                               │               ┌──────────────┐
                               └──────────────▶│ Calculate    │
                                               │ late_minutes │
                                               └──────────────┘
                                                       │
                                                       ▼
                                               ┌──────────────┐
                                               │ Award points │
                                               │ (if on-time) │
                                               └──────────────┘
```

### Auto-Checkout Flow

```
Time: 6:05 PM            →  Check Records       →  Auto-Checkout       →  Penalty
┌─────────────┐         ┌──────────────┐       ┌──────────────┐       ┌───────────┐
│ Scheduled   │         │ Find users   │       │ Set checkout │       │ Checkout  │
│ cron job    │────────▶│ with no      │──────▶│ time to      │──────▶│ = 4:00 PM │
│ runs        │         │ check-out    │       │ 4:00 PM      │       │ penalty   │
└─────────────┘         └──────────────┘       └──────────────┘       └───────────┘
                                                       │
                                                       ▼
                                               ┌──────────────┐
                                               │ Set flag:    │
                                               │ auto_checkout│
                                               │ = true       │
                                               └──────────────┘
```

### Leave Approval Flow

```
Employee Request         →  Manager Review      →  Database Update     →  Notification
┌─────────────┐         ┌──────────────┐       ┌──────────────┐       ┌───────────┐
│ Submit      │         │ View pending │       │ UPDATE       │       │ Email to  │
│ leave       │────────▶│ requests     │──────▶│ leave_       │──────▶│ employee  │
│ request     │         │              │       │ requests     │       │           │
└─────────────┘         └──────────────┘       └──────────────┘       └───────────┘
                               │                       │
                               │                       │
                               ▼                       ▼
                        ┌──────────────┐       ┌──────────────┐
                        │ Approve or   │       │ Set reviewer │
                        │ Reject       │       │ & timestamp  │
                        └──────────────┘       └──────────────┘
```

### Payroll Export Flow

```
Manager Action           →  Data Aggregation    →  CSV Generation      →  Download
┌─────────────┐         ┌──────────────┐       ┌──────────────┐       ┌───────────┐
│ Select      │         │ Query all    │       │ Format data  │       │ Save to   │
│ month/year  │────────▶│ attendance   │──────▶│ as CSV       │──────▶│ local     │
│ Click export│         │ for period   │       │              │       │ file      │
└─────────────┘         └──────────────┘       └──────────────┘       └───────────┘
                               │
                               ▼
                        ┌──────────────┐
                        │ Calculate:   │
                        │ • Reg hours  │
                        │ • Overtime   │
                        │ • Absences   │
                        │ • Leaves     │
                        │ • Late days  │
                        └──────────────┘
```

## Component Hierarchy

```
attendance/page.tsx
│
├─ EmployeeDashboard
│  ├─ Live Status Card
│  │  ├─ Clock Display
│  │  ├─ Check-In Button
│  │  ├─ Check-Out Button
│  │  ├─ Work Location Selector
│  │  └─ Live Timer
│  │
│  ├─ Analytics Cards (4)
│  │  ├─ Weekly Hours
│  │  ├─ Monthly Hours
│  │  ├─ Absence Days
│  │  └─ Points
│  │
│  ├─ Performance Card
│  │  ├─ On-time Progress
│  │  └─ Overtime Progress
│  │
│  ├─ Leave Management Card
│  │  ├─ Request Dialog
│  │  ├─ Request List
│  │  └─ Balance Display
│  │
│  └─ Gamification Card
│     └─ Achievement Badges
│
└─ ManagerDashboard
   ├─ Quick Stats (6 cards)
   │
   ├─ Tab Navigation
   │
   ├─ TeamOverview
   │  ├─ KPI Cards (4)
   │  ├─ Who's In Widget
   │  ├─ Work Trends
   │  └─ Burnout Predictor
   │
   ├─ AnalyticsDashboard
   │  └─ Charts (placeholder)
   │
   ├─ AttendanceManagement
   │  ├─ Calendar Selector
   │  ├─ Records List
   │  └─ Adjustment Dialog
   │
   ├─ LeaveApproval
   │  ├─ Pending Queue
   │  └─ History List
   │
   ├─ HolidayManagement
   │  ├─ Add Dialog
   │  └─ Holiday List
   │
   ├─ ShiftManagement
   │  └─ Shift Configuration
   │
   └─ PayrollExport
      ├─ Month/Year Selector
      ├─ Preview Table
      └─ Export Button
```

## Database Schema Relationships

```
users
  │
  ├──< attendance (many-to-one)
  │    ├── work_location
  │    ├── late_minutes
  │    ├── overtime_minutes
  │    └── points
  │
  ├──< user_shifts (many-to-one)
  │    └──> shifts (many-to-one)
  │
  ├──< leave_requests (many-to-one)
  │    └── reviewed_by ──> users (one-to-one)
  │
  ├──< attendance_adjustments (many-to-one via attendance)
  │    └── adjusted_by ──> users (one-to-one)
  │
  └──< attendance_points (many-to-one)
```

## Automation & Triggers

```
┌─────────────────────────────────────────────────────────────┐
│                    AUTOMATED PROCESSES                       │
└─────────────────────────────────────────────────────────────┘

INSERT/UPDATE attendance
        │
        ▼
┌──────────────────┐
│ BEFORE TRIGGER   │
│ Calculate:       │
│ • late_minutes   │
│ • overtime_mins  │
│ • work_hours     │
│ • regular_hours  │
│ • overtime_hours │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ AFTER TRIGGER    │
│ Award points if: │
│ • On-time        │
│ • Perfect week   │
│ • Perfect month  │
└──────────────────┘

DAILY at 6:05 PM
        │
        ▼
┌──────────────────┐
│ CRON JOB         │
│ auto_checkout_   │
│ missed_employees │
│                  │
│ Sets checkout to │
│ 4:00 PM if       │
│ forgotten        │
└──────────────────┘
```

## Security Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    ROW LEVEL SECURITY                        │
└─────────────────────────────────────────────────────────────┘

Request
   │
   ▼
┌──────────────┐
│ Auth Check   │
│ (Supabase)   │
└──────┬───────┘
       │
       ▼
┌──────────────┐         ┌──────────────┐
│ Role Check   │────────▶│ If Employee: │
│              │         │ Own data only│
└──────┬───────┘         └──────────────┘
       │
       │                 ┌──────────────┐
       └────────────────▶│ If Admin:    │
                         │ All data     │
                         └──────────────┘
```

---

This architecture ensures:
- ✅ Separation of concerns
- ✅ Scalability
- ✅ Maintainability
- ✅ Security
- ✅ Performance
- ✅ Real-time updates
