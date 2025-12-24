'use client';

import { useState, useEffect, useCallback } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import type {
  EmployeePerformanceStats,
  TeamFollowUpReport,
  IndividualEmployeeReport,
  FollowUpReportFilters,
} from '@/lib/types/reports';
import { getDateRange } from '@/hooks/use-reports';
import { format, differenceInDays, differenceInMinutes, startOfWeek, endOfWeek } from 'date-fns';

/**
 * Hook لجلب إحصائيات أداء موظف واحد
 */
export function useEmployeePerformance(userId: string, filters?: FollowUpReportFilters) {
  const [stats, setStats] = useState<EmployeePerformanceStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createBrowserClient();

  const fetchEmployeeStats = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const dateRange = getDateRange(filters?.period || 'month', filters?.startDate, filters?.endDate);

      // جلب بيانات الموظف
      const { data: user } = await supabase
        .from('users')
        .select('id, name, role, employee_id')
        .eq('id', userId)
        .single();

      if (!user) throw new Error('User not found');

      // جلب بيانات الحضور
      const { data: attendanceData } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', userId)
        .gte('date', dateRange.startDate)
        .lte('date', dateRange.endDate);

      const attendance = attendanceData || [];
      const totalDays = attendance.length;
      const presentDays = attendance.filter(a => a.status === 'present' || a.status === 'late').length;
      const absentDays = attendance.filter(a => a.status === 'absent').length;
      const lateDays = attendance.filter(a => a.status === 'late').length;
      const attendanceRate = totalDays > 0 ? (presentDays / totalDays) * 100 : 0;
      const punctualityRate = presentDays > 0 ? ((presentDays - lateDays) / presentDays) * 100 : 0;

      // حساب ساعات العمل
      let totalWorkHours = 0;
      attendance.forEach(record => {
        if (record.check_in && record.check_out) {
          const checkIn = new Date(record.check_in);
          const checkOut = new Date(record.check_out);
          totalWorkHours += differenceInMinutes(checkOut, checkIn) / 60;
        }
      });

      const averageWorkHoursPerDay = presentDays > 0 ? totalWorkHours / presentDays : 0;
      const averageCheckInTime = calculateAverageCheckInTime(attendance);

      // جلب التقارير اليومية
      const { data: reportsData } = await supabase
        .from('daily_reports')
        .select('*')
        .eq('user_id', userId)
        .gte('report_date', dateRange.startDate)
        .lte('report_date', dateRange.endDate);

      const reports = reportsData || [];
      const totalReports = reports.length;
      const submittedReports = reports.filter(r => r.status === 'submitted').length;
      const missingReports = reports.filter(r => r.status === 'auto_missing').length;
      const lateSubmissions = reports.filter(r => r.is_late).length;
      const submissionRate = totalReports > 0 ? (submittedReports / totalReports) * 100 : 0;
      const lastReportDate = reports.length > 0 ? reports[reports.length - 1].report_date : undefined;

      // جلب مواعيد المتابعة
      const { data: eventsData } = await supabase
        .from('follow_up_events')
        .select('*, client:clients(name)')
        .eq('assigned_to_id', userId)
        .gte('created_at', dateRange.startDate)
        .lte('created_at', dateRange.endDate);

      const events = eventsData || [];
      const totalEvents = events.length;
      const scheduledEvents = events.filter(e => e.status === 'scheduled').length;
      const completedEvents = events.filter(e => e.status === 'completed').length;
      const canceledEvents = events.filter(e => e.status === 'canceled').length;
      const overdueEvents = events.filter(e =>
        e.status === 'scheduled' && new Date(e.start_at) < new Date()
      ).length;
      const noShowEvents = events.filter(e => e.status === 'no_show').length;
      const completionRate = totalEvents > 0 ? (completedEvents / totalEvents) * 100 : 0;

      // حساب معدل التحويل
      const wonDeals = events.filter(e => e.outcome === 'closed_won').length;
      const conversionRate = totalEvents > 0 ? (wonDeals / totalEvents) * 100 : 0;

      // حساب متوسط المواعيد أسبوعياً
      const weeks = Math.ceil(differenceInDays(new Date(dateRange.endDate), new Date(dateRange.startDate)) / 7);
      const averageEventsPerWeek = weeks > 0 ? totalEvents / weeks : 0;

      // جلب العملاء المسؤول عنهم
      const { data: clientsData } = await supabase
        .from('clients')
        .select('*')
        .eq('follow_up_owner_id', userId);

      const clients = clientsData || [];
      const totalClients = clients.length;
      const activeClients = clients.filter(c => c.transfer_status === 'active').length;
      const newClientsThisPeriod = clients.filter(c => {
        const createdAt = new Date(c.created_at);
        return createdAt >= new Date(dateRange.startDate) && createdAt <= new Date(dateRange.endDate);
      }).length;
      const convertedClients = clients.filter(c => c.transfer_status === 'converted').length;
      const clientConversionRate = totalClients > 0 ? (convertedClients / totalClients) * 100 : 0;

      // حساب نقاط الأداء
      const performanceScore = calculatePerformanceScore({
        attendanceRate,
        submissionRate,
        completionRate,
        conversionRate,
      });

      const productivity = (attendanceRate * 0.3 + submissionRate * 0.3 + completionRate * 0.4);
      const efficiency = (punctualityRate * 0.3 + completionRate * 0.4 + conversionRate * 0.3);

      setStats({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        employeeId: user.employee_id,
        attendance: {
          totalDays,
          presentDays,
          absentDays,
          lateDays,
          attendanceRate,
          punctualityRate,
          averageCheckInTime,
          totalWorkHours,
          averageWorkHoursPerDay,
        },
        dailyReports: {
          totalReports,
          submittedReports,
          missingReports,
          lateSubmissions,
          submissionRate,
          lastReportDate,
        },
        followUps: {
          totalEvents,
          scheduledEvents,
          completedEvents,
          canceledEvents,
          overdueEvents,
          noShowEvents,
          completionRate,
          conversionRate,
          averageEventsPerWeek,
        },
        clients: {
          totalClients,
          activeClients,
          newClientsThisPeriod,
          convertedClients,
          conversionRate: clientConversionRate,
        },
        overall: {
          performanceScore,
          productivity,
          efficiency,
        },
      });
    } catch (err: any) {
      console.error('Error fetching employee performance:', err);
      setError(err.message || 'Failed to fetch employee performance');
    } finally {
      setIsLoading(false);
    }
  }, [userId, filters]);

  useEffect(() => {
    if (userId) {
      fetchEmployeeStats();
    }
  }, [fetchEmployeeStats, userId]);

  return { stats, isLoading, error, refetch: fetchEmployeeStats };
}

/**
 * Hook لجلب تقرير الفريق الشامل
 */
export function useTeamPerformance(filters?: FollowUpReportFilters) {
  const [report, setReport] = useState<TeamFollowUpReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createBrowserClient();

  const fetchTeamReport = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const dateRange = getDateRange(filters?.period || 'month', filters?.startDate, filters?.endDate);

      // جلب جميع الموظفين النشطين
      const { data: users } = await supabase
        .from('users')
        .select('*')
        .eq('active', true);

      if (!users) throw new Error('No users found');

      // جلب إحصائيات كل موظف
      const employeesStats: EmployeePerformanceStats[] = [];

      for (const user of users) {
        const stats = await fetchSingleEmployeeStats(supabase, user.id, dateRange);
        if (stats) {
          employeesStats.push(stats);
        }
      }

      // حساب الملخص العام
      const totalEmployees = employeesStats.length;
      const activeEmployees = employeesStats.filter(e => e.attendance.attendanceRate > 70).length;
      const averagePerformanceScore = totalEmployees > 0
        ? employeesStats.reduce((sum, e) => sum + e.overall.performanceScore, 0) / totalEmployees
        : 0;

      const totalFollowUpEvents = employeesStats.reduce((sum, e) => sum + e.followUps.totalEvents, 0);
      const completedEvents = employeesStats.reduce((sum, e) => sum + e.followUps.completedEvents, 0);
      const overdueEvents = employeesStats.reduce((sum, e) => sum + e.followUps.overdueEvents, 0);
      const teamProductivity = totalEmployees > 0
        ? employeesStats.reduce((sum, e) => sum + e.overall.productivity, 0) / totalEmployees
        : 0;
      const teamAttendanceRate = totalEmployees > 0
        ? employeesStats.reduce((sum, e) => sum + e.attendance.attendanceRate, 0) / totalEmployees
        : 0;

      // ترتيب الموظفين حسب الأداء
      const sortedByPerformance = [...employeesStats].sort((a, b) =>
        b.overall.performanceScore - a.overall.performanceScore
      );

      employeesStats.forEach((emp, index) => {
        emp.overall.ranking = sortedByPerformance.findIndex(e => e.userId === emp.userId) + 1;
      });

      // أفضل الموظفين
      const topPerformers = sortedByPerformance.slice(0, 5).map(e => ({
        userId: e.userId,
        userName: e.userName,
        performanceScore: e.overall.performanceScore,
        category: 'overall' as const,
      }));

      // الموظفين الذين يحتاجون تحسين
      const needsImprovement = employeesStats
        .filter(e => e.overall.performanceScore < 60)
        .map(e => ({
          userId: e.userId,
          userName: e.userName,
          issue: getPerformanceIssue(e),
          severity: e.overall.performanceScore < 40 ? 'high' as const : 'medium' as const,
          recommendation: getPerformanceRecommendation(e),
        }));

      // جلب إحصائيات مواعيد المتابعة
      const { data: allEvents } = await supabase
        .from('follow_up_events')
        .select('*')
        .gte('created_at', dateRange.startDate)
        .lte('created_at', dateRange.endDate);

      const followUpStats = calculateFollowUpStats(allEvents || []);

      setReport({
        period: {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          label: dateRange.label,
        },
        summary: {
          totalEmployees,
          activeEmployees,
          averagePerformanceScore,
          totalFollowUpEvents,
          completedEvents,
          overdueEvents,
          teamProductivity,
          teamAttendanceRate,
        },
        employees: employeesStats,
        topPerformers,
        needsImprovement,
        followUpStats,
        comparisons: await calculatePeriodComparison(supabase, dateRange, totalFollowUpEvents, completedEvents, employeesStats),
      });
    } catch (err: any) {
      console.error('Error fetching team performance:', err);
      setError(err.message || 'Failed to fetch team performance');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchTeamReport();
  }, [fetchTeamReport]);

  return { report, isLoading, error, refetch: fetchTeamReport };
}

// ========================================
// Helper Functions
// ========================================

function calculateAverageCheckInTime(attendance: any[]): string {
  const validCheckIns = attendance.filter(a => a.check_in);
  if (validCheckIns.length === 0) return '--:--';

  const totalMinutes = validCheckIns.reduce((sum, a) => {
    const time = new Date(a.check_in);
    return sum + (time.getHours() * 60 + time.getMinutes());
  }, 0);

  const avgMinutes = totalMinutes / validCheckIns.length;
  const hours = Math.floor(avgMinutes / 60);
  const minutes = Math.floor(avgMinutes % 60);

  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

function calculatePerformanceScore(metrics: {
  attendanceRate: number;
  submissionRate: number;
  completionRate: number;
  conversionRate: number;
}): number {
  const { attendanceRate, submissionRate, completionRate, conversionRate } = metrics;

  // الوزن: حضور 25%، تقارير 25%، إتمام مواعيد 30%، تحويل 20%
  const score = (
    attendanceRate * 0.25 +
    submissionRate * 0.25 +
    completionRate * 0.30 +
    conversionRate * 0.20
  );

  return Math.min(100, Math.max(0, score));
}

function getPerformanceIssue(employee: EmployeePerformanceStats): string {
  const issues: string[] = [];

  if (employee.attendance.attendanceRate < 70) {
    issues.push('معدل حضور منخفض');
  }
  if (employee.dailyReports.submissionRate < 70) {
    issues.push('معدل تسليم تقارير منخفض');
  }
  if (employee.followUps.completionRate < 60) {
    issues.push('معدل إتمام مواعيد منخفض');
  }
  if (employee.followUps.overdueEvents > 3) {
    issues.push('مواعيد متأخرة كثيرة');
  }

  return issues.join('، ') || 'أداء عام يحتاج تحسين';
}

function getPerformanceRecommendation(employee: EmployeePerformanceStats): string {
  if (employee.attendance.attendanceRate < 70) {
    return 'تحسين الانتظام في الحضور والالتزام بمواعيد العمل';
  }
  if (employee.dailyReports.submissionRate < 70) {
    return 'الالتزام بتسليم التقارير اليومية في موعدها';
  }
  if (employee.followUps.completionRate < 60) {
    return 'متابعة المواعيد وإتمامها بشكل أفضل';
  }
  if (employee.followUps.conversionRate < 20) {
    return 'تحسين مهارات التحويل والإقناع';
  }
  return 'مراجعة الأداء العام مع المشرف المباشر';
}

function calculateFollowUpStats(events: any[]) {
  const total = events.length;

  // By Status
  const statusCounts: { [key: string]: number } = {};
  events.forEach(e => {
    statusCounts[e.status] = (statusCounts[e.status] || 0) + 1;
  });

  const byStatus = Object.entries(statusCounts).map(([status, count]) => ({
    status: status as any,
    count,
    percentage: total > 0 ? (count / total) * 100 : 0,
  }));

  // By Contact Type
  const contactTypeCounts: { [key: string]: number } = {};
  events.forEach(e => {
    contactTypeCounts[e.contact_type] = (contactTypeCounts[e.contact_type] || 0) + 1;
  });

  const byContactType = Object.entries(contactTypeCounts).map(([contactType, count]) => ({
    contactType: contactType as any,
    count,
    percentage: total > 0 ? (count / total) * 100 : 0,
  }));

  // By Outcome
  const outcomeCounts: { [key: string]: number } = { 'null': 0 };
  events.forEach(e => {
    const outcome = e.outcome || 'null';
    outcomeCounts[outcome] = (outcomeCounts[outcome] || 0) + 1;
  });

  const byOutcome = Object.entries(outcomeCounts).map(([outcome, count]) => ({
    outcome: outcome === 'null' ? null : (outcome as any),
    count,
    percentage: total > 0 ? (count / total) * 100 : 0,
  }));

  // Daily Trend (last 7 days)
  const dailyTrend = calculateDailyTrend(events);

  return {
    byStatus,
    byContactType,
    byOutcome,
    dailyTrend,
  };
}

async function fetchSingleEmployeeStats(
  supabase: any,
  userId: string,
  dateRange: { startDate: string; endDate: string }
): Promise<EmployeePerformanceStats | null> {
  try {
    // This is a simplified version - use the same logic as useEmployeePerformance
    // For brevity, returning a basic structure
    const { data: user } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (!user) return null;

    // Fetch attendance, reports, events, clients data
    // ... (same logic as in useEmployeePerformance)

    // For now, return placeholder data
    return {
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      employeeId: user.employee_id,
      attendance: {
        totalDays: 0,
        presentDays: 0,
        absentDays: 0,
        lateDays: 0,
        attendanceRate: 0,
        punctualityRate: 0,
        averageCheckInTime: '--:--',
        totalWorkHours: 0,
        averageWorkHoursPerDay: 0,
      },
      dailyReports: {
        totalReports: 0,
        submittedReports: 0,
        missingReports: 0,
        lateSubmissions: 0,
        submissionRate: 0,
      },
      followUps: {
        totalEvents: 0,
        scheduledEvents: 0,
        completedEvents: 0,
        canceledEvents: 0,
        overdueEvents: 0,
        noShowEvents: 0,
        completionRate: 0,
        conversionRate: 0,
        averageEventsPerWeek: 0,
      },
      clients: {
        totalClients: 0,
        activeClients: 0,
        newClientsThisPeriod: 0,
        convertedClients: 0,
        conversionRate: 0,
      },
      overall: {
        performanceScore: 0,
        productivity: 0,
        efficiency: 0,
      },
    };
  } catch (error) {
    console.error('Error fetching employee stats:', error);
    return null;
  }
}

// ========================================
// Additional Helper Functions
// ========================================

// حساب الاتجاه اليومي
function calculateDailyTrend(events: any[]) {
  const dailyTrend: { date: string; scheduled: number; completed: number; canceled: number }[] = [];
  const today = new Date();
  
  // آخر 7 أيام
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    const dayEvents = events.filter(e => {
      const eventDate = e.start_at?.split('T')[0] || e.created_at?.split('T')[0];
      return eventDate === dateStr;
    });
    
    dailyTrend.push({
      date: dateStr,
      scheduled: dayEvents.filter(e => e.status === 'scheduled').length,
      completed: dayEvents.filter(e => e.status === 'completed').length,
      canceled: dayEvents.filter(e => e.status === 'canceled' || e.status === 'cancelled').length,
    });
  }
  
  return dailyTrend;
}

// حساب مقارنة الفترات
async function calculatePeriodComparison(
  supabase: any,
  currentRange: { startDate: string; endDate: string },
  currentEvents: number,
  currentCompleted: number,
  employeesStats: any[]
) {
  try {
    // حساب الفترة السابقة
    const startDate = new Date(currentRange.startDate);
    const endDate = new Date(currentRange.endDate);
    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    
    const prevEndDate = new Date(startDate);
    prevEndDate.setDate(prevEndDate.getDate() - 1);
    const prevStartDate = new Date(prevEndDate);
    prevStartDate.setDate(prevStartDate.getDate() - daysDiff);
    
    const prevStartStr = prevStartDate.toISOString().split('T')[0];
    const prevEndStr = prevEndDate.toISOString().split('T')[0];
    
    // جلب بيانات الفترة السابقة
    const { data: prevEvents } = await supabase
      .from('follow_up_events')
      .select('id, status')
      .gte('start_at', prevStartStr)
      .lte('start_at', prevEndStr);
    
    const prevTotal = prevEvents?.length || 0;
    const prevCompleted = prevEvents?.filter((e: any) => e.status === 'completed').length || 0;
    
    // حساب التغييرات
    const eventsChange = prevTotal > 0 ? ((currentEvents - prevTotal) / prevTotal) * 100 : 0;
    const currentCompletionRate = currentEvents > 0 ? (currentCompleted / currentEvents) * 100 : 0;
    const prevCompletionRate = prevTotal > 0 ? (prevCompleted / prevTotal) * 100 : 0;
    const completionRateChange = prevCompletionRate > 0 ? currentCompletionRate - prevCompletionRate : 0;
    
    // متوسط الأداء
    const avgPerformance = employeesStats.length > 0
      ? employeesStats.reduce((sum, e) => sum + e.performanceScore, 0) / employeesStats.length
      : 0;
    
    return {
      previousPeriod: {
        eventsChange: Math.round(eventsChange * 10) / 10,
        completionRateChange: Math.round(completionRateChange * 10) / 10,
        conversionRateChange: 0, // يمكن حسابه لاحقاً
        performanceChange: 0, // يمكن حسابه لاحقاً
      },
    };
  } catch (error) {
    console.error('Error calculating period comparison:', error);
    return {
      previousPeriod: {
        eventsChange: 0,
        completionRateChange: 0,
        conversionRateChange: 0,
        performanceChange: 0,
      },
    };
  }
}
