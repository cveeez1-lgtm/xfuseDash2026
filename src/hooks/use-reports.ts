'use client';

import { useState, useEffect, useCallback } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import type {
  ReportStats,
  FinancialReport,
  ClientsReport,
  AttendanceReport,
  PerformanceReport,
  SalesReport,
  OverviewReport,
  ReportFilters,
} from '@/lib/types/reports';
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear, format } from 'date-fns';

// Hook للحصول على إحصائيات التقارير العامة
export function useReportStats(filters?: ReportFilters) {
  const [stats, setStats] = useState<ReportStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createBrowserClient();

  const fetchStats = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Get date range based on filter period
      const dateRange = getDateRange(filters?.period || 'month', filters?.startDate, filters?.endDate);

      // Fetch all data in parallel
      const [clientsData, invoicesData, attendanceData, usersData] = await Promise.all([
        // Clients stats
        supabase
          .from('clients')
          .select('id, transfer_status, created_at'),

        // Invoices stats
        supabase
          .from('client_invoices')
          .select('id, total_amount, paid_amount, status, approval_status, created_at'),

        // Attendance stats (today)
        supabase
          .from('attendance')
          .select('id, status, user_id, date')
          .eq('date', format(new Date(), 'yyyy-MM-dd')),

        // Users count
        supabase
          .from('users')
          .select('id, active')
          .eq('active', true),
      ]);

      // Process clients
      const clients = clientsData.data || [];
      const totalClients = clients.length;
      const activeClients = clients.filter(c => c.transfer_status === 'active').length;
      const newClients = clients.filter(c => {
        const createdAt = new Date(c.created_at);
        return createdAt >= new Date(dateRange.startDate) && createdAt <= new Date(dateRange.endDate);
      }).length;
      const convertedClients = clients.filter(c => c.transfer_status === 'converted').length;

      // Process invoices
      const invoices = invoicesData.data || [];
      const totalInvoices = invoices.length;
      const paidInvoices = invoices.filter(i => i.status === 'paid').length;
      const pendingInvoices = invoices.filter(i => i.status === 'pending' || i.status === 'partial').length;
      const overdueInvoices = invoices.filter(i => i.status === 'overdue').length;
      const totalPaidAmount = invoices
        .filter(i => i.status === 'paid' || i.status === 'partial')
        .reduce((sum, i) => sum + (i.paid_amount || 0), 0);
      const totalPendingAmount = invoices
        .filter(i => i.status === 'pending' || i.status === 'partial')
        .reduce((sum, i) => sum + (i.total_amount - i.paid_amount), 0);

      // Calculate revenue and expenses
      const totalRevenue = invoices
        .filter(i => i.approval_status === 'approved')
        .reduce((sum, i) => sum + i.total_amount, 0);

      // Get expenses
      const { data: expensesData } = await supabase
        .from('company_expenses')
        .select('amount')
        .eq('status', 'paid')
        .gte('expense_date', dateRange.startDate)
        .lte('expense_date', dateRange.endDate);

      const totalExpenses = (expensesData || []).reduce((sum, e) => sum + e.amount, 0);
      const netProfit = totalRevenue - totalExpenses;
      const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

      // Process attendance
      const attendance = attendanceData.data || [];
      const totalEmployees = usersData.data?.length || 0;
      const presentToday = attendance.filter(a => a.status === 'present' || a.status === 'late').length;
      const absentToday = attendance.filter(a => a.status === 'absent').length;
      const lateToday = attendance.filter(a => a.status === 'late').length;
      const attendanceRate = totalEmployees > 0 ? (presentToday / totalEmployees) * 100 : 0;

      setStats({
        totalClients,
        activeClients,
        newClients,
        convertedClients,
        totalRevenue,
        totalExpenses,
        netProfit,
        profitMargin,
        totalInvoices,
        paidInvoices,
        pendingInvoices,
        overdueInvoices,
        totalPaidAmount,
        totalPendingAmount,
        totalEmployees,
        presentToday,
        absentToday,
        lateToday,
        attendanceRate,
        completedTasks: 0, // Tasks tracking - سيتم تفعيله مع نظام المهام
        pendingTasks: 0,
        overdueTasks: 0,
        teamProductivity: attendanceRate, // Use attendance as productivity proxy for now
      });
    } catch (err: any) {
      console.error('Error fetching report stats:', err);
      setError(err.message || 'Failed to fetch report stats');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { stats, isLoading, error, refetch: fetchStats };
}

// Hook للحصول على التقرير المالي
export function useFinancialReport(filters?: ReportFilters) {
  const [report, setReport] = useState<FinancialReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createBrowserClient();

  const fetchReport = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const dateRange = getDateRange(filters?.period || 'month', filters?.startDate, filters?.endDate);

      // Fetch financial data
      const [invoicesData, expensesData, dealsData] = await Promise.all([
        supabase
          .from('client_invoices')
          .select('*, client:clients(name), items:invoice_items(*)')
          .gte('invoice_date', dateRange.startDate)
          .lte('invoice_date', dateRange.endDate),

        supabase
          .from('company_expenses')
          .select('*')
          .gte('expense_date', dateRange.startDate)
          .lte('expense_date', dateRange.endDate),

        supabase
          .from('client_deals')
          .select('*')
          .gte('created_at', dateRange.startDate)
          .lte('created_at', dateRange.endDate),
      ]);

      const invoices = invoicesData.data || [];
      const expenses = expensesData.data || [];
      const deals = dealsData.data || [];

      // Calculate summary
      const totalRevenue = invoices
        .filter(i => i.approval_status === 'approved')
        .reduce((sum, i) => sum + i.total_amount, 0);

      const totalExpenses = expenses
        .filter(e => e.status === 'paid')
        .reduce((sum, e) => sum + e.amount, 0);

      const netProfit = totalRevenue - totalExpenses;
      const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

      // Revenue breakdown
      const revenueByCategory: { [key: string]: number } = {};
      invoices.forEach(invoice => {
        invoice.items?.forEach((item: any) => {
          const category = item.category || 'other';
          revenueByCategory[category] = (revenueByCategory[category] || 0) + item.total_price;
        });
      });

      const revenueByCategoryArray = Object.entries(revenueByCategory).map(([category, amount]) => ({
        category,
        amount,
        percentage: totalRevenue > 0 ? (amount / totalRevenue) * 100 : 0,
      }));

      // Expenses breakdown
      const expensesByCategory: { [key: string]: number } = {};
      expenses.forEach(expense => {
        const category = expense.expense_category || 'other';
        expensesByCategory[category] = (expensesByCategory[category] || 0) + expense.amount;
      });

      const expensesByCategoryArray = Object.entries(expensesByCategory).map(([category, amount]) => ({
        category,
        amount,
        percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
      }));

      // Top expenses
      const topExpenses = expenses
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 10)
        .map(e => ({
          name: e.expense_name,
          category: e.expense_category,
          amount: e.amount,
          date: e.expense_date,
        }));

      // Invoices stats
      const invoicesStats = {
        total: invoices.length,
        paid: invoices.filter(i => i.status === 'paid').length,
        pending: invoices.filter(i => i.status === 'pending' || i.status === 'partial').length,
        overdue: invoices.filter(i => i.status === 'overdue').length,
        totalAmount: invoices.reduce((sum, i) => sum + i.total_amount, 0),
        paidAmount: invoices.reduce((sum, i) => sum + i.paid_amount, 0),
        pendingAmount: invoices.filter(i => i.status !== 'paid').reduce((sum, i) => sum + (i.total_amount - i.paid_amount), 0),
        overdueAmount: invoices.filter(i => i.status === 'overdue').reduce((sum, i) => sum + (i.total_amount - i.paid_amount), 0),
      };

      // Deals stats
      const dealsStats = {
        total: deals.length,
        won: deals.filter(d => d.deal_stage === 'won').length,
        lost: deals.filter(d => d.deal_stage === 'lost').length,
        pending: deals.filter(d => d.deal_stage !== 'won' && d.deal_stage !== 'lost').length,
        totalValue: deals.reduce((sum, d) => sum + d.expected_value, 0),
        wonValue: deals.filter(d => d.deal_stage === 'won').reduce((sum, d) => sum + d.expected_value, 0),
        conversionRate: deals.length > 0 ? (deals.filter(d => d.deal_stage === 'won').length / deals.length) * 100 : 0,
      };

      setReport({
        period: {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          label: dateRange.label,
        },
        summary: {
          totalRevenue,
          totalExpenses,
          netProfit,
          profitMargin,
          currency: 'EGP',
        },
        revenue: {
          fromInvoices: totalRevenue,
          fromDeals: dealsStats.wonValue,
          byCategory: revenueByCategoryArray,
        },
        expenses: {
          byCategory: expensesByCategoryArray,
          topExpenses,
        },
        invoices: invoicesStats,
        deals: dealsStats,
        trends: calculateMonthlyTrends(invoices, expenses, dateRange),
        comparisons: {
          revenueChange: 0,
          expensesChange: 0,
          profitChange: 0,
          comparisonPeriod: 'Previous Period',
        },
      });
    } catch (err: any) {
      console.error('Error fetching financial report:', err);
      setError(err.message || 'Failed to fetch financial report');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  return { report, isLoading, error, refetch: fetchReport };
}

// Helper function to get date range based on period
function getDateRange(period: string, customStart?: string, customEnd?: string) {
  const now = new Date();
  let startDate: string;
  let endDate: string;
  let label: string;

  switch (period) {
    case 'today':
      startDate = format(now, 'yyyy-MM-dd');
      endDate = format(now, 'yyyy-MM-dd');
      label = 'اليوم';
      break;
    case 'week':
      startDate = format(startOfWeek(now, { weekStartsOn: 6 }), 'yyyy-MM-dd'); // Saturday
      endDate = format(endOfWeek(now, { weekStartsOn: 6 }), 'yyyy-MM-dd');
      label = 'هذا الأسبوع';
      break;
    case 'month':
      startDate = format(startOfMonth(now), 'yyyy-MM-dd');
      endDate = format(endOfMonth(now), 'yyyy-MM-dd');
      label = 'هذا الشهر';
      break;
    case 'quarter':
      startDate = format(startOfQuarter(now), 'yyyy-MM-dd');
      endDate = format(endOfQuarter(now), 'yyyy-MM-dd');
      label = 'هذا الربع';
      break;
    case 'year':
      startDate = format(startOfYear(now), 'yyyy-MM-dd');
      endDate = format(endOfYear(now), 'yyyy-MM-dd');
      label = 'هذا العام';
      break;
    case 'custom':
      startDate = customStart || format(startOfMonth(now), 'yyyy-MM-dd');
      endDate = customEnd || format(endOfMonth(now), 'yyyy-MM-dd');
      label = 'فترة مخصصة';
      break;
    default:
      startDate = format(startOfMonth(now), 'yyyy-MM-dd');
      endDate = format(endOfMonth(now), 'yyyy-MM-dd');
      label = 'هذا الشهر';
  }

  return { startDate, endDate, label };
}

// ========================================
// Helper Functions
// ========================================

// حساب الاتجاهات الشهرية
function calculateMonthlyTrends(invoices: any[], expenses: any[], dateRange: { startDate: string; endDate: string }) {
  const trends: { month: string; revenue: number; expenses: number; profit: number }[] = [];
  
  // Group by month
  const revenueByMonth: { [key: string]: number } = {};
  const expensesByMonth: { [key: string]: number } = {};

  invoices.forEach(inv => {
    if (inv.approval_status === 'approved') {
      const month = inv.invoice_date?.substring(0, 7) || '';
      if (month) {
        revenueByMonth[month] = (revenueByMonth[month] || 0) + (inv.total_amount || 0);
      }
    }
  });

  expenses.forEach(exp => {
    if (exp.status === 'paid') {
      const month = exp.expense_date?.substring(0, 7) || '';
      if (month) {
        expensesByMonth[month] = (expensesByMonth[month] || 0) + (exp.amount || 0);
      }
    }
  });

  // Get all months
  const allMonths = new Set([...Object.keys(revenueByMonth), ...Object.keys(expensesByMonth)]);
  
  Array.from(allMonths).sort().forEach(month => {
    const revenue = revenueByMonth[month] || 0;
    const monthExpenses = expensesByMonth[month] || 0;
    trends.push({
      month,
      revenue,
      expenses: monthExpenses,
      profit: revenue - monthExpenses,
    });
  });

  return trends;
}

// Export helper function
export { getDateRange };
