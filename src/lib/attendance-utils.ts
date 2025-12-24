import { format, parseISO, startOfWeek, endOfWeek, startOfMonth, endOfMonth, differenceInMinutes, addHours, isFriday, isWithinInterval } from 'date-fns';
import { Attendance, AttendanceStats, TeamAttendanceStats, PayrollExportData, AttendanceSettings } from './types';

// ========================================
// CONSTANTS
// ========================================

export const WORK_DAYS = [0, 1, 2, 3, 4, 6]; // All days except Friday (5)
export const WEEKEND_DAY = 5; // Friday

export const DEFAULT_SHIFT = {
  START_TIME: '09:00',
  END_TIME: '18:00',
  CHECK_IN_WINDOW_START: '08:00',
  CHECK_IN_WINDOW_END: '09:00',
  AUTO_CHECKOUT_TIME: '16:00',
};

export const POINTS = {
  ON_TIME_CHECK_IN: 10,
  PERFECT_WEEK: 50,
  PERFECT_MONTH: 200,
  NO_ABSENCES_MONTH: 100,
};

// ========================================
// LATE HOURS TO ABSENCE DAYS CONVERSION
// كل 8 ساعات تأخير = 4 أيام غياب (معدل 2 ساعة تأخير = 1 يوم غياب)
// ========================================
export const LATE_TO_ABSENCE_CONFIG = {
  LATE_HOURS_FOR_CONVERSION: 8, // عدد ساعات التأخير المطلوبة
  ABSENCE_DAYS_EQUIVALENT: 4,  // عدد أيام الغياب المقابلة
  HOURS_PER_ABSENCE_DAY: 2,    // كل 2 ساعة تأخير = 1 يوم غياب
};

// ========================================
// SETTINGS-BASED UTILITIES
// دوال تستخدم الإعدادات المخصصة
// ========================================

/**
 * التحقق مما إذا كان اليوم يوم عمل بناءً على الإعدادات
 */
export function isWorkDayCustom(date: Date, settings?: AttendanceSettings | null): boolean {
  if (!settings || !settings.work_days) {
    return !isFriday(date);
  }
  const workDays = Array.isArray(settings.work_days) 
    ? settings.work_days 
    : JSON.parse(settings.work_days as unknown as string);
  return workDays.includes(date.getDay());
}

/**
 * التحقق مما إذا كان الوقت ضمن نافذة تسجيل الحضور
 */
export function isWithinCheckInWindowCustom(time: Date, settings?: AttendanceSettings | null): boolean {
  if (!settings) {
    return isWithinCheckInWindow(time);
  }

  const hours = time.getHours();
  const minutes = time.getMinutes();
  const totalMinutes = hours * 60 + minutes;

  const [startHour, startMin] = settings.check_in_start_time.split(':').map(Number);
  const [endHour, endMin] = settings.check_in_end_time.split(':').map(Number);

  const startTotalMinutes = startHour * 60 + startMin;
  const endTotalMinutes = endHour * 60 + endMin;

  return totalMinutes >= startTotalMinutes && totalMinutes <= endTotalMinutes;
}

/**
 * الحصول على أسماء أيام العمل
 */
export function getWorkDayNames(settings?: AttendanceSettings | null): string {
  const dayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  
  if (!settings || !settings.work_days) {
    return 'الأحد - السبت (ما عدا الجمعة)';
  }

  const workDays = Array.isArray(settings.work_days) 
    ? settings.work_days 
    : JSON.parse(settings.work_days as unknown as string);
    
  const workDayLabels = workDays
    .sort((a: number, b: number) => a - b)
    .map((day: number) => dayNames[day])
    .join(', ');

  return workDayLabels || 'لا توجد أيام عمل محددة';
}

/**
 * التحقق من الانصراف المبكر
 */
export function isEarlyCheckout(checkOutTime: string, shiftEndTime: string = '17:00'): boolean {
  const checkOut = new Date(checkOutTime);
  const [endHour, endMin] = shiftEndTime.split(':').map(Number);
  
  const checkOutMinutes = checkOut.getHours() * 60 + checkOut.getMinutes();
  const endMinutes = endHour * 60 + endMin;
  
  return checkOutMinutes < endMinutes;
}

// ========================================
// TIME UTILITIES
// ========================================

export function isWorkDay(date: Date): boolean {
  return !isFriday(date);
}

export function isWithinCheckInWindow(time: Date): boolean {
  const hours = time.getHours();
  const minutes = time.getMinutes();
  const totalMinutes = hours * 60 + minutes;
  
  // 8:00 AM = 480 minutes, 9:00 AM = 540 minutes
  return totalMinutes >= 480 && totalMinutes <= 540;
}

export function isCheckOutAvailable(checkInTime: string | null, currentTime: Date): boolean {
  if (!checkInTime) return false;
  
  const hours = currentTime.getHours();
  const minutes = currentTime.getMinutes();
  const totalMinutes = hours * 60 + minutes;
  
  // Available until 6:00 PM (1080 minutes)
  return totalMinutes <= 1080;
}

export function calculateLateMinutes(checkInTime: string, shiftStartTime: string = '09:00'): number {
  const checkIn = parseISO(checkInTime);
  const [startHour, startMinute] = shiftStartTime.split(':').map(Number);
  
  const shiftStart = new Date(checkIn);
  shiftStart.setHours(startHour, startMinute, 0, 0);
  
  const lateMinutes = differenceInMinutes(checkIn, shiftStart);
  return lateMinutes > 0 ? lateMinutes : 0;
}

export function calculateOvertimeMinutes(checkOutTime: string, shiftEndTime: string = '18:00'): number {
  const checkOut = parseISO(checkOutTime);
  const [endHour, endMinute] = shiftEndTime.split(':').map(Number);
  
  const shiftEnd = new Date(checkOut);
  shiftEnd.setHours(endHour, endMinute, 0, 0);
  
  const overtimeMinutes = differenceInMinutes(checkOut, shiftEnd);
  return overtimeMinutes > 0 ? overtimeMinutes : 0;
}

export function calculateWorkHours(checkIn: string, checkOut: string): {
  totalHours: number;
  regularHours: number;
  overtimeHours: number;
} {
  const checkInDate = parseISO(checkIn);
  const checkOutDate = parseISO(checkOut);
  
  const totalMinutes = differenceInMinutes(checkOutDate, checkInDate);
  const totalHours = totalMinutes / 60;
  
  const overtimeMinutes = calculateOvertimeMinutes(checkOut);
  const overtimeHours = overtimeMinutes / 60;
  const regularHours = totalHours - overtimeHours;
  
  return {
    totalHours: parseFloat(totalHours.toFixed(2)),
    regularHours: parseFloat(regularHours.toFixed(2)),
    overtimeHours: parseFloat(overtimeHours.toFixed(2)),
  };
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

export function intervalToHours(interval: string | null | undefined): number {
  if (!interval) return 0;
  
  // Parse PostgreSQL interval format (e.g., "08:30:00" or "1 day 02:30:00")
  const match = interval.match(/(?:(\d+) day[s]? )?(\d+):(\d+):(\d+)/);
  if (!match) return 0;
  
  const days = parseInt(match[1] || '0');
  const hours = parseInt(match[2]);
  const minutes = parseInt(match[3]);
  
  return days * 24 + hours + minutes / 60;
}

// ========================================
// STATISTICS CALCULATIONS
// ========================================

export function calculateAttendanceStats(
  attendanceRecords: Attendance[],
  userId: string | undefined
): AttendanceStats {
  // Return empty stats if userId is undefined
  if (!userId || !attendanceRecords || attendanceRecords.length === 0) {
    return {
      total_hours_this_week: 0,
      total_hours_last_week: 0,
      total_hours_this_month: 0,
      total_hours_last_month: 0,
      absence_days_this_month: 0,
      late_count_this_month: 0,
      on_time_count_this_month: 0,
      total_points: 0,
      overtime_hours_this_month: 0,
    };
  }

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 6 }); // Week starts on Saturday
  const weekEnd = endOfWeek(now, { weekStartsOn: 6 });
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  
  const lastWeekStart = startOfWeek(addHours(weekStart, -24 * 7), { weekStartsOn: 6 });
  const lastWeekEnd = endOfWeek(addHours(weekStart, -24 * 7), { weekStartsOn: 6 });
  const lastMonthStart = startOfMonth(addHours(monthStart, -24 * 30));
  const lastMonthEnd = endOfMonth(addHours(monthStart, -24 * 30));
  
  const userRecords = attendanceRecords.filter(r => r && r.user_id === userId);
  
  const thisWeekRecords = userRecords.filter(r => {
    const date = parseISO(r.date);
    return isWithinInterval(date, { start: weekStart, end: weekEnd });
  });
  
  const lastWeekRecords = userRecords.filter(r => {
    const date = parseISO(r.date);
    return isWithinInterval(date, { start: lastWeekStart, end: lastWeekEnd });
  });
  
  const thisMonthRecords = userRecords.filter(r => {
    const date = parseISO(r.date);
    return isWithinInterval(date, { start: monthStart, end: monthEnd });
  });
  
  const lastMonthRecords = userRecords.filter(r => {
    const date = parseISO(r.date);
    return isWithinInterval(date, { start: lastMonthStart, end: lastMonthEnd });
  });
  
  const calculateTotalHours = (records: Attendance[]) => {
    return records.reduce((total, record) => {
      return total + intervalToHours(record.work_hours);
    }, 0);
  };
  
  const absenceCount = thisMonthRecords.filter(r => r.status === 'absent').length;
  const lateCount = thisMonthRecords.filter(r => r.is_late).length;
  const onTimeCount = thisMonthRecords.filter(r => r.check_in && !r.is_late).length;
  
  const totalPoints = userRecords.reduce((sum, r) => sum + (r.points || 0), 0);
  
  const overtimeHours = thisMonthRecords.reduce((total, record) => {
    return total + intervalToHours(record.overtime_hours);
  }, 0);
  
  return {
    total_hours_this_week: calculateTotalHours(thisWeekRecords),
    total_hours_last_week: calculateTotalHours(lastWeekRecords),
    total_hours_this_month: calculateTotalHours(thisMonthRecords),
    total_hours_last_month: calculateTotalHours(lastMonthRecords),
    absence_days_this_month: absenceCount,
    late_count_this_month: lateCount,
    on_time_count_this_month: onTimeCount,
    total_points: totalPoints,
    overtime_hours_this_month: parseFloat(overtimeHours.toFixed(2)),
  };
}

export function calculateTeamStats(attendanceRecords: Attendance[]): TeamAttendanceStats {
  // Guard against undefined or empty records
  if (!attendanceRecords || attendanceRecords.length === 0) {
    return {
      punctuality_rate: 0,
      absence_rate: 0,
      remote_work_rate: 0,
      office_work_rate: 0,
      client_visit_rate: 0,
      average_overtime_hours: 0,
      employees_at_risk: [],
    };
  }

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  
  const thisMonthRecords = attendanceRecords.filter(r => {
    if (!r || !r.date) return false;
    const date = parseISO(r.date);
    return isWithinInterval(date, { start: monthStart, end: monthEnd });
  });
  
  const totalRecords = thisMonthRecords.length;
  if (totalRecords === 0) {
    return {
      punctuality_rate: 0,
      absence_rate: 0,
      remote_work_rate: 0,
      office_work_rate: 0,
      client_visit_rate: 0,
      average_overtime_hours: 0,
      employees_at_risk: [],
    };
  }
  
  const onTimeRecords = thisMonthRecords.filter(r => r.check_in && !r.is_late).length;
  const absentRecords = thisMonthRecords.filter(r => r.status === 'absent').length;
  const remoteRecords = thisMonthRecords.filter(r => r.work_location === 'remote').length;
  const officeRecords = thisMonthRecords.filter(r => r.work_location === 'office').length;
  const clientRecords = thisMonthRecords.filter(r => r.work_location === 'client_visit').length;
  
  const totalOvertimeHours = thisMonthRecords.reduce((sum, r) => {
    return sum + intervalToHours(r.overtime_hours);
  }, 0);
  
  // Calculate at-risk employees
  const userOvertimeMap = new Map<string, { total: number; name: string }>();
  const userFridayWorkMap = new Map<string, { count: number; name: string }>();
  const userAbsenceMap = new Map<string, { count: number; name: string }>();
  
  thisMonthRecords.forEach(r => {
    // Skip records without user_id
    if (!r || !r.user_id) return;
    
    const overtime = intervalToHours(r.overtime_hours);
    if (overtime > 0) {
      const current = userOvertimeMap.get(r.user_id) || { total: 0, name: r.user?.name || 'Unknown' };
      userOvertimeMap.set(r.user_id, { total: current.total + overtime, name: current.name });
    }
    
    if (r.date) {
      const recordDate = parseISO(r.date);
      if (isFriday(recordDate) && r.check_in) {
        const current = userFridayWorkMap.get(r.user_id) || { count: 0, name: r.user?.name || 'Unknown' };
        userFridayWorkMap.set(r.user_id, { count: current.count + 1, name: current.name });
      }
    }
    
    if (r.status === 'absent') {
      const current = userAbsenceMap.get(r.user_id) || { count: 0, name: r.user?.name || 'Unknown' };
      userAbsenceMap.set(r.user_id, { count: current.count + 1, name: current.name });
    }
  });
  
  const employeesAtRisk: TeamAttendanceStats['employees_at_risk'] = [];
  
  userOvertimeMap.forEach((data, userId) => {
    if (data.total > 40) {
      employeesAtRisk.push({
        user_id: userId,
        user_name: data.name,
        risk_type: 'excessive_overtime',
        metric_value: parseFloat(data.total.toFixed(2)),
      });
    }
  });
  
  userFridayWorkMap.forEach((data, userId) => {
    if (data.count > 2) {
      employeesAtRisk.push({
        user_id: userId,
        user_name: data.name,
        risk_type: 'working_off_days',
        metric_value: data.count,
      });
    }
  });
  
  userAbsenceMap.forEach((data, userId) => {
    if (data.count > 3) {
      employeesAtRisk.push({
        user_id: userId,
        user_name: data.name,
        risk_type: 'frequent_absences',
        metric_value: data.count,
      });
    }
  });
  
  return {
    punctuality_rate: parseFloat(((onTimeRecords / totalRecords) * 100).toFixed(2)),
    absence_rate: parseFloat(((absentRecords / totalRecords) * 100).toFixed(2)),
    remote_work_rate: parseFloat(((remoteRecords / totalRecords) * 100).toFixed(2)),
    office_work_rate: parseFloat(((officeRecords / totalRecords) * 100).toFixed(2)),
    client_visit_rate: parseFloat(((clientRecords / totalRecords) * 100).toFixed(2)),
    average_overtime_hours: parseFloat((totalOvertimeHours / totalRecords).toFixed(2)),
    employees_at_risk: employeesAtRisk,
  };
}

export function generatePayrollExport(
  attendanceRecords: Attendance[],
  month: number,
  year: number
): PayrollExportData[] {
  if (!attendanceRecords || attendanceRecords.length === 0) {
    return [];
  }

  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = endOfMonth(monthStart);
  
  const monthRecords = attendanceRecords.filter(r => {
    if (!r || !r.date) return false;
    const date = parseISO(r.date);
    return isWithinInterval(date, { start: monthStart, end: monthEnd });
  });
  
  const userMap = new Map<string, PayrollExportData>();
  
  monthRecords.forEach(record => {
    // Skip records without user_id
    if (!record || !record.user_id) return;
    
    const userId = record.user_id;
    const userName = record.user?.name || 'Unknown';
    const employeeId = record.user?.employee_id;
    
    if (!userMap.has(userId)) {
      userMap.set(userId, {
        user_id: userId,
        user_name: userName,
        employee_id: employeeId,
        total_regular_hours: 0,
        total_overtime_hours: 0,
        total_absence_days: 0,
        total_paid_leave_days: 0,
        total_unpaid_leave_days: 0,
        late_days: 0,
        total_points: 0,
        month: format(monthStart, 'MMMM'),
        year: year,
      });
    }
    
    const userData = userMap.get(userId)!;
    
    userData.total_regular_hours += intervalToHours(record.regular_hours);
    userData.total_overtime_hours += intervalToHours(record.overtime_hours);
    
    if (record.status === 'absent') {
      userData.total_absence_days += 1;
    } else if (record.status === 'leave') {
      userData.total_paid_leave_days += 1;
    }
    
    if (record.is_late) {
      userData.late_days += 1;
    }
    
    userData.total_points += record.points || 0;
  });
  
  return Array.from(userMap.values()).map(data => ({
    ...data,
    total_regular_hours: parseFloat(data.total_regular_hours.toFixed(2)),
    total_overtime_hours: parseFloat(data.total_overtime_hours.toFixed(2)),
  }));
}

// ========================================
// STATUS HELPERS
// ========================================

export function getStatusColor(status: string): string {
  switch (status) {
    case 'present':
      return 'text-green-600 bg-green-50';
    case 'late':
      return 'text-orange-600 bg-orange-50';
    case 'absent':
      return 'text-red-600 bg-red-50';
    case 'half_day':
      return 'text-blue-600 bg-blue-50';
    case 'leave':
      return 'text-purple-600 bg-purple-50';
    default:
      return 'text-gray-600 bg-gray-50';
  }
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'present':
      return 'حاضر';
    case 'late':
      return 'متأخر';
    case 'absent':
      return 'غائب';
    case 'half_day':
      return 'نصف يوم';
    case 'leave':
      return 'إجازة';
    default:
      return status;
  }
}

export function getWorkLocationLabel(location: string): string {
  switch (location) {
    case 'office':
      return 'المكتب';
    case 'remote':
      return 'عن بُعد';
    case 'client_visit':
      return 'زيارة عميل';
    default:
      return location;
  }
}

export function getLeaveTypeLabel(type: string): string {
  switch (type) {
    case 'sick':
      return 'مرضية';
    case 'vacation':
      return 'إجازة';
    case 'personal':
      return 'شخصية';
    case 'emergency':
      return 'طارئة';
    default:
      return type;
  }
}

// ========================================
// LATE HOURS TO ABSENCE DAYS CALCULATIONS
// حساب تحويل ساعات التأخير إلى أيام غياب
// ========================================

export interface LateToAbsenceStats {
  totalLateMinutes: number;
  totalLateHours: number;
  equivalentAbsenceDays: number;
  remainingLateMinutes: number;
  remainingLateHours: number;
  progressToNextAbsenceDay: number; // النسبة المئوية للوصول ليوم غياب جديد
}

/**
 * تحويل دقائق التأخير إلى أيام غياب مكافئة
 * كل 8 ساعات تأخير = 4 أيام غياب
 */
export function calculateLateToAbsenceDays(totalLateMinutes: number): LateToAbsenceStats {
  const totalLateHours = totalLateMinutes / 60;

  // كل 2 ساعة تأخير = 1 يوم غياب (8 ساعات = 4 أيام)
  const hoursPerAbsenceDay = LATE_TO_ABSENCE_CONFIG.HOURS_PER_ABSENCE_DAY;

  const equivalentAbsenceDays = Math.floor(totalLateHours / hoursPerAbsenceDay);
  const remainingLateHours = totalLateHours % hoursPerAbsenceDay;
  const remainingLateMinutes = remainingLateHours * 60;

  // حساب النسبة المئوية للوصول ليوم غياب جديد
  const progressToNextAbsenceDay = (remainingLateHours / hoursPerAbsenceDay) * 100;

  return {
    totalLateMinutes,
    totalLateHours: parseFloat(totalLateHours.toFixed(2)),
    equivalentAbsenceDays,
    remainingLateMinutes: Math.round(remainingLateMinutes),
    remainingLateHours: parseFloat(remainingLateHours.toFixed(2)),
    progressToNextAbsenceDay: parseFloat(progressToNextAbsenceDay.toFixed(1)),
  };
}

/**
 * حساب إجمالي أيام الغياب (الفعلية + المحسوبة من التأخير)
 */
export function calculateTotalAbsenceDays(
  actualAbsenceDays: number,
  totalLateMinutes: number
): {
  actualAbsenceDays: number;
  lateBasedAbsenceDays: number;
  totalAbsenceDays: number;
  lateStats: LateToAbsenceStats;
} {
  const lateStats = calculateLateToAbsenceDays(totalLateMinutes);

  return {
    actualAbsenceDays,
    lateBasedAbsenceDays: lateStats.equivalentAbsenceDays,
    totalAbsenceDays: actualAbsenceDays + lateStats.equivalentAbsenceDays,
    lateStats,
  };
}

/**
 * حساب أيام العمل بين تاريخين (مع استبعاد العطلات)
 */
export function getWorkDaysBetweenDates(
  startDate: Date,
  endDate: Date,
  workDays: number[] = WORK_DAYS
): Date[] {
  const days: Date[] = [];
  const current = new Date(startDate);

  while (current <= endDate) {
    const dayOfWeek = current.getDay();
    if (workDays.includes(dayOfWeek)) {
      days.push(new Date(current));
    }
    current.setDate(current.getDate() + 1);
  }

  return days;
}

/**
 * حساب أيام الغياب (الأيام التي لم يسجل فيها الموظف حضور)
 */
export function calculateMissingAttendanceDays(
  attendanceRecords: Attendance[],
  userId: string,
  startDate: Date,
  endDate: Date,
  workDays: number[] = WORK_DAYS
): {
  missingDays: Date[];
  missingDaysCount: number;
  attendedDays: Date[];
  attendedDaysCount: number;
  totalWorkDays: number;
} {
  const allWorkDays = getWorkDaysBetweenDates(startDate, endDate, workDays);

  // فلترة سجلات الموظف
  const userRecords = attendanceRecords.filter(r => r.user_id === userId);

  // إنشاء قائمة بالأيام التي تم تسجيل الحضور فيها
  const attendedDatesSet = new Set(
    userRecords
      .filter(r => r.check_in) // فقط الأيام التي تم تسجيل الحضور فيها
      .map(r => r.date)
  );

  const missingDays: Date[] = [];
  const attendedDays: Date[] = [];

  allWorkDays.forEach(day => {
    const dateStr = format(day, 'yyyy-MM-dd');
    if (attendedDatesSet.has(dateStr)) {
      attendedDays.push(day);
    } else {
      // تجاهل اليوم الحالي إذا لم ينتهِ بعد
      const today = new Date();
      if (day < today || format(day, 'yyyy-MM-dd') !== format(today, 'yyyy-MM-dd')) {
        missingDays.push(day);
      }
    }
  });

  return {
    missingDays,
    missingDaysCount: missingDays.length,
    attendedDays,
    attendedDaysCount: attendedDays.length,
    totalWorkDays: allWorkDays.length,
  };
}
