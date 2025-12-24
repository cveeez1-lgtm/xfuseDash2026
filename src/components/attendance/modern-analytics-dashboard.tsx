'use client';

import { useMemo } from 'react';
import { Attendance, User, TeamAttendanceStats } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format, parseISO, startOfMonth, endOfMonth, subMonths, eachDayOfInterval, getDay, startOfWeek, endOfWeek } from 'date-fns';
import { ar } from 'date-fns/locale';
import { motion } from 'framer-motion';
import CountUp from 'react-countup';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  MapPin, 
  AlertTriangle,
  CheckCircle2,
  Timer,
  Users,
  Award,
  Target,
  Calendar,
  BarChart3,
  Activity,
  Zap,
  Building,
  Home,
  Briefcase
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { intervalToHours } from '@/lib/attendance-utils';

interface Props {
  attendanceRecords: Attendance[];
  users: User[];
  teamStats: TeamAttendanceStats;
}

// Custom tooltip for charts
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border rounded-lg p-3 shadow-lg">
        <p className="font-medium text-sm">{label}</p>
        {payload.map((item: any, index: number) => (
          <p key={index} className="text-sm" style={{ color: item.color }}>
            {item.name}: {item.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// Trend indicator
function TrendIndicator({ value, suffix = '' }: { value: number; suffix?: string }) {
  const isPositive = value >= 0;
  const Icon = isPositive ? TrendingUp : TrendingDown;
  
  return (
    <div className={cn(
      "flex items-center gap-1 text-sm font-medium",
      isPositive ? "text-emerald-600" : "text-red-600"
    )}>
      <Icon className="w-4 h-4" />
      <span>{isPositive ? '+' : ''}{value.toFixed(1)}{suffix}</span>
    </div>
  );
}

// KPI Card
function KPICard({ 
  title, 
  value, 
  change, 
  icon: Icon, 
  color,
  suffix = ''
}: { 
  title: string; 
  value: number; 
  change?: number; 
  icon: any; 
  color: string;
  suffix?: string;
}) {
  const colorClasses: Record<string, { bg: string; text: string; icon: string }> = {
    blue: { bg: 'bg-blue-50 dark:bg-blue-950/30', text: 'text-blue-600', icon: 'bg-blue-100 dark:bg-blue-900/50' },
    green: { bg: 'bg-emerald-50 dark:bg-emerald-950/30', text: 'text-emerald-600', icon: 'bg-emerald-100 dark:bg-emerald-900/50' },
    amber: { bg: 'bg-amber-50 dark:bg-amber-950/30', text: 'text-amber-600', icon: 'bg-amber-100 dark:bg-amber-900/50' },
    purple: { bg: 'bg-purple-50 dark:bg-purple-950/30', text: 'text-purple-600', icon: 'bg-purple-100 dark:bg-purple-900/50' },
    red: { bg: 'bg-red-50 dark:bg-red-950/30', text: 'text-red-600', icon: 'bg-red-100 dark:bg-red-900/50' },
  };
  
  const colors = colorClasses[color] || colorClasses.blue;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      className={cn("rounded-2xl p-4 transition-all", colors.bg)}
    >
      <div className="flex items-start justify-between">
        <div className={cn("p-2 rounded-xl", colors.icon)}>
          <Icon className={cn("w-5 h-5", colors.text)} />
        </div>
        {change !== undefined && <TrendIndicator value={change} suffix="%" />}
      </div>
      <div className="mt-3">
        <p className={cn("text-3xl font-bold", colors.text)}>
          <CountUp end={value} duration={2} decimals={suffix === 'h' ? 1 : 0} />
          {suffix}
        </p>
        <p className="text-sm text-muted-foreground mt-1">{title}</p>
      </div>
    </motion.div>
  );
}

export default function ModernAnalyticsDashboard({ attendanceRecords, users, teamStats }: Props) {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const lastMonthStart = startOfMonth(subMonths(now, 1));
  const lastMonthEnd = endOfMonth(subMonths(now, 1));

  // Calculate monthly stats with comparison
  const monthlyStats = useMemo(() => {
    const thisMonth = attendanceRecords.filter(r => {
      const date = parseISO(r.date);
      return date >= monthStart && date <= monthEnd;
    });

    const lastMonth = attendanceRecords.filter(r => {
      const date = parseISO(r.date);
      return date >= lastMonthStart && date <= lastMonthEnd;
    });

    const thisMonthHours = thisMonth.reduce((sum, r) => sum + intervalToHours(r.work_hours), 0);
    const lastMonthHours = lastMonth.reduce((sum, r) => sum + intervalToHours(r.work_hours), 0);
    
    const thisMonthLate = thisMonth.filter(r => r.is_late).length;
    const lastMonthLate = lastMonth.filter(r => r.is_late).length;

    const thisMonthOnTime = thisMonth.filter(r => !r.is_late && r.check_in).length;
    const lastMonthOnTime = lastMonth.filter(r => !r.is_late && r.check_in).length;

    const avgHours = thisMonth.length > 0 ? thisMonthHours / thisMonth.length : 0;
    const lastAvgHours = lastMonth.length > 0 ? lastMonthHours / lastMonth.length : 0;

    return {
      totalHours: thisMonthHours,
      hoursChange: lastMonthHours > 0 ? ((thisMonthHours - lastMonthHours) / lastMonthHours) * 100 : 0,
      lateCount: thisMonthLate,
      lateChange: lastMonthLate > 0 ? ((thisMonthLate - lastMonthLate) / lastMonthLate) * 100 : 0,
      onTimeCount: thisMonthOnTime,
      onTimeChange: lastMonthOnTime > 0 ? ((thisMonthOnTime - lastMonthOnTime) / lastMonthOnTime) * 100 : 0,
      avgHours,
      avgChange: lastAvgHours > 0 ? ((avgHours - lastAvgHours) / lastAvgHours) * 100 : 0,
      totalDays: thisMonth.length,
    };
  }, [attendanceRecords, monthStart, monthEnd, lastMonthStart, lastMonthEnd]);

  // Daily attendance chart data
  const dailyChartData = useMemo(() => {
    const days = eachDayOfInterval({ start: monthStart, end: now > monthEnd ? monthEnd : now });
    
    return days.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const dayRecords = attendanceRecords.filter(r => r.date === dateStr);
      
      return {
        date: format(day, 'd', { locale: ar }),
        حاضر: dayRecords.filter(r => !r.is_late).length,
        متأخر: dayRecords.filter(r => r.is_late).length,
      };
    });
  }, [attendanceRecords, monthStart, monthEnd, now]);

  // Work location distribution
  const locationData = useMemo(() => {
    const thisMonth = attendanceRecords.filter(r => {
      const date = parseISO(r.date);
      return date >= monthStart && date <= monthEnd;
    });

    const office = thisMonth.filter(r => r.work_location === 'office').length;
    const remote = thisMonth.filter(r => r.work_location === 'remote').length;
    const client = thisMonth.filter(r => r.work_location === 'client_visit').length;

    return [
      { name: 'المكتب', value: office, color: '#3B82F6' },
      { name: 'عن بُعد', value: remote, color: '#10B981' },
      { name: 'زيارة عميل', value: client, color: '#8B5CF6' },
    ].filter(d => d.value > 0);
  }, [attendanceRecords, monthStart, monthEnd]);

  // Weekday distribution
  const weekdayData = useMemo(() => {
    const days = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
    const distribution = new Array(7).fill(0).map((_, i) => ({
      day: days[i],
      حضور: 0,
      تأخير: 0,
    }));

    const thisMonth = attendanceRecords.filter(r => {
      const date = parseISO(r.date);
      return date >= monthStart && date <= monthEnd;
    });

    thisMonth.forEach(r => {
      const dayIndex = getDay(parseISO(r.date));
      if (r.is_late) {
        distribution[dayIndex].تأخير++;
      } else {
        distribution[dayIndex].حضور++;
      }
    });

    return distribution;
  }, [attendanceRecords, monthStart, monthEnd]);

  // Hours trend for the week
  const hoursTrend = useMemo(() => {
    const weekStart = startOfWeek(now, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 0 });
    const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
    
    return days.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const dayRecords = attendanceRecords.filter(r => r.date === dateStr);
      const hours = dayRecords.reduce((sum, r) => sum + intervalToHours(r.work_hours), 0);
      
      return {
        day: format(day, 'EEE', { locale: ar }),
        ساعات: Math.round(hours * 10) / 10,
      };
    });
  }, [attendanceRecords, now]);

  // Top performers
  const topPerformers = useMemo(() => {
    const thisMonth = attendanceRecords.filter(r => {
      const date = parseISO(r.date);
      return date >= monthStart && date <= monthEnd;
    });

    const userMap = new Map<string, { points: number; hours: number; onTime: number }>();
    
    thisMonth.forEach(r => {
      const current = userMap.get(r.user_id) || { points: 0, hours: 0, onTime: 0 };
      current.points += r.points || 0;
      current.hours += intervalToHours(r.work_hours);
      if (!r.is_late && r.check_in) current.onTime++;
      userMap.set(r.user_id, current);
    });

    return Array.from(userMap.entries())
      .map(([userId, stats]) => ({
        user: users.find(u => u.id === userId),
        ...stats
      }))
      .filter(s => s.user)
      .sort((a, b) => b.points - a.points)
      .slice(0, 5);
  }, [attendanceRecords, users, monthStart, monthEnd]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="إجمالي ساعات العمل"
          value={monthlyStats.totalHours}
          change={monthlyStats.hoursChange}
          icon={Clock}
          color="blue"
          suffix="h"
        />
        <KPICard
          title="حضور في الوقت"
          value={monthlyStats.onTimeCount}
          change={monthlyStats.onTimeChange}
          icon={CheckCircle2}
          color="green"
        />
        <KPICard
          title="حالات التأخير"
          value={monthlyStats.lateCount}
          change={monthlyStats.lateChange}
          icon={Timer}
          color="amber"
        />
        <KPICard
          title="متوسط الساعات/يوم"
          value={monthlyStats.avgHours}
          change={monthlyStats.avgChange}
          icon={Target}
          color="purple"
          suffix="h"
        />
      </div>

      {/* Main Charts */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Daily Attendance Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-500" />
              الحضور اليومي - {format(now, 'MMMM yyyy', { locale: ar })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyChartData}>
                  <defs>
                    <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorLate" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="حاضر" stroke="#10B981" fillOpacity={1} fill="url(#colorPresent)" />
                  <Area type="monotone" dataKey="متأخر" stroke="#F59E0B" fillOpacity={1} fill="url(#colorLate)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Work Location Pie Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-purple-500" />
              توزيع أماكن العمل
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={locationData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {locationData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Charts */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Weekday Distribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-500" />
              توزيع الحضور على الأسبوع
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekdayData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="حضور" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="تأخير" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Weekly Hours Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-500" />
              ساعات العمل هذا الأسبوع
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={hoursTrend}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line 
                    type="monotone" 
                    dataKey="ساعات" 
                    stroke="#06B6D4" 
                    strokeWidth={3}
                    dot={{ fill: '#06B6D4', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Performers */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Award className="w-4 h-4 text-yellow-500" />
            أفضل الموظفين حسب النقاط
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {topPerformers.map((item, index) => (
              <motion.div
                key={item.user?.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                className={cn(
                  "p-4 rounded-xl text-center",
                  index === 0 && "bg-gradient-to-br from-yellow-100 to-amber-100 dark:from-yellow-900/30 dark:to-amber-900/30 border-yellow-300 border",
                  index === 1 && "bg-gradient-to-br from-slate-100 to-gray-100 dark:from-slate-800/50 dark:to-gray-800/50 border-slate-300 border",
                  index === 2 && "bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 border-amber-300 border",
                  index > 2 && "bg-muted/50 border"
                )}
              >
                <div className={cn(
                  "w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center text-xl font-bold",
                  index === 0 && "bg-yellow-500 text-white",
                  index === 1 && "bg-slate-400 text-white",
                  index === 2 && "bg-amber-600 text-white",
                  index > 2 && "bg-muted text-muted-foreground"
                )}>
                  {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : index + 1}
                </div>
                <Avatar className="w-14 h-14 mx-auto mb-2 border-2 border-background shadow-md">
                  <AvatarImage src={item.user?.photo_url || undefined} />
                  <AvatarFallback>{item.user?.name?.charAt(0)}</AvatarFallback>
                </Avatar>
                <p className="font-medium text-sm truncate">{item.user?.name}</p>
                <p className="text-2xl font-bold text-primary mt-1">{item.points}</p>
                <p className="text-xs text-muted-foreground">نقطة</p>
                <div className="mt-2 flex justify-center gap-2 text-xs">
                  <Badge variant="outline" className="text-xs">
                    <Clock className="w-3 h-3 ml-1" />
                    {item.hours.toFixed(0)}h
                  </Badge>
                  <Badge variant="outline" className="text-xs text-emerald-600">
                    <CheckCircle2 className="w-3 h-3 ml-1" />
                    {item.onTime}
                  </Badge>
                </div>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
