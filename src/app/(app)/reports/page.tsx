'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { StatCard } from '@/components/reports/stat-card';
import { ChartCard } from '@/components/reports/chart-card';
import { ReportFiltersComponent } from '@/components/reports/report-filters';
import { useReportStats, useFinancialReport } from '@/hooks/use-reports';
import { exportToExcel, exportToCSV } from '@/lib/excel-export';
import { generatePDFReport, downloadPDF } from '@/lib/pdf-export';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import {
  Download,
  FileText,
  Users,
  DollarSign,
  TrendingUp,
  TrendingDown,
  UserCheck,
  Target,
  Loader2,
  BarChart3,
  ArrowRight,
} from 'lucide-react';
import type { ReportFilters } from '@/lib/types/reports';

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [filters, setFilters] = useState<ReportFilters>({
    period: 'month',
  });

  const { toast } = useToast();
  const { stats, isLoading: statsLoading, error: statsError } = useReportStats(filters);
  const { report: financialReport, isLoading: financialLoading } = useFinancialReport(filters);

  const handleExportPDF = () => {
    if (!stats) return;

    const reportData = {
      title: 'XFuse Dashboard - تقرير شامل',
      date: new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      stats: [
        { label: 'إجمالي العملاء', value: stats.totalClients },
        { label: 'العملاء النشطون', value: stats.activeClients },
        { label: 'إجمالي الإيرادات', value: `${stats.totalRevenue.toLocaleString()} جنيه` },
        { label: 'صافي الربح', value: `${stats.netProfit.toLocaleString()} جنيه` },
      ],
      sections: [],
    };

    const doc = generatePDFReport(reportData);
    downloadPDF(doc, `xfuse-report-${Date.now()}`);
    toast({ title: 'تم التصدير بنجاح', description: 'تم تصدير التقرير بصيغة PDF' });
  };

  const handleExportExcel = () => {
    if (!stats) return;
    const data = [
      { 'البيان': 'العملاء', 'الإجمالي': stats.totalClients, 'النشطون': stats.activeClients },
      { 'البيان': 'المالية', 'الإيرادات': stats.totalRevenue, 'صافي الربح': stats.netProfit },
    ];
    exportToExcel(data, `xfuse-report-${Date.now()}`, 'التقرير الشامل');
    toast({ title: 'تم التصدير بنجاح', description: 'تم تصدير التقرير بصيغة Excel' });
  };

  if (statsLoading || financialLoading) {
    return (
      <div className="flex h-[calc(100vh-200px)] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">جاري تحميل التقارير...</p>
        </div>
      </div>
    );
  }

  if (statsError) {
    return (
      <div className="flex h-[calc(100vh-200px)] items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">حدث خطأ أثناء تحميل التقارير</p>
          <p className="text-sm text-muted-foreground">{statsError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="التقارير والإحصائيات"
        description="تقارير شاملة عن أداء الشركة مع بيانات حقيقية"
      >
        <div className="flex flex-wrap gap-2">
          <Link href="/team-performance">
            <Button variant="outline" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              تقارير أداء الفريق
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <ReportFiltersComponent filters={filters} onFiltersChange={setFilters} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Download className="ml-2 h-4 w-4" />
                تصدير التقرير
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExportPDF}>
                <FileText className="ml-2 h-4 w-4" />
                تصدير PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportExcel}>
                <FileText className="ml-2 h-4 w-4 text-green-600" />
                تصدير Excel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </PageHeader>

      {stats && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="إجمالي العملاء"
            value={stats.totalClients}
            description={`${stats.newClients} عميل جديد`}
            icon={Users}
            change={stats.newClients > 0 ? 10 : 0}
            trend={stats.newClients > 0 ? 'up' : 'neutral'}
          />
          <StatCard
            title="إجمالي الإيرادات"
            value={`${stats.totalRevenue.toLocaleString()} جنيه`}
            description={`هامش ${stats.profitMargin.toFixed(1)}%`}
            icon={DollarSign}
            change={stats.profitMargin}
            trend={stats.profitMargin > 0 ? 'up' : 'down'}
            valueClassName="text-green-600"
          />
          <StatCard
            title="الفواتير المعلقة"
            value={stats.pendingInvoices}
            description={`${stats.totalPendingAmount.toLocaleString()} جنيه`}
            icon={FileText}
          />
          <StatCard
            title="معدل الحضور"
            value={`${stats.attendanceRate.toFixed(1)}%`}
            description={`${stats.presentToday} من ${stats.totalEmployees}`}
            icon={UserCheck}
            trend={stats.attendanceRate >= 85 ? 'up' : 'down'}
          />
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
          <TabsTrigger value="financial">المالية</TabsTrigger>
          <TabsTrigger value="clients">العملاء</TabsTrigger>
          <TabsTrigger value="attendance">الحضور</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {stats && (
              <>
                <ChartCard
                  title="ملخص المالية"
                  description="الإيرادات والمصروفات والربح"
                  type="bar"
                  data={[
                    { name: 'الإيرادات', value: stats.totalRevenue },
                    { name: 'المصروفات', value: stats.totalExpenses },
                    { name: 'الربح', value: stats.netProfit },
                  ]}
                  dataKey="value"
                  xAxisKey="name"
                  colors={['#10b981', '#ef4444', '#3b82f6']}
                />
                <ChartCard
                  title="حالة الفواتير"
                  description="توزيع الفواتير حسب الحالة"
                  type="pie"
                  data={[
                    { name: 'مدفوعة', value: stats.paidInvoices },
                    { name: 'معلقة', value: stats.pendingInvoices },
                    { name: 'متأخرة', value: stats.overdueInvoices },
                  ]}
                  dataKey="value"
                  colors={['#10b981', '#f59e0b', '#ef4444']}
                />
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="financial" className="space-y-4">
          {financialReport && (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                <StatCard
                  title="إجمالي الإيرادات"
                  value={`${financialReport.summary.totalRevenue.toLocaleString()} جنيه`}
                  icon={TrendingUp}
                  valueClassName="text-green-600"
                />
                <StatCard
                  title="إجمالي المصروفات"
                  value={`${financialReport.summary.totalExpenses.toLocaleString()} جنيه`}
                  icon={TrendingDown}
                  valueClassName="text-red-600"
                />
                <StatCard
                  title="صافي الربح"
                  value={`${financialReport.summary.netProfit.toLocaleString()} جنيه`}
                  icon={DollarSign}
                  valueClassName="text-blue-600"
                />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>ملخص الفواتير والصفقات</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-3">
                      <h4 className="font-semibold">الفواتير</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">إجمالي:</span>
                          <span className="font-medium">{financialReport.invoices.total}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">المدفوعة:</span>
                          <span className="font-medium text-green-600">{financialReport.invoices.paid}</span>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h4 className="font-semibold">الصفقات</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">إجمالي:</span>
                          <span className="font-medium">{financialReport.deals.total}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">معدل النجاح:</span>
                          <span className="font-medium text-blue-600">
                            {financialReport.deals.conversionRate.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="clients" className="space-y-4">
          {stats && (
            <>
              <div className="grid gap-4 md:grid-cols-4">
                <StatCard title="إجمالي" value={stats.totalClients} icon={Users} />
                <StatCard title="نشطون" value={stats.activeClients} icon={Users} valueClassName="text-green-600" />
                <StatCard title="جدد" value={stats.newClients} icon={Users} valueClassName="text-blue-600" />
                <StatCard title="محولون" value={stats.convertedClients} icon={Target} valueClassName="text-purple-600" />
              </div>
              <ChartCard
                title="توزيع العملاء"
                type="bar"
                data={[
                  { name: 'نشط', value: stats.activeClients },
                  { name: 'جديد', value: stats.newClients },
                  { name: 'محول', value: stats.convertedClients },
                ]}
                dataKey="value"
                xAxisKey="name"
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="attendance" className="space-y-4">
          {stats && (
            <>
              <div className="grid gap-4 md:grid-cols-4">
                <StatCard title="الموظفين" value={stats.totalEmployees} icon={Users} />
                <StatCard title="حاضر" value={stats.presentToday} icon={UserCheck} valueClassName="text-green-600" />
                <StatCard title="غائب" value={stats.absentToday} icon={Users} valueClassName="text-red-600" />
                <StatCard title="متأخر" value={stats.lateToday} icon={Users} valueClassName="text-yellow-600" />
              </div>
              <ChartCard
                title="حالة الحضور اليوم"
                type="pie"
                data={[
                  { name: 'حاضر', value: stats.presentToday },
                  { name: 'غائب', value: stats.absentToday },
                  { name: 'متأخر', value: stats.lateToday },
                ]}
                dataKey="value"
                colors={['#10b981', '#ef4444', '#f59e0b']}
              />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
