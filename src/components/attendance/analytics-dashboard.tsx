'use client';

import { useMemo } from 'react';
import { Attendance, User, TeamAttendanceStats } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Clock, 
  MapPin, 
  AlertTriangle,
  CheckCircle,
  Calendar,
  Award
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, parseISO, getDay, startOfWeek, endOfWeek, subMonths } from 'date-fns';
import { ar } from 'date-fns/locale';
import { intervalToHours } from '@/lib/attendance-utils';

interface Props {
  attendanceRecords: Attendance[];
  users: User[];
  teamStats: TeamAttendanceStats;
}

// ألوان الأيام
const DAY_COLORS = {
  present: 'bg-green-500',
  late: 'bg-orange-500',
  absent: 'bg-red-500',
  leave: 'bg-purple-500',
  weekend: 'bg-gray-200',
  future: 'bg-gray-100',
};

export default function AnalyticsDashboard({ attendanceRecords, users, teamStats }: Props) {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const lastMonthStart = startOfMonth(subMonths(now, 1));
  const lastMonthEnd = endOfMonth(subMonths(now, 1));

  // حساب إحصائيات الشهر الحالي
  const currentMonthStats = useMemo(() => {
    const thisMonthRecords = attendanceRecords.filter(r => {
      const date = parseISO(r.date);
      return date >= monthStart && date <= monthEnd;
    });

    const lastMonthRecords = attendanceRecords.filter(r => {
      const date = parseISO(r.date);
      return date >= lastMonthStart && date <= lastMonthEnd;
    });

    const totalWorkHours = thisMonthRecords.reduce((sum, r) => sum + intervalToHours(r.work_hours), 0);
    const lastMonthWorkHours = lastMonthRecords.reduce((sum, r) => sum + intervalToHours(r.work_hours), 0);
    
    const lateCount = thisMonthRecords.filter(r => r.is_late).length;
    const lastMonthLateCount = lastMonthRecords.filter(r => r.is_late).length;

    const avgHoursPerDay = thisMonthRecords.length > 0 ? totalWorkHours / thisMonthRecords.length : 0;
    const lastMonthAvgHours = lastMonthRecords.length > 0 ? lastMonthWorkHours / lastMonthRecords.length : 0;

    return {
      totalWorkHours,
      workHoursChange: totalWorkHours - lastMonthWorkHours,
      lateCount,
      lateCountChange: lateCount - lastMonthLateCount,
      avgHoursPerDay,
      avgHoursChange: avgHoursPerDay - lastMonthAvgHours,
      totalRecords: thisMonthRecords.length,
    };
  }, [attendanceRecords, monthStart, monthEnd, lastMonthStart, lastMonthEnd]);

  // إحصائيات توزيع أماكن العمل
  const locationStats = useMemo(() => {
    const thisMonthRecords = attendanceRecords.filter(r => {
      const date = parseISO(r.date);
      return date >= monthStart && date <= monthEnd;
    });

    const office = thisMonthRecords.filter(r => r.work_location === 'office').length;
    const remote = thisMonthRecords.filter(r => r.work_location === 'remote').length;
    const clientVisit = thisMonthRecords.filter(r => r.work_location === 'client_visit').length;
    const total = thisMonthRecords.length || 1;

    return {
      office: { count: office, percent: (office / total) * 100 },
      remote: { count: remote, percent: (remote / total) * 100 },
      clientVisit: { count: clientVisit, percent: (clientVisit / total) * 100 },
    };
  }, [attendanceRecords, monthStart, monthEnd]);

  // أفضل الموظفين
  const topPerformers = useMemo(() => {
    const userStatsMap = new Map<string, { 
      userId: string; 
      name: string; 
      onTimeCount: number; 
      totalDays: number;
      totalHours: number;
      points: number;
    }>();

    const thisMonthRecords = attendanceRecords.filter(r => {
      const date = parseISO(r.date);
      return date >= monthStart && date <= monthEnd;
    });

    thisMonthRecords.forEach(record => {
      const userId = record.user_id;
      const userName = record.user?.name || 'غير معروف';
      
      if (!userStatsMap.has(userId)) {
        userStatsMap.set(userId, {
          userId,
          name: userName,
          onTimeCount: 0,
          totalDays: 0,
          totalHours: 0,
          points: 0,
        });
      }

      const stats = userStatsMap.get(userId)!;
      stats.totalDays++;
      if (!record.is_late && record.check_in) stats.onTimeCount++;
      stats.totalHours += intervalToHours(record.work_hours);
      stats.points += record.points || 0;
    });

    return Array.from(userStatsMap.values())
      .sort((a, b) => b.points - a.points)
      .slice(0, 5);
  }, [attendanceRecords, monthStart, monthEnd]);

  // توزيع الحضور على أيام الأسبوع
  const weekdayDistribution = useMemo(() => {
    const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const distribution = new Array(7).fill(0);
    const lateByDay = new Array(7).fill(0);

    const thisMonthRecords = attendanceRecords.filter(r => {
      const date = parseISO(r.date);
      return date >= monthStart && date <= monthEnd;
    });

    thisMonthRecords.forEach(record => {
      const dayOfWeek = getDay(parseISO(record.date));
      distribution[dayOfWeek]++;
      if (record.is_late) lateByDay[dayOfWeek]++;
    });

    const maxCount = Math.max(...distribution, 1);

    return days.map((name, index) => ({
      name,
      count: distribution[index],
      lateCount: lateByDay[index],
      percent: (distribution[index] / maxCount) * 100,
    }));
  }, [attendanceRecords, monthStart, monthEnd]);

  // Heat Map للشهر الحالي
  const heatMapData = useMemo(() => {
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    
    return days.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const dayOfWeek = getDay(day);
      const isFriday = dayOfWeek === 5;
      const isFuture = day > now;

      if (isFuture) {
        return { date: day, status: 'future', count: 0 };
      }

      if (isFriday) {
        return { date: day, status: 'weekend', count: 0 };
      }

      const dayRecords = attendanceRecords.filter(r => r.date === dateStr);
      const presentCount = dayRecords.filter(r => r.check_in).length;
      const lateCount = dayRecords.filter(r => r.is_late).length;
      const absentCount = users.length - presentCount;

      let status = 'absent';
      if (presentCount > 0) {
        status = lateCount > presentCount / 2 ? 'late' : 'present';
      }

      return { date: day, status, count: presentCount, lateCount, absentCount };
    });
  }, [attendanceRecords, users, monthStart, monthEnd, now]);

  return (
    <div className="space-y-6">
      {/* ملخص سريع */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي ساعات العمل</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currentMonthStats.totalWorkHours.toFixed(0)} ساعة</div>
            <div className="flex items-center text-xs text-muted-foreground">
              {currentMonthStats.workHoursChange >= 0 ? (
                <>
                  <TrendingUp className="h-3 w-3 text-green-500 ml-1" />
                  <span className="text-green-600">+{currentMonthStats.workHoursChange.toFixed(0)} عن الشهر الماضي</span>
                </>
              ) : (
                <>
                  <TrendingDown className="h-3 w-3 text-red-500 ml-1" />
                  <span className="text-red-600">{currentMonthStats.workHoursChange.toFixed(0)} عن الشهر الماضي</span>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">متوسط ساعات العمل</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currentMonthStats.avgHoursPerDay.toFixed(1)} ساعة/يوم</div>
            <div className="flex items-center text-xs text-muted-foreground">
              {currentMonthStats.avgHoursChange >= 0 ? (
                <>
                  <TrendingUp className="h-3 w-3 text-green-500 ml-1" />
                  <span className="text-green-600">+{currentMonthStats.avgHoursChange.toFixed(1)}</span>
                </>
              ) : (
                <>
                  <TrendingDown className="h-3 w-3 text-red-500 ml-1" />
                  <span className="text-red-600">{currentMonthStats.avgHoursChange.toFixed(1)}</span>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">حالات التأخير</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{currentMonthStats.lateCount}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              {currentMonthStats.lateCountChange <= 0 ? (
                <>
                  <TrendingDown className="h-3 w-3 text-green-500 ml-1" />
                  <span className="text-green-600">{currentMonthStats.lateCountChange} عن الشهر الماضي</span>
                </>
              ) : (
                <>
                  <TrendingUp className="h-3 w-3 text-red-500 ml-1" />
                  <span className="text-red-600">+{currentMonthStats.lateCountChange} عن الشهر الماضي</span>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">معدل الالتزام</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{teamStats.punctuality_rate.toFixed(1)}%</div>
            <Progress value={teamStats.punctuality_rate} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* توزيع أماكن العمل */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              توزيع أماكن العمل
            </CardTitle>
            <CardDescription>نسب العمل من المكتب وعن بُعد وزيارات العملاء</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <span className="text-sm font-medium">المكتب</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {locationStats.office.count} ({locationStats.office.percent.toFixed(1)}%)
                </span>
              </div>
              <Progress value={locationStats.office.percent} className="h-2" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-purple-500" />
                  <span className="text-sm font-medium">عن بُعد</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {locationStats.remote.count} ({locationStats.remote.percent.toFixed(1)}%)
                </span>
              </div>
              <Progress value={locationStats.remote.percent} className="h-2" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="text-sm font-medium">زيارات عملاء</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {locationStats.clientVisit.count} ({locationStats.clientVisit.percent.toFixed(1)}%)
                </span>
              </div>
              <Progress value={locationStats.clientVisit.percent} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* توزيع أيام الأسبوع */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              توزيع الحضور على أيام الأسبوع
            </CardTitle>
            <CardDescription>عدد سجلات الحضور لكل يوم</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {weekdayDistribution.map((day, index) => (
                <div key={day.name}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">{day.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">{day.count}</span>
                      {day.lateCount > 0 && (
                        <Badge variant="outline" className="text-orange-600 text-xs">
                          {day.lateCount} متأخر
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="relative h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className="absolute h-full bg-primary rounded-full transition-all"
                      style={{ width: `${day.percent}%` }}
                    />
                    {day.lateCount > 0 && (
                      <div 
                        className="absolute h-full bg-orange-500 rounded-full"
                        style={{ 
                          width: `${(day.lateCount / (day.count || 1)) * day.percent}%`,
                          right: 0
                        }}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* أفضل الموظفين */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5 text-yellow-500" />
            أفضل الموظفين هذا الشهر
          </CardTitle>
          <CardDescription>بناءً على نقاط الالتزام والحضور</CardDescription>
        </CardHeader>
        <CardContent>
          {topPerformers.length > 0 ? (
            <div className="space-y-4">
              {topPerformers.map((performer, index) => (
                <div 
                  key={performer.userId}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`
                      w-8 h-8 rounded-full flex items-center justify-center font-bold text-white
                      ${index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-amber-600' : 'bg-gray-300'}
                    `}>
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{performer.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {performer.totalDays} يوم حضور • {performer.onTimeCount} في الوقت
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-yellow-600">{performer.points} نقطة</p>
                    <p className="text-xs text-muted-foreground">
                      {performer.totalHours.toFixed(1)} ساعة
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              لا توجد بيانات كافية لعرض أفضل الموظفين
            </div>
          )}
        </CardContent>
      </Card>

      {/* Heat Map للشهر */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            خريطة الحضور - {format(now, 'MMMM yyyy', { locale: ar })}
          </CardTitle>
          <CardDescription>نظرة عامة على حالة الحضور اليومية</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1">
            {heatMapData.map((day, index) => (
              <div
                key={index}
                className={`
                  w-8 h-8 rounded-md flex items-center justify-center text-xs font-medium cursor-default
                  ${DAY_COLORS[day.status as keyof typeof DAY_COLORS]}
                  ${day.status === 'present' ? 'text-white' : ''}
                  ${day.status === 'late' ? 'text-white' : ''}
                  ${day.status === 'absent' ? 'text-white' : ''}
                `}
                title={`${format(day.date, 'dd/MM')} - ${
                  day.status === 'present' ? `${day.count} حاضر` :
                  day.status === 'late' ? `${day.lateCount} متأخر` :
                  day.status === 'absent' ? 'غياب' :
                  day.status === 'weekend' ? 'عطلة' : 'قادم'
                }`}
              >
                {format(day.date, 'd')}
              </div>
            ))}
          </div>
          
          {/* مفتاح الألوان */}
          <div className="flex items-center gap-4 mt-4 pt-4 border-t">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-green-500" />
              <span className="text-xs">حاضر</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-orange-500" />
              <span className="text-xs">تأخير</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-red-500" />
              <span className="text-xs">غياب</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-gray-200" />
              <span className="text-xs">عطلة</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-gray-100" />
              <span className="text-xs">قادم</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* تحذيرات الموظفين المعرضين للخطر */}
      {teamStats.employees_at_risk.length > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-800">
              <AlertTriangle className="h-5 w-5" />
              موظفون يحتاجون متابعة
            </CardTitle>
            <CardDescription className="text-orange-700">
              موظفون لديهم مؤشرات تحتاج اهتمام خاص
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {teamStats.employees_at_risk.map((employee, index) => (
                <div 
                  key={index}
                  className="flex items-center justify-between p-3 bg-white rounded-lg border border-orange-200"
                >
                  <div>
                    <p className="font-medium">{employee.user_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {employee.risk_type === 'excessive_overtime' && 'وقت إضافي مفرط'}
                      {employee.risk_type === 'working_off_days' && 'العمل في أيام العطلة'}
                      {employee.risk_type === 'frequent_absences' && 'غيابات متكررة'}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-orange-600">
                    {employee.risk_type === 'excessive_overtime' && `${employee.metric_value} ساعة`}
                    {employee.risk_type === 'working_off_days' && `${employee.metric_value} أيام`}
                    {employee.risk_type === 'frequent_absences' && `${employee.metric_value} غياب`}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
