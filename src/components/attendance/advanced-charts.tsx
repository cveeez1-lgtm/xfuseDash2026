'use client';

import { useMemo } from 'react';
import { Attendance, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ComposedChart
} from 'recharts';
import { 
  BarChart3, 
  TrendingUp, 
  PieChart as PieChartIcon, 
  Activity,
  Users,
  Clock
} from 'lucide-react';
import { format, parseISO, startOfWeek, endOfWeek, eachDayOfInterval, subDays, getDay } from 'date-fns';
import { ar } from 'date-fns/locale';

interface Props {
  attendanceRecords: Attendance[];
  users?: User[];
  dateRange?: { from: Date; to: Date };
}

const COLORS = ['#22c55e', '#f97316', '#ef4444', '#8b5cf6', '#3b82f6', '#14b8a6', '#f59e0b'];
const WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export default function AdvancedCharts({ attendanceRecords, users = [], dateRange }: Props) {
  // بيانات الاتجاه اليومي (آخر 30 يوم)
  const dailyTrendData = useMemo(() => {
    const last30Days = Array.from({ length: 30 }, (_, i) => subDays(new Date(), 29 - i));
    
    return last30Days.map(date => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const dayRecords = attendanceRecords.filter(r => r.date === dateStr);
      
      const present = dayRecords.filter(r => r.check_in && !r.is_late).length;
      const late = dayRecords.filter(r => r.is_late).length;
      const absent = (users.length || 0) - dayRecords.length;
      const remote = dayRecords.filter(r => r.work_location === 'remote').length;

      return {
        date: format(date, 'dd/MM'),
        fullDate: format(date, 'EEEE dd MMMM', { locale: ar }),
        حاضر: present,
        متأخر: late,
        غائب: Math.max(0, absent),
        'عن بُعد': remote,
        total: dayRecords.length,
      };
    });
  }, [attendanceRecords, users]);

  // توزيع حسب أيام الأسبوع
  const weekdayDistribution = useMemo(() => {
    const distribution = WEEKDAYS.map((day, index) => ({
      day,
      dayIndex: index,
      حضور: 0,
      تأخير: 0,
      غياب: 0,
      متوسط_الساعات: 0,
      count: 0,
    }));

    attendanceRecords.forEach(record => {
      const dayIndex = getDay(parseISO(record.date));
      distribution[dayIndex].count++;
      
      if (record.check_in && !record.is_late) distribution[dayIndex].حضور++;
      else if (record.is_late) distribution[dayIndex].تأخير++;
    });

    // حساب النسب
    return distribution.map(d => ({
      ...d,
      حضور: d.count > 0 ? Math.round((d.حضور / d.count) * 100) : 0,
      تأخير: d.count > 0 ? Math.round((d.تأخير / d.count) * 100) : 0,
    }));
  }, [attendanceRecords]);

  // توزيع مواقع العمل
  const locationDistribution = useMemo(() => {
    const locations: Record<string, number> = {
      'المكتب': 0,
      'عن بُعد': 0,
      'موقع العميل': 0,
    };

    attendanceRecords.forEach(record => {
      if (record.work_location === 'office') locations['المكتب']++;
      else if (record.work_location === 'remote') locations['عن بُعد']++;
      else if (record.work_location === 'client_visit') locations['موقع العميل']++;
      else locations['المكتب']++;
    });

    return Object.entries(locations).map(([name, value]) => ({
      name,
      value,
      percentage: attendanceRecords.length > 0 ? Math.round((value / attendanceRecords.length) * 100) : 0,
    }));
  }, [attendanceRecords]);

  // أداء الموظفين
  const employeePerformance = useMemo(() => {
    if (!users.length) return [];

    return users.map(user => {
      const userRecords = attendanceRecords.filter(r => r.user_id === user.id);
      const presentDays = userRecords.filter(r => r.check_in).length;
      const lateDays = userRecords.filter(r => r.is_late).length;
      const totalLateMinutes = userRecords.reduce((sum, r) => sum + (r.late_minutes || 0), 0);
      const totalOvertimeMinutes = userRecords.reduce((sum, r) => sum + (r.overtime_minutes || 0), 0);

      return {
        name: user.name || user.email?.split('@')[0] || 'موظف',
        الحضور: presentDays,
        التأخير: lateDays,
        'دقائق التأخير': totalLateMinutes,
        'ساعات إضافية': Math.round(totalOvertimeMinutes / 60 * 10) / 10,
        نسبة_الالتزام: presentDays > 0 ? Math.round(((presentDays - lateDays) / presentDays) * 100) : 0,
      };
    }).sort((a, b) => b.نسبة_الالتزام - a.نسبة_الالتزام).slice(0, 10);
  }, [attendanceRecords, users]);

  // مخطط رادار للأداء العام
  const performanceRadar = useMemo(() => {
    const totalRecords = attendanceRecords.length;
    if (totalRecords === 0) return [];

    const onTime = attendanceRecords.filter(r => r.check_in && !r.is_late).length;
    const late = attendanceRecords.filter(r => r.is_late).length;
    const overtime = attendanceRecords.filter(r => (r.overtime_minutes || 0) > 0).length;
    const remote = attendanceRecords.filter(r => r.work_location === 'remote').length;
    const earlyCheckout = attendanceRecords.filter(r => r.auto_checkout).length;

    return [
      { metric: 'الالتزام بالوقت', value: Math.round((onTime / totalRecords) * 100), fullMark: 100 },
      { metric: 'العمل الإضافي', value: Math.round((overtime / totalRecords) * 100), fullMark: 100 },
      { metric: 'العمل عن بُعد', value: Math.round((remote / totalRecords) * 100), fullMark: 100 },
      { metric: 'الانصراف المبكر', value: 100 - Math.round((earlyCheckout / totalRecords) * 100), fullMark: 100 },
      { metric: 'معدل الحضور', value: Math.round((totalRecords / (users.length * 22 || 1)) * 100), fullMark: 100 },
    ];
  }, [attendanceRecords, users]);

  // ساعات العمل حسب الأسبوع
  const weeklyHours = useMemo(() => {
    const weeks: Record<string, { week: string; hours: number; count: number }> = {};

    attendanceRecords.forEach(record => {
      const date = parseISO(record.date);
      const weekStart = format(startOfWeek(date, { weekStartsOn: 0 }), 'dd/MM');
      const weekEnd = format(endOfWeek(date, { weekStartsOn: 0 }), 'dd/MM');
      const weekKey = `${weekStart}-${weekEnd}`;

      if (!weeks[weekKey]) {
        weeks[weekKey] = { week: weekKey, hours: 0, count: 0 };
      }

      // تحويل ساعات العمل لرقم
      if (record.work_hours) {
        const [h, m] = record.work_hours.split(':').map(Number);
        weeks[weekKey].hours += h + m / 60;
        weeks[weekKey].count++;
      }
    });

    return Object.values(weeks)
      .map(w => ({
        ...w,
        متوسط_الساعات: w.count > 0 ? Math.round((w.hours / w.count) * 10) / 10 : 0,
        إجمالي_الساعات: Math.round(w.hours * 10) / 10,
      }))
      .slice(-8);
  }, [attendanceRecords]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background border rounded-lg shadow-lg p-3">
          <p className="font-medium mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="trend" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5">
          <TabsTrigger value="trend" className="gap-1">
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">الاتجاه</span>
          </TabsTrigger>
          <TabsTrigger value="distribution" className="gap-1">
            <PieChartIcon className="h-4 w-4" />
            <span className="hidden sm:inline">التوزيع</span>
          </TabsTrigger>
          <TabsTrigger value="weekday" className="gap-1">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">الأيام</span>
          </TabsTrigger>
          <TabsTrigger value="employees" className="gap-1">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">الموظفين</span>
          </TabsTrigger>
          <TabsTrigger value="hours" className="gap-1">
            <Clock className="h-4 w-4" />
            <span className="hidden sm:inline">الساعات</span>
          </TabsTrigger>
        </TabsList>

        {/* مخطط الاتجاه اليومي */}
        <TabsContent value="trend">
          <Card>
            <CardHeader>
              <CardTitle>اتجاه الحضور - آخر 30 يوم</CardTitle>
              <CardDescription>تتبع نمط الحضور والتأخير على مدار الشهر</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyTrendData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Area type="monotone" dataKey="حاضر" stackId="1" stroke="#22c55e" fill="#22c55e" fillOpacity={0.6} />
                    <Area type="monotone" dataKey="متأخر" stackId="1" stroke="#f97316" fill="#f97316" fillOpacity={0.6} />
                    <Area type="monotone" dataKey="عن بُعد" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* توزيع مواقع العمل */}
        <TabsContent value="distribution">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>توزيع مواقع العمل</CardTitle>
                <CardDescription>نسبة كل موقع عمل</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={locationDistribution}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, percentage }) => `${name} (${percentage}%)`}
                      >
                        {locationDistribution.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>مخطط الأداء العام</CardTitle>
                <CardDescription>نظرة شاملة على مؤشرات الأداء</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={performanceRadar}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} />
                      <Radar
                        name="الأداء"
                        dataKey="value"
                        stroke="#8b5cf6"
                        fill="#8b5cf6"
                        fillOpacity={0.5}
                      />
                      <Tooltip content={<CustomTooltip />} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* توزيع أيام الأسبوع */}
        <TabsContent value="weekday">
          <Card>
            <CardHeader>
              <CardTitle>الأداء حسب أيام الأسبوع</CardTitle>
              <CardDescription>مقارنة نسب الحضور والتأخير لكل يوم</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekdayDistribution} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" domain={[0, 100]} unit="%" />
                    <YAxis type="category" dataKey="day" width={60} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="حضور" fill="#22c55e" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="تأخير" fill="#f97316" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* أداء الموظفين */}
        <TabsContent value="employees">
          <Card>
            <CardHeader>
              <CardTitle>أداء الموظفين - أفضل 10</CardTitle>
              <CardDescription>مقارنة الحضور والتأخير للموظفين</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={employeePerformance} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="الحضور" fill="#22c55e" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="التأخير" fill="#f97316" radius={[0, 4, 4, 0]} />
                    <Line type="monotone" dataKey="نسبة_الالتزام" stroke="#8b5cf6" strokeWidth={2} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ساعات العمل الأسبوعية */}
        <TabsContent value="hours">
          <Card>
            <CardHeader>
              <CardTitle>ساعات العمل الأسبوعية</CardTitle>
              <CardDescription>متوسط وإجمالي ساعات العمل لكل أسبوع</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={weeklyHours}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar yAxisId="left" dataKey="إجمالي_الساعات" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="متوسط_الساعات" stroke="#22c55e" strokeWidth={2} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
