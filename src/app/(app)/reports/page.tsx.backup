'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { generatePDFReport, downloadPDF } from '@/lib/pdf-export';
import { exportToExcel, exportToCSV } from '@/lib/excel-export';
import { useToast } from '@/hooks/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  FileText,
  Download,
  TrendingUp,
  Users,
  DollarSign,
  Target,
  Calendar,
  BarChart3,
} from 'lucide-react';

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const { toast } = useToast();

  const handleExportPDF = () => {
    const reportData = {
      title: 'XFuse Marketing - Company Report',
      date: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      stats: [
        { label: 'Total Clients', value: reportsData.clients.total },
        { label: 'Active Clients', value: reportsData.clients.active },
        { label: 'Total Revenue', value: `$${reportsData.revenue.total.toLocaleString()}` },
        { label: 'Revenue Growth', value: `${reportsData.revenue.growth}%` },
        { label: 'Active Campaigns', value: reportsData.campaigns.active },
        { label: 'Team Productivity', value: `${reportsData.team.productivity}%` },
      ],
      sections: [
        {
          title: 'Monthly Revenue',
          columns: ['Month', 'Revenue', 'Clients'],
          data: monthlyData.map((item) => [
            item.month,
            `$${item.revenue.toLocaleString()}`,
            item.clients.toString(),
          ]),
        },
      ],
    };

    const doc = generatePDFReport(reportData);
    downloadPDF(doc, `company-report-${Date.now()}`);

    toast({
      title: 'تم التصدير',
      description: 'تم تصدير التقرير بصيغة PDF بنجاح',
    });
  };

  const handleExportExcel = () => {
    const data = [
      {
        'الفئة': 'العملاء',
        'إجمالي': reportsData.clients.total,
        'النشطون': reportsData.clients.active,
        'الجدد': reportsData.clients.new,
        'المحولون': reportsData.clients.converted,
      },
      {
        'الفئة': 'الإيرادات',
        'إجمالي': reportsData.revenue.total,
        'هذا الشهر': reportsData.revenue.thisMonth,
        'الشهر الماضي': reportsData.revenue.lastMonth,
        'النمو %': reportsData.revenue.growth,
      },
      {
        'الفئة': 'الحملات',
        'إجمالي': reportsData.campaigns.total,
        'النشطة': reportsData.campaigns.active,
        'المكتملة': reportsData.campaigns.completed,
        'الميزانية': reportsData.campaigns.budget,
      },
      {
        'الفئة': 'الفريق',
        'إجمالي': reportsData.team.total,
        'الحاضرون': reportsData.team.present,
        'الغائبون': reportsData.team.absent,
        'الإنتاجية %': reportsData.team.productivity,
      },
    ];

    exportToExcel(data, `company-report-${Date.now()}`, 'تقرير الشركة');

    toast({
      title: 'تم التصدير',
      description: 'تم تصدير التقرير بصيغة Excel بنجاح',
    });
  };

  const handleExportCSV = () => {
    const data = [
      {
        'الفئة': 'العملاء',
        'إجمالي': reportsData.clients.total,
        'النشطون': reportsData.clients.active,
        'الجدد': reportsData.clients.new,
      },
      {
        'الفئة': 'الإيرادات',
        'إجمالي': reportsData.revenue.total,
        'هذا الشهر': reportsData.revenue.thisMonth,
        'النمو %': reportsData.revenue.growth,
      },
    ];

    exportToCSV(data, `company-report-${Date.now()}`);

    toast({
      title: 'تم التصدير',
      description: 'تم تصدير التقرير بصيغة CSV بنجاح',
    });
  };

  // Mock data - سيتم استبداله ببيانات حقيقية من API
  const reportsData = {
    clients: {
      total: 48,
      new: 12,
      active: 35,
      converted: 8,
    },
    revenue: {
      total: 125000,
      thisMonth: 45000,
      lastMonth: 38000,
      growth: 18.4,
    },
    campaigns: {
      total: 24,
      active: 15,
      completed: 9,
      budget: 85000,
      spent: 67000,
    },
    team: {
      total: 15,
      present: 13,
      absent: 2,
      productivity: 87,
    },
  };

  const monthlyData = [
    { month: 'يناير', revenue: 32000, clients: 8 },
    { month: 'فبراير', revenue: 28000, clients: 6 },
    { month: 'مارس', revenue: 38000, clients: 10 },
    { month: 'أبريل', revenue: 45000, clients: 12 },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="التقارير والإحصائيات"
        description="تقارير شاملة عن أداء الشركة"
      >
        <div className="flex gap-2">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="اختر الفترة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">هذا الأسبوع</SelectItem>
              <SelectItem value="month">هذا الشهر</SelectItem>
              <SelectItem value="quarter">هذا الربع</SelectItem>
              <SelectItem value="year">هذا العام</SelectItem>
            </SelectContent>
          </Select>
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
              <DropdownMenuItem onClick={handleExportCSV}>
                <FileText className="ml-2 h-4 w-4 text-blue-600" />
                تصدير CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </PageHeader>

      {/* Overview Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي العملاء</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportsData.clients.total}</div>
            <p className="text-xs text-muted-foreground">
              +{reportsData.clients.new} عميل جديد هذا الشهر
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">الإيرادات</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${reportsData.revenue.total.toLocaleString()}
            </div>
            <p className="text-xs text-green-600 flex items-center">
              <TrendingUp className="ml-1 h-3 w-3" />
              +{reportsData.revenue.growth}% عن الشهر الماضي
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">الحملات</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportsData.campaigns.total}</div>
            <p className="text-xs text-muted-foreground">
              {reportsData.campaigns.active} حملة نشطة
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إنتاجية الفريق</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportsData.team.productivity}%</div>
            <p className="text-xs text-muted-foreground">
              {reportsData.team.present} من {reportsData.team.total} حاضر اليوم
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Reports Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
          <TabsTrigger value="financial">المالية</TabsTrigger>
          <TabsTrigger value="clients">العملاء</TabsTrigger>
          <TabsTrigger value="performance">الأداء</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>الإيرادات الشهرية</CardTitle>
                <CardDescription>إيرادات آخر 4 أشهر</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {monthlyData.map((item, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{item.month}</span>
                        <span className="font-bold">
                          ${item.revenue.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full bg-primary"
                          style={{
                            width: `${(item.revenue / 50000) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>العملاء الجدد</CardTitle>
                <CardDescription>عملاء جدد آخر 4 أشهر</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {monthlyData.map((item, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-sm font-medium">{item.month}</span>
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full bg-green-600"
                            style={{
                              width: `${(item.clients / 15) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-bold">{item.clients}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>ملخص الأداء</CardTitle>
              <CardDescription>إحصائيات الأداء الشامل</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      معدل التحويل
                    </span>
                    <span className="text-lg font-bold">
                      {(
                        (reportsData.clients.converted /
                          reportsData.clients.total) *
                        100
                      ).toFixed(1)}
                      %
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full bg-green-600"
                      style={{
                        width: `${
                          (reportsData.clients.converted /
                            reportsData.clients.total) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      ميزانية الحملات
                    </span>
                    <span className="text-lg font-bold">
                      {(
                        (reportsData.campaigns.spent /
                          reportsData.campaigns.budget) *
                        100
                      ).toFixed(0)}
                      %
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full bg-orange-600"
                      style={{
                        width: `${
                          (reportsData.campaigns.spent /
                            reportsData.campaigns.budget) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      العملاء النشطون
                    </span>
                    <span className="text-lg font-bold">
                      {(
                        (reportsData.clients.active /
                          reportsData.clients.total) *
                        100
                      ).toFixed(0)}
                      %
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full bg-blue-600"
                      style={{
                        width: `${
                          (reportsData.clients.active /
                            reportsData.clients.total) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="financial">
          <Card>
            <CardHeader>
              <CardTitle>التقارير المالية</CardTitle>
              <CardDescription>تقارير مفصلة للإيرادات والمصروفات</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg border p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">
                          إيرادات هذا الشهر
                        </p>
                        <p className="text-3xl font-bold text-green-600">
                          ${reportsData.revenue.thisMonth.toLocaleString()}
                        </p>
                      </div>
                      <TrendingUp className="h-8 w-8 text-green-600" />
                    </div>
                  </div>

                  <div className="rounded-lg border p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">
                          إيرادات الشهر الماضي
                        </p>
                        <p className="text-3xl font-bold">
                          ${reportsData.revenue.lastMonth.toLocaleString()}
                        </p>
                      </div>
                      <Calendar className="h-8 w-8 text-muted-foreground" />
                    </div>
                  </div>
                </div>

                <div className="text-center text-muted-foreground py-10">
                  سيتم إضافة الرسوم البيانية المالية التفصيلية قريباً
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="clients">
          <Card>
            <CardHeader>
              <CardTitle>تقارير العملاء</CardTitle>
              <CardDescription>إحصائيات وتحليلات العملاء</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-lg border p-6 text-center">
                  <p className="text-sm text-muted-foreground">عملاء نشطون</p>
                  <p className="text-4xl font-bold text-green-600">
                    {reportsData.clients.active}
                  </p>
                </div>
                <div className="rounded-lg border p-6 text-center">
                  <p className="text-sm text-muted-foreground">عملاء جدد</p>
                  <p className="text-4xl font-bold text-blue-600">
                    {reportsData.clients.new}
                  </p>
                </div>
                <div className="rounded-lg border p-6 text-center">
                  <p className="text-sm text-muted-foreground">عملاء محولون</p>
                  <p className="text-4xl font-bold text-purple-600">
                    {reportsData.clients.converted}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance">
          <Card>
            <CardHeader>
              <CardTitle>تقارير الأداء</CardTitle>
              <CardDescription>أداء الفريق والحملات</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="rounded-lg border p-6">
                  <h3 className="mb-4 font-semibold">أداء الفريق</h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        إنتاجية الفريق
                      </p>
                      <p className="text-2xl font-bold">
                        {reportsData.team.productivity}%
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">
                        معدل الحضور
                      </p>
                      <p className="text-2xl font-bold">
                        {(
                          (reportsData.team.present / reportsData.team.total) *
                          100
                        ).toFixed(0)}
                        %
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border p-6">
                  <h3 className="mb-4 font-semibold">أداء الحملات</h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        معدل إنجاز الحملات
                      </p>
                      <p className="text-2xl font-bold">
                        {(
                          (reportsData.campaigns.completed /
                            reportsData.campaigns.total) *
                          100
                        ).toFixed(0)}
                        %
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">
                        كفاءة الميزانية
                      </p>
                      <p className="text-2xl font-bold">
                        {(
                          (reportsData.campaigns.spent /
                            reportsData.campaigns.budget) *
                          100
                        ).toFixed(0)}
                        %
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Quick Reports */}
      <Card>
        <CardHeader>
          <CardTitle>تقارير سريعة</CardTitle>
          <CardDescription>اختر تقريراً لتصديره</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            <Button variant="outline" className="justify-start">
              <FileText className="ml-2 h-4 w-4" />
              تقرير العملاء الشامل
            </Button>
            <Button variant="outline" className="justify-start">
              <FileText className="ml-2 h-4 w-4" />
              تقرير الإيرادات الشهري
            </Button>
            <Button variant="outline" className="justify-start">
              <FileText className="ml-2 h-4 w-4" />
              تقرير أداء الحملات
            </Button>
            <Button variant="outline" className="justify-start">
              <FileText className="ml-2 h-4 w-4" />
              تقرير حضور الموظفين
            </Button>
            <Button variant="outline" className="justify-start">
              <FileText className="ml-2 h-4 w-4" />
              تقرير المصروفات
            </Button>
            <Button variant="outline" className="justify-start">
              <FileText className="ml-2 h-4 w-4" />
              تقرير المبيعات
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
