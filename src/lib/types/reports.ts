// ========================================
// REPORTS TYPES
// أنواع البيانات الخاصة بنظام التقارير
// ========================================

// فترات التقارير
export type ReportPeriod = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom';

// أنواع التقارير
export type ReportType =
  | 'financial'      // تقارير مالية
  | 'clients'        // تقارير العملاء
  | 'attendance'     // تقارير الحضور
  | 'performance'    // تقارير الأداء
  | 'sales'          // تقارير المبيعات
  | 'overview';      // نظرة عامة

// تنسيقات التصدير
export type ExportFormat = 'pdf' | 'excel' | 'csv';

// حالات مواعيد المتابعة
export type FollowUpEventStatus = 'scheduled' | 'completed' | 'canceled' | 'no_show' | 'rescheduled';

// نوع التواصل
export type ContactType = 'phone' | 'onsite_meeting' | 'online_meeting' | 'other';

// نتيجة الموعد
export type EventOutcome = 'interested' | 'not_interested' | 'need_thinking' | 'need_proposal' | 'closed_won' | 'closed_lost';

// ========================================
// إحصائيات التقارير العامة
// ========================================

export interface ReportStats {
  // العملاء
  totalClients: number;
  activeClients: number;
  newClients: number;
  convertedClients: number;

  // المالية
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  profitMargin: number;

  // الفواتير
  totalInvoices: number;
  paidInvoices: number;
  pendingInvoices: number;
  overdueInvoices: number;
  totalPaidAmount: number;
  totalPendingAmount: number;

  // الحضور
  totalEmployees: number;
  presentToday: number;
  absentToday: number;
  lateToday: number;
  attendanceRate: number;

  // الأداء
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  teamProductivity: number;
}

// ========================================
// التقرير المالي الشامل
// ========================================

export interface FinancialReport {
  period: {
    startDate: string;
    endDate: string;
    label: string;
  };

  summary: {
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    profitMargin: number;
    currency: string;
  };

  revenue: {
    fromInvoices: number;
    fromDeals: number;
    byCategory: {
      category: string;
      amount: number;
      percentage: number;
    }[];
  };

  expenses: {
    byCategory: {
      category: string;
      amount: number;
      percentage: number;
    }[];
    topExpenses: {
      name: string;
      category: string;
      amount: number;
      date: string;
    }[];
  };

  invoices: {
    total: number;
    paid: number;
    pending: number;
    overdue: number;
    totalAmount: number;
    paidAmount: number;
    pendingAmount: number;
    overdueAmount: number;
  };

  deals: {
    total: number;
    won: number;
    lost: number;
    pending: number;
    totalValue: number;
    wonValue: number;
    conversionRate: number;
  };

  trends: {
    month: string;
    revenue: number;
    expenses: number;
    profit: number;
  }[];

  comparisons: {
    revenueChange: number;
    expensesChange: number;
    profitChange: number;
    comparisonPeriod: string;
  };
}

// ========================================
// تقرير العملاء
// ========================================

export interface ClientsReport {
  period: {
    startDate: string;
    endDate: string;
    label: string;
  };

  summary: {
    total: number;
    new: number;
    active: number;
    converted: number;
    lost: number;
  };

  byStatus: {
    status: string;
    count: number;
    percentage: number;
  }[];

  byPriority: {
    priority: string;
    count: number;
    percentage: number;
  }[];

  bySource: {
    source: string;
    count: number;
    percentage: number;
  }[];

  topClients: {
    id: string;
    name: string;
    business_name?: string;
    totalSpent: number;
    invoicesCount: number;
    status: string;
  }[];

  conversionFunnel: {
    stage: string;
    count: number;
    percentage: number;
    conversionRate?: number;
  }[];

  trends: {
    month: string;
    newClients: number;
    activeClients: number;
    convertedClients: number;
  }[];
}

// ========================================
// تقرير الحضور
// ========================================

export interface AttendanceReport {
  period: {
    startDate: string;
    endDate: string;
    label: string;
  };

  summary: {
    totalEmployees: number;
    averageAttendance: number;
    totalPresent: number;
    totalAbsent: number;
    totalLate: number;
    averageWorkHours: number;
    totalOvertimeHours: number;
  };

  dailyStats: {
    date: string;
    present: number;
    absent: number;
    late: number;
    attendanceRate: number;
  }[];

  byEmployee: {
    userId: string;
    userName: string;
    role: string;
    presentDays: number;
    absentDays: number;
    lateDays: number;
    totalWorkHours: number;
    overtimeHours: number;
    attendanceRate: number;
    punctualityRate: number;
  }[];

  byDepartment: {
    department: string;
    totalEmployees: number;
    averageAttendance: number;
    averageWorkHours: number;
  }[];

  lateComers: {
    userId: string;
    userName: string;
    lateCount: number;
    totalLateMinutes: number;
    averageLateMinutes: number;
  }[];

  perfectAttendance: {
    userId: string;
    userName: string;
    consecutiveDays: number;
  }[];
}

// ========================================
// تقرير الأداء
// ========================================

export interface PerformanceReport {
  period: {
    startDate: string;
    endDate: string;
    label: string;
  };

  overall: {
    teamProductivity: number;
    taskCompletionRate: number;
    averageResponseTime: number;
    customerSatisfaction: number;
  };

  byEmployee: {
    userId: string;
    userName: string;
    role: string;
    completedTasks: number;
    pendingTasks: number;
    overdueTasks: number;
    completionRate: number;
    averageCompletionTime: number;
    clientsHandled: number;
    revenue: number;
  }[];

  byDepartment: {
    department: string;
    completedTasks: number;
    pendingTasks: number;
    productivity: number;
    revenue: number;
  }[];

  trends: {
    week: string;
    completedTasks: number;
    productivity: number;
  }[];
}

// ========================================
// تقرير المبيعات
// ========================================

export interface SalesReport {
  period: {
    startDate: string;
    endDate: string;
    label: string;
  };

  summary: {
    totalDeals: number;
    wonDeals: number;
    lostDeals: number;
    totalValue: number;
    wonValue: number;
    lostValue: number;
    conversionRate: number;
    averageDealValue: number;
    averageSalesCycle: number;
  };

  pipeline: {
    stage: string;
    count: number;
    value: number;
    percentage: number;
  }[];

  bySalesPerson: {
    userId: string;
    userName: string;
    dealsWon: number;
    totalValue: number;
    conversionRate: number;
    averageDealSize: number;
  }[];

  byService: {
    service: string;
    count: number;
    revenue: number;
    percentage: number;
  }[];

  trends: {
    month: string;
    deals: number;
    revenue: number;
  }[];

  topDeals: {
    id: string;
    clientName: string;
    value: number;
    stage: string;
    closedDate?: string;
  }[];
}

// ========================================
// نظرة عامة شاملة
// ========================================

export interface OverviewReport {
  period: {
    startDate: string;
    endDate: string;
    label: string;
  };

  kpis: {
    label: string;
    value: number | string;
    change: number;
    trend: 'up' | 'down' | 'neutral';
    icon?: string;
  }[];

  financialSummary: {
    revenue: number;
    expenses: number;
    profit: number;
    profitMargin: number;
  };

  clientsSummary: {
    total: number;
    new: number;
    active: number;
    converted: number;
  };

  teamSummary: {
    totalEmployees: number;
    attendanceRate: number;
    productivity: number;
  };

  recentActivity: {
    type: string;
    description: string;
    timestamp: string;
    user?: string;
  }[];

  alerts: {
    type: 'warning' | 'error' | 'info';
    message: string;
    priority: 'low' | 'medium' | 'high';
  }[];
}

// ========================================
// فلاتر التقارير
// ========================================

export interface ReportFilters {
  period: ReportPeriod;
  startDate?: string;
  endDate?: string;
  clientStatus?: string[];
  employeeRoles?: string[];
  departments?: string[];
  services?: string[];
  paymentStatus?: string[];
}

// ========================================
// طلب إنشاء تقرير
// ========================================

export interface ReportRequest {
  type: ReportType;
  filters: ReportFilters;
  exportFormat?: ExportFormat;
}

// ========================================
// استجابة التقرير
// ========================================

export interface ReportResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  generatedAt: string;
  generatedBy: string;
}

// ========================================
// تقرير متابعة أداء الموظفين والمواعيد
// Employee Performance & Follow-up Tracking Report
// ========================================

// إحصائيات أداء موظف واحد
export interface EmployeePerformanceStats {
  userId: string;
  userName: string;
  userRole: string;
  employeeId?: string;

  // الحضور
  attendance: {
    totalDays: number;
    presentDays: number;
    absentDays: number;
    lateDays: number;
    attendanceRate: number;
    punctualityRate: number;
    averageCheckInTime: string;
    totalWorkHours: number;
    averageWorkHoursPerDay: number;
  };

  // التقارير اليومية
  dailyReports: {
    totalReports: number;
    submittedReports: number;
    missingReports: number;
    lateSubmissions: number;
    submissionRate: number;
    lastReportDate?: string;
  };

  // مواعيد المتابعة
  followUps: {
    totalEvents: number;
    scheduledEvents: number;
    completedEvents: number;
    canceledEvents: number;
    overdueEvents: number;
    noShowEvents: number;
    completionRate: number;
    conversionRate: number; // من المواعيد إلى صفقات ناجحة
    averageEventsPerWeek: number;
  };

  // العملاء المسؤول عنهم
  clients: {
    totalClients: number;
    activeClients: number;
    newClientsThisPeriod: number;
    convertedClients: number;
    conversionRate: number;
  };

  // الأداء العام
  overall: {
    performanceScore: number; // من 100
    productivity: number; // نسبة مئوية
    efficiency: number; // نسبة مئوية
    ranking?: number; // ترتيب بين الفريق
  };
}

// تقرير شامل لمتابعة الفريق
export interface TeamFollowUpReport {
  period: {
    startDate: string;
    endDate: string;
    label: string;
  };

  // ملخص عام
  summary: {
    totalEmployees: number;
    activeEmployees: number;
    averagePerformanceScore: number;
    totalFollowUpEvents: number;
    completedEvents: number;
    overdueEvents: number;
    teamProductivity: number;
    teamAttendanceRate: number;
  };

  // أداء كل موظف
  employees: EmployeePerformanceStats[];

  // أفضل أداء
  topPerformers: {
    userId: string;
    userName: string;
    performanceScore: number;
    category: 'attendance' | 'follow_ups' | 'conversion' | 'overall';
  }[];

  // تحتاج تحسين
  needsImprovement: {
    userId: string;
    userName: string;
    issue: string;
    severity: 'low' | 'medium' | 'high';
    recommendation: string;
  }[];

  // إحصائيات مواعيد المتابعة
  followUpStats: {
    byStatus: {
      status: FollowUpEventStatus;
      count: number;
      percentage: number;
    }[];
    byContactType: {
      contactType: ContactType;
      count: number;
      percentage: number;
    }[];
    byOutcome: {
      outcome: EventOutcome | null;
      count: number;
      percentage: number;
    }[];
    dailyTrend: {
      date: string;
      scheduled: number;
      completed: number;
      canceled: number;
    }[];
  };

  // مقارنات
  comparisons: {
    previousPeriod: {
      eventsChange: number;
      completionRateChange: number;
      conversionRateChange: number;
      performanceChange: number;
    };
  };
}

// تقرير تفصيلي لموظف واحد
export interface IndividualEmployeeReport {
  employee: EmployeePerformanceStats;

  period: {
    startDate: string;
    endDate: string;
    label: string;
  };

  // مواعيد المتابعة القادمة
  upcomingEvents: {
    id: string;
    title: string;
    clientName: string;
    contactType: ContactType;
    startAt: string;
    endAt: string;
    status: FollowUpEventStatus;
    priority?: string;
  }[];

  // مواعيد متأخرة
  overdueEvents: {
    id: string;
    title: string;
    clientName: string;
    contactType: ContactType;
    scheduledAt: string;
    daysOverdue: number;
  }[];

  // آخر التقارير اليومية
  recentDailyReports: {
    id: string;
    reportDate: string;
    status: string;
    isLate: boolean;
    submittedAt: string;
  }[];

  // سجل الحضور الأخير
  recentAttendance: {
    date: string;
    status: string;
    checkIn?: string;
    checkOut?: string;
    workHours?: number;
    isLate: boolean;
  }[];

  // الاتجاهات
  trends: {
    week: string;
    eventsCompleted: number;
    attendanceRate: number;
    reportsSubmitted: number;
    performanceScore: number;
  }[];

  // الأهداف مقابل الإنجاز
  goalsVsAchievements: {
    category: string;
    goal: number;
    achieved: number;
    percentage: number;
  }[];
}

// فلاتر تقرير المتابعة
export interface FollowUpReportFilters extends ReportFilters {
  userIds?: string[];
  eventStatus?: FollowUpEventStatus[];
  contactTypes?: ContactType[];
  includeOverdueOnly?: boolean;
  minPerformanceScore?: number;
  maxPerformanceScore?: number;
}
