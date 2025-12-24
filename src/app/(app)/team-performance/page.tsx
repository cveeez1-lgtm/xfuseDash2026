'use client';

import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { StatCard } from '@/components/reports/stat-card';
import { ChartCard } from '@/components/reports/chart-card';
import { ReportFiltersComponent } from '@/components/reports/report-filters';
import { useTeamPerformance } from '@/hooks/use-team-performance';
import { createBrowserClient } from '@/lib/supabase/client';
import type { FollowUpReportFilters } from '@/lib/types/reports';
import type { User } from '@/lib/types';
import {
  Download,
  Users,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Clock,
  Target,
  Award,
  AlertTriangle,
  Calendar,
  Phone,
  FileText,
  Loader2,
  BarChart3,
  UserCheck,
} from 'lucide-react';
import { generateTeamPerformancePDF, generateTeamPerformanceExcel } from '@/lib/export-utils';

export default function TeamPerformancePage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [filters, setFilters] = useState<FollowUpReportFilters>({
    period: 'month',
  });
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<string>('all');

  const { report, isLoading, error, refetch } = useTeamPerformance(filters);
  const supabase = createBrowserClient();

  // التحقق من صلاحيات المستخدم
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'moderator';

  useEffect(() => {
    const fetchCurrentUser = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (authUser) {
        const { data: userData } = await supabase
          .from('users')
          .select('*')
          .eq('uid', authUser.id)
          .single();

        if (userData) {
          setCurrentUser(userData);
        }
      }
    };

    fetchCurrentUser();
  }, [supabase]);

  const handleExport = async (format: 'pdf' | 'excel') => {
    if (!report) return;
    
    try {
      if (format === 'pdf') {
        await generateTeamPerformancePDF(report, filters);
      } else {
        await generateTeamPerformanceExcel(report, filters);
      }
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-200px)] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">جاري تحميل تقارير الأداء...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[calc(100vh-200px)] items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="mx-auto h-12 w-12 text-red-600" />
          <p className="mt-4 text-red-600">حدث خطأ أثناء تحميل التقارير</p>
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
          <Button onClick={() => refetch()} className="mt-4">
            إعادة المحاولة
          </Button>
        </div>
      </div>
    );
  }

  if (!report) {
    return null;
  }

  const getPerformanceColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getPerformanceBadge = (score: number) => {
    if (score >= 80) return <Badge className="bg-green-600">ممتاز</Badge>;
    if (score >= 60) return <Badge className="bg-yellow-600">جيد</Badge>;
    return <Badge variant="destructive">يحتاج تحسين</Badge>;
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="تقارير متابعة الأداء"
        description="متابعة أداء الموظفين والمواعيد والتقارير اليومية"
      >
        <div className="flex flex-wrap gap-2">
          <ReportFiltersComponent
            filters={filters}
            onFiltersChange={setFilters}
            showEmployeeFilters
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Download className="ml-2 h-4 w-4" />
                تصدير التقرير
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport('pdf')}>
                <FileText className="ml-2 h-4 w-4" />
                تصدير PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('excel')}>
                <FileText className="ml-2 h-4 w-4 text-green-600" />
                تصدير Excel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </PageHeader>

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="إجمالي الموظفين"
          value={report.summary.totalEmployees}
          description={`${report.summary.activeEmployees} نشط`}
          icon={Users}
          trend="neutral"
        />
        <StatCard
          title="متوسط الأداء"
          value={`${report.summary.averagePerformanceScore.toFixed(1)}%`}
          icon={BarChart3}
          trend={report.summary.averagePerformanceScore >= 70 ? 'up' : 'down'}
          valueClassName={getPerformanceColor(report.summary.averagePerformanceScore)}
        />
        <StatCard
          title="معدل الحضور"
          value={`${report.summary.teamAttendanceRate.toFixed(1)}%`}
          icon={UserCheck}
          trend={report.summary.teamAttendanceRate >= 85 ? 'up' : 'down'}
          valueClassName={getPerformanceColor(report.summary.teamAttendanceRate)}
        />
        <StatCard
          title="إنتاجية الفريق"
          value={`${report.summary.teamProductivity.toFixed(1)}%`}
          icon={TrendingUp}
          trend={report.summary.teamProductivity >= 70 ? 'up' : 'down'}
          valueClassName={getPerformanceColor(report.summary.teamProductivity)}
        />
      </div>

      {/* Follow-up Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard
          title="إجمالي المواعيد"
          value={report.summary.totalFollowUpEvents}
          icon={Calendar}
          valueClassName="text-blue-600"
        />
        <StatCard
          title="مواعيد مكتملة"
          value={report.summary.completedEvents}
          icon={CheckCircle}
          valueClassName="text-green-600"
        />
        <StatCard
          title="مواعيد متأخرة"
          value={report.summary.overdueEvents}
          icon={Clock}
          valueClassName="text-red-600"
        />
        <StatCard
          title="معدل الإتمام"
          value={`${report.summary.totalFollowUpEvents > 0
            ? ((report.summary.completedEvents / report.summary.totalFollowUpEvents) * 100).toFixed(1)
            : 0}%`}
          icon={Target}
          trend={report.summary.completedEvents > 0 ? 'up' : 'down'}
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
          <TabsTrigger value="employees">أداء الموظفين</TabsTrigger>
          <TabsTrigger value="follow-ups">مواعيد المتابعة</TabsTrigger>
          <TabsTrigger value="insights">رؤى وتحليلات</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Performance Distribution */}
            <ChartCard
              title="توزيع مستويات الأداء"
              description="عدد الموظفين في كل مستوى"
              type="pie"
              data={[
                {
                  name: 'ممتاز (80-100)',
                  value: report.employees.filter(e => e.overall.performanceScore >= 80).length,
                },
                {
                  name: 'جيد (60-79)',
                  value: report.employees.filter(e => e.overall.performanceScore >= 60 && e.overall.performanceScore < 80).length,
                },
                {
                  name: 'يحتاج تحسين (<60)',
                  value: report.employees.filter(e => e.overall.performanceScore < 60).length,
                },
              ]}
              dataKey="value"
              colors={['#10b981', '#f59e0b', '#ef4444']}
            />

            {/* Follow-up Status */}
            <ChartCard
              title="حالة مواعيد المتابعة"
              description="توزيع المواعيد حسب الحالة"
              type="bar"
              data={report.followUpStats.byStatus.map(s => ({
                name: getStatusLabel(s.status),
                value: s.count,
              }))}
              dataKey="value"
              xAxisKey="name"
              colors={['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']}
            />
          </div>

          {/* Top Performers */}
          {report.topPerformers.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-yellow-600" />
                  <CardTitle>أفضل أداء</CardTitle>
                </div>
                <CardDescription>الموظفون المتميزون في هذه الفترة</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {report.topPerformers.slice(0, 5).map((performer, index) => (
                    <div
                      key={performer.userId}
                      className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-yellow-600/10 font-bold text-yellow-600">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium">{performer.userName}</p>
                          <p className="text-xs text-muted-foreground">نقاط الأداء</p>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className={`text-2xl font-bold ${getPerformanceColor(performer.performanceScore)}`}>
                          {performer.performanceScore.toFixed(1)}
                        </p>
                        {getPerformanceBadge(performer.performanceScore)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Needs Improvement */}
          {report.needsImprovement.length > 0 && (
            <Card className="border-yellow-200 bg-yellow-50/50 dark:border-yellow-900 dark:bg-yellow-950/20">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-yellow-600" />
                  <CardTitle className="text-yellow-900 dark:text-yellow-100">
                    يحتاجون تحسين
                  </CardTitle>
                </div>
                <CardDescription className="text-yellow-800 dark:text-yellow-200">
                  موظفون يحتاجون متابعة ودعم
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {report.needsImprovement.map((item) => (
                    <div
                      key={item.userId}
                      className="rounded-lg border border-yellow-300 bg-white p-3 dark:border-yellow-800 dark:bg-yellow-950/30"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium">{item.userName}</p>
                          <p className="mt-1 text-sm text-yellow-800 dark:text-yellow-200">
                            {item.issue}
                          </p>
                          <p className="mt-2 text-xs text-muted-foreground">
                            💡 {item.recommendation}
                          </p>
                        </div>
                        <Badge
                          variant={item.severity === 'high' ? 'destructive' : 'secondary'}
                          className="shrink-0"
                        >
                          {item.severity === 'high' ? 'عاجل' : 'متوسط'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Employees Tab */}
        <TabsContent value="employees" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>أداء الموظفين</CardTitle>
                  <CardDescription>تفاصيل أداء كل موظف</CardDescription>
                </div>
                <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="اختر موظف" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الموظفين</SelectItem>
                    {report.employees.map((emp) => (
                      <SelectItem key={emp.userId} value={emp.userId}>
                        {emp.userName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {report.employees
                  .filter(emp => selectedEmployee === 'all' || emp.userId === selectedEmployee)
                  .sort((a, b) => b.overall.performanceScore - a.overall.performanceScore)
                  .map((employee) => (
                    <Card key={employee.userId} className="transition-all hover:shadow-md">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
                              #{employee.overall.ranking || '?'}
                            </div>
                            <div>
                              <CardTitle className="text-base">{employee.userName}</CardTitle>
                              <p className="text-sm text-muted-foreground">
                                {employee.userRole} • {employee.employeeId || 'N/A'}
                              </p>
                            </div>
                          </div>
                          <div className="text-left">
                            <p className={`text-2xl font-bold ${getPerformanceColor(employee.overall.performanceScore)}`}>
                              {employee.overall.performanceScore.toFixed(1)}
                            </p>
                            {getPerformanceBadge(employee.overall.performanceScore)}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-4 md:grid-cols-3">
                          {/* Attendance */}
                          <div className="space-y-2">
                            <p className="text-sm font-medium">الحضور</p>
                            <div className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">معدل الحضور:</span>
                                <span className={getPerformanceColor(employee.attendance.attendanceRate)}>
                                  {employee.attendance.attendanceRate.toFixed(1)}%
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">الانضباط:</span>
                                <span className={getPerformanceColor(employee.attendance.punctualityRate)}>
                                  {employee.attendance.punctualityRate.toFixed(1)}%
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Daily Reports */}
                          <div className="space-y-2">
                            <p className="text-sm font-medium">التقارير اليومية</p>
                            <div className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">معدل التسليم:</span>
                                <span className={getPerformanceColor(employee.dailyReports.submissionRate)}>
                                  {employee.dailyReports.submissionRate.toFixed(1)}%
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">المفقودة:</span>
                                <span className="text-red-600">
                                  {employee.dailyReports.missingReports}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Follow-ups */}
                          <div className="space-y-2">
                            <p className="text-sm font-medium">مواعيد المتابعة</p>
                            <div className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">معدل الإتمام:</span>
                                <span className={getPerformanceColor(employee.followUps.completionRate)}>
                                  {employee.followUps.completionRate.toFixed(1)}%
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">معدل التحويل:</span>
                                <span className="text-green-600">
                                  {employee.followUps.conversionRate.toFixed(1)}%
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Progress bars */}
                        <div className="mt-4 space-y-2">
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span>الإنتاجية</span>
                              <span>{employee.overall.productivity.toFixed(1)}%</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full bg-blue-600 transition-all"
                                style={{ width: `${employee.overall.productivity}%` }}
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span>الكفاءة</span>
                              <span>{employee.overall.efficiency.toFixed(1)}%</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full bg-green-600 transition-all"
                                style={{ width: `${employee.overall.efficiency}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Follow-ups Tab */}
        <TabsContent value="follow-ups" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <ChartCard
              title="نوع التواصل"
              description="توزيع المواعيد حسب نوع التواصل"
              type="pie"
              data={report.followUpStats.byContactType.map(c => ({
                name: getContactTypeLabel(c.contactType),
                value: c.count,
              }))}
              dataKey="value"
              colors={['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6']}
            />

            <ChartCard
              title="نتائج المواعيد"
              description="توزيع المواعيد حسب النتيجة"
              type="bar"
              data={report.followUpStats.byOutcome
                .filter(o => o.outcome !== null)
                .map(o => ({
                  name: getOutcomeLabel(o.outcome),
                  value: o.count,
                }))}
              dataKey="value"
              xAxisKey="name"
            />
          </div>
        </TabsContent>

        {/* Insights Tab */}
        <TabsContent value="insights" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>رؤى وتوصيات</CardTitle>
              <CardDescription>تحليل شامل لأداء الفريق</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="rounded-lg bg-blue-50 p-4 dark:bg-blue-950/20">
                  <h4 className="mb-2 font-semibold text-blue-900 dark:text-blue-100">
                    📊 ملخص الأداء
                  </h4>
                  <ul className="space-y-1 text-sm text-blue-800 dark:text-blue-200">
                    <li>
                      • متوسط أداء الفريق: {report.summary.averagePerformanceScore.toFixed(1)}%
                      {report.summary.averagePerformanceScore >= 70 ? ' (جيد)' : ' (يحتاج تحسين)'}
                    </li>
                    <li>
                      • معدل إتمام المواعيد: {(
                        (report.summary.completedEvents / report.summary.totalFollowUpEvents) * 100
                      ).toFixed(1)}%
                    </li>
                    <li>
                      • معدل حضور الفريق: {report.summary.teamAttendanceRate.toFixed(1)}%
                    </li>
                  </ul>
                </div>

                {report.summary.overdueEvents > 0 && (
                  <div className="rounded-lg bg-red-50 p-4 dark:bg-red-950/20">
                    <h4 className="mb-2 font-semibold text-red-900 dark:text-red-100">
                      ⚠️ تحذيرات
                    </h4>
                    <ul className="space-y-1 text-sm text-red-800 dark:text-red-200">
                      <li>
                        • يوجد {report.summary.overdueEvents} موعد متأخر يحتاج متابعة فورية
                      </li>
                    </ul>
                  </div>
                )}

                <div className="rounded-lg bg-green-50 p-4 dark:bg-green-950/20">
                  <h4 className="mb-2 font-semibold text-green-900 dark:text-green-100">
                    💡 توصيات
                  </h4>
                  <ul className="space-y-1 text-sm text-green-800 dark:text-green-200">
                    {report.summary.averagePerformanceScore < 70 && (
                      <li>• مراجعة أداء الفريق وتوفير التدريب اللازم</li>
                    )}
                    {report.summary.teamAttendanceRate < 85 && (
                      <li>• تعزيز ثقافة الالتزام بمواعيد العمل</li>
                    )}
                    {report.summary.overdueEvents > 5 && (
                      <li>• تحسين نظام تتبع المواعيد والتذكيرات</li>
                    )}
                    <li>• تكريم الموظفين المتميزين لتحفيز الآخرين</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Helper functions
function getStatusLabel(status: string): string {
  const labels: { [key: string]: string } = {
    scheduled: 'مجدول',
    completed: 'مكتمل',
    canceled: 'ملغي',
    no_show: 'لم يحضر',
    rescheduled: 'أُعيد جدولته',
  };
  return labels[status] || status;
}

function getContactTypeLabel(type: string): string {
  const labels: { [key: string]: string } = {
    phone: 'هاتف',
    onsite_meeting: 'لقاء ميداني',
    online_meeting: 'لقاء أونلاين',
    other: 'أخرى',
  };
  return labels[type] || type;
}

function getOutcomeLabel(outcome: string | null): string {
  if (!outcome) return 'غير محدد';

  const labels: { [key: string]: string } = {
    interested: 'مهتم',
    not_interested: 'غير مهتم',
    need_thinking: 'يحتاج تفكير',
    need_proposal: 'يحتاج عرض',
    closed_won: 'تم الإغلاق - نجاح',
    closed_lost: 'تم الإغلاق - خسارة',
  };
  return labels[outcome] || outcome;
}
