'use client';

import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { SubmitReportButton } from '@/components/daily-reports/submit-report-button';
import { useDailyReports } from '@/hooks/use-daily-reports';
import { createBrowserClient } from '@/lib/supabase/client';
import { format, formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';
import {
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  Users,
  TrendingUp,
  Loader2,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import type { DailyReport, User } from '@/lib/types';

export default function DailyReportsPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [myReports, setMyReports] = useState<DailyReport[]>([]);
  const [allReports, setAllReports] = useState<DailyReport[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isLoadingAllReports, setIsLoadingAllReports] = useState(false);
  const { getUserReports, getReportsStats } = useDailyReports();
  const supabase = createBrowserClient();

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'moderator';

  const refreshData = () => {
    setRefreshKey(prev => prev + 1);
  };

  // Fetch reports by date for admins
  const fetchReportsByDate = async (date: string) => {
    setIsLoadingAllReports(true);
    try {
      const { data: dateReports, error: reportsError } = await supabase
        .from('daily_reports')
        .select('*, user:users!daily_reports_user_id_fkey(id, name, employee_id)')
        .eq('report_date', date)
        .order('submitted_at', { ascending: false });

      console.log('Reports for date', date, ':', { data: dateReports, error: reportsError });
      setAllReports(dateReports || []);
    } catch (error) {
      console.error('Error fetching reports by date:', error);
      setAllReports([]);
    } finally {
      setIsLoadingAllReports(false);
    }
  };

  // Refetch all reports when selected date changes
  useEffect(() => {
    if (isAdmin && currentUser) {
      fetchReportsByDate(format(selectedDate, 'yyyy-MM-dd'));
    }
  }, [selectedDate, isAdmin, currentUser]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);

      try {
        // Get current user
        const { data: { user: authUser } } = await supabase.auth.getUser();
        if (authUser) {
          const { data: userData } = await supabase
            .from('users')
            .select('*')
            .eq('uid', authUser.id)
            .single();

          if (userData) {
            setCurrentUser(userData);

            // Get user reports
            const reportsResult = await getUserReports(userData.id);
            console.log('My Reports Result:', reportsResult);
            setMyReports(reportsResult.data || []);

            // Get stats
            const statsResult = await getReportsStats(userData.id);
            console.log('Stats Result:', statsResult);
            if (statsResult.data && statsResult.data.length > 0) {
              setStats(statsResult.data[0]);
            }

            // If admin, get selected date's reports
            if (userData.role === 'admin' || userData.role === 'moderator') {
              await fetchReportsByDate(format(selectedDate, 'yyyy-MM-dd'));
            }
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [supabase, getUserReports, getReportsStats, refreshKey]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'submitted':
        return <Badge className="bg-green-600">تم التسليم</Badge>;
      case 'auto_missing':
        return <Badge variant="destructive">مفقود</Badge>;
      case 'late_submission':
        return <Badge className="bg-yellow-600">متأخر</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-200px)] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="التقارير اليومية"
        description="إدارة ومتابعة التقارير اليومية للموظفين"
      >
        <SubmitReportButton onSuccess={refreshData} />
      </PageHeader>

      {/* Stats Cards */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">إجمالي التقارير</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_reports}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">التقارير المسلمة</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.submitted_reports}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">التقارير المفقودة</CardTitle>
              <XCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.missing_reports}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">معدل التسليم</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.submission_rate}%</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Reports Tabs */}
      <Tabs defaultValue="my-reports" className="space-y-4">
        <TabsList>
          <TabsTrigger value="my-reports">تقاريري</TabsTrigger>
          {isAdmin && <TabsTrigger value="all-reports">جميع التقارير</TabsTrigger>}
        </TabsList>

        {/* My Reports Tab */}
        <TabsContent value="my-reports" className="space-y-4">
          {myReports.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-10">
                <FileText className="h-12 w-12 text-muted-foreground/50" />
                <p className="mt-4 text-muted-foreground">لا توجد تقارير بعد</p>
                <SubmitReportButton variant="outline" className="mt-4" onSuccess={refreshData} />
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {myReports.map((report) => (
                <Card key={report.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CardTitle className="text-base">
                          {format(new Date(report.report_date), 'PPP', { locale: ar })}
                        </CardTitle>
                        {getStatusBadge(report.status)}
                        {report.is_late && (
                          <Badge variant="outline" className="gap-1">
                            <Clock className="h-3 w-3" />
                            متأخر
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(report.submitted_at), 'p', { locale: ar })}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <h4 className="mb-2 text-sm font-medium">محتوى التقرير:</h4>
                      <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                        {report.report_content}
                      </p>
                    </div>
                    {report.notes && (
                      <div>
                        <h4 className="mb-2 text-sm font-medium">ملاحظات:</h4>
                        <p className="text-sm text-muted-foreground">{report.notes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* All Reports Tab (Admin Only) - Date Selector */}
        {isAdmin && (
          <TabsContent value="all-reports" className="space-y-4">
            <div className="rounded-lg border bg-muted/50 p-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4" />
                  <span className="font-medium">تقارير يوم:</span>
                  <span className="text-muted-foreground">
                    {format(selectedDate, 'EEEE، d MMMM yyyy', { locale: ar })}
                  </span>
                </div>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-2">
                      <Calendar className="h-4 w-4" />
                      اختر تاريخ آخر
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="end">
                    <CalendarComponent
                      mode="single"
                      selected={selectedDate}
                      onSelect={(date) => date && setSelectedDate(date)}
                      locale={ar}
                      disabled={(date) => date > new Date()}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {isLoadingAllReports ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-10">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="mt-4 text-muted-foreground">جاري تحميل التقارير...</p>
                </CardContent>
              </Card>
            ) : allReports.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-10">
                  <Users className="h-12 w-12 text-muted-foreground/50" />
                  <p className="mt-4 text-muted-foreground">لا توجد تقارير في هذا اليوم</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    لم يقم أي موظف بتسليم تقرير في {format(selectedDate, 'PPP', { locale: ar })}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {allReports.map((report) => (
                  <Card key={report.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                            <Users className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <CardTitle className="text-base">
                              {(report.user as any)?.name || 'موظف'}
                            </CardTitle>
                            <p className="text-xs text-muted-foreground">
                              {(report.user as any)?.employee_id ? `#${(report.user as any).employee_id}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(report.status)}
                          {report.is_late && (
                            <Badge variant="outline" className="gap-1">
                              <Clock className="h-3 w-3" />
                              متأخر
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2">
                        <Clock className="h-3 w-3" />
                        <span>
                          {formatDistanceToNow(new Date(report.submitted_at), {
                            addSuffix: true,
                            locale: ar
                          })}
                        </span>
                        <span>•</span>
                        <span>{format(new Date(report.submitted_at), 'p', { locale: ar })}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <h4 className="mb-2 text-sm font-medium">محتوى التقرير:</h4>
                        <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                          {report.report_content}
                        </p>
                      </div>
                      {report.notes && (
                        <div>
                          <h4 className="mb-2 text-sm font-medium">ملاحظات:</h4>
                          <p className="text-sm text-muted-foreground">{report.notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        )}
      </Tabs>

      {/* Info Card */}
      <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-900 dark:text-blue-100">
            <AlertCircle className="h-5 w-5" />
            معلومات هامة
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
          <p>• يجب تسليم التقرير اليومي قبل منتصف الليل (12:00 صباحاً)</p>
          <p>• لا يتم تسليم تقارير يوم الجمعة</p>
          <p>• يتم تسجيل التقارير المفقودة تلقائياً في اليوم التالي</p>
          <p>• يمكن تحديث التقرير في نفس اليوم فقط</p>
        </CardContent>
      </Card>
    </div>
  );
}
