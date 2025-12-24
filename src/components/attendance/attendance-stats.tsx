'use client';

import { Attendance, User, AttendanceSettings } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format, startOfMonth, endOfMonth, differenceInDays } from 'date-fns';
import { ar } from 'date-fns/locale';
import { 
  Clock, 
  TrendingUp, 
  TrendingDown,
  Calendar,
  AlertCircle,
  Award,
  Timer,
  Flame,
  Target,
  Zap
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  calculateAttendanceStats,
  calculateLateToAbsenceDays,
  calculateMissingAttendanceDays,
  calculateTotalAbsenceDays,
} from '@/lib/attendance-utils';

interface Props {
  currentUser: User;
  attendanceRecords: Attendance[];
  settings: AttendanceSettings | null;
}

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  color: 'blue' | 'emerald' | 'amber' | 'red' | 'violet' | 'slate';
}

const colorClasses = {
  blue: {
    bg: 'bg-blue-50 dark:bg-blue-950/30',
    icon: 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400',
    text: 'text-blue-600 dark:text-blue-400',
  },
  emerald: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/30',
    icon: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400',
    text: 'text-emerald-600 dark:text-emerald-400',
  },
  amber: {
    bg: 'bg-amber-50 dark:bg-amber-950/30',
    icon: 'bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400',
    text: 'text-amber-600 dark:text-amber-400',
  },
  red: {
    bg: 'bg-red-50 dark:bg-red-950/30',
    icon: 'bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400',
    text: 'text-red-600 dark:text-red-400',
  },
  violet: {
    bg: 'bg-violet-50 dark:bg-violet-950/30',
    icon: 'bg-violet-100 dark:bg-violet-900/50 text-violet-600 dark:text-violet-400',
    text: 'text-violet-600 dark:text-violet-400',
  },
  slate: {
    bg: 'bg-slate-50 dark:bg-slate-900/30',
    icon: 'bg-slate-100 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400',
    text: 'text-slate-600 dark:text-slate-400',
  },
};

function StatCard({ title, value, subtitle, icon: Icon, trend, trendValue, color }: StatCardProps) {
  const colors = colorClasses[color];
  
  return (
    <div className={cn(
      "relative overflow-hidden rounded-2xl p-4 transition-all hover:scale-[1.02]",
      colors.bg
    )}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className={cn("text-2xl font-bold", colors.text)}>{value}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
          {trend && trendValue && (
            <div className={cn(
              "flex items-center gap-1 text-xs",
              trend === 'up' ? 'text-emerald-600' : trend === 'down' ? 'text-red-600' : 'text-slate-500'
            )}>
              {trend === 'up' ? <TrendingUp className="w-3 h-3" /> : trend === 'down' ? <TrendingDown className="w-3 h-3" /> : null}
              <span>{trendValue}</span>
            </div>
          )}
        </div>
        <div className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center",
          colors.icon
        )}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export default function AttendanceStats({ currentUser, attendanceRecords, settings }: Props) {
  const stats = calculateAttendanceStats(attendanceRecords, currentUser.id);
  
  const totalLateMinutes = attendanceRecords
    .filter(r => r.user_id === currentUser.id && r.is_late)
    .reduce((sum, r) => sum + (r.late_minutes || 0), 0);

  const lateToAbsenceStats = calculateLateToAbsenceDays(totalLateMinutes);

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const missingAttendance = calculateMissingAttendanceDays(
    attendanceRecords,
    currentUser.id,
    monthStart,
    monthEnd,
    settings?.work_days || [0, 1, 2, 3, 4, 6]
  );

  const totalAbsenceData = calculateTotalAbsenceDays(
    missingAttendance.missingDaysCount,
    totalLateMinutes
  );

  const weekComparison = stats.total_hours_this_week - stats.total_hours_last_week;
  const monthComparison = stats.total_hours_this_month - stats.total_hours_last_month;

  // Calculate attendance streak
  const calculateStreak = () => {
    const sortedRecords = attendanceRecords
      .filter(r => r.user_id === currentUser.id && r.check_in)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    let streak = 0;
    const today = format(new Date(), 'yyyy-MM-dd');
    let currentDate = today;
    
    for (const record of sortedRecords) {
      if (record.date === currentDate || differenceInDays(new Date(currentDate), new Date(record.date)) === 1) {
        streak++;
        currentDate = record.date;
      } else {
        break;
      }
    }
    
    return streak;
  };

  const streak = calculateStreak();

  // Calculate punctuality rate
  const totalDays = stats.on_time_count_this_month + stats.late_count_this_month;
  const punctualityRate = totalDays > 0 
    ? Math.round((stats.on_time_count_this_month / totalDays) * 100) 
    : 100;

  return (
    <div className="space-y-6">
      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="ساعات الأسبوع"
          value={stats.total_hours_this_week.toFixed(1)}
          subtitle="ساعة"
          icon={Clock}
          trend={weekComparison >= 0 ? 'up' : 'down'}
          trendValue={`${weekComparison >= 0 ? '+' : ''}${weekComparison.toFixed(1)} عن السابق`}
          color="blue"
        />
        
        <StatCard
          title="ساعات الشهر"
          value={stats.total_hours_this_month.toFixed(1)}
          subtitle="ساعة"
          icon={Calendar}
          trend={monthComparison >= 0 ? 'up' : 'down'}
          trendValue={`${monthComparison >= 0 ? '+' : ''}${monthComparison.toFixed(1)} عن السابق`}
          color="violet"
        />
        
        <StatCard
          title="أيام الغياب"
          value={totalAbsenceData.totalAbsenceDays}
          subtitle={`${totalAbsenceData.actualAbsenceDays} فعلي + ${totalAbsenceData.lateBasedAbsenceDays} تأخير`}
          icon={AlertCircle}
          color="red"
        />
        
        <StatCard
          title="النقاط"
          value={stats.total_points}
          subtitle="نقطة تميز"
          icon={Award}
          color="amber"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl p-4 text-white text-center">
          <Flame className="w-8 h-8 mx-auto mb-2 opacity-80" />
          <p className="text-3xl font-bold">{streak}</p>
          <p className="text-xs opacity-80">أيام متتالية</p>
        </div>
        
        <div className="bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl p-4 text-white text-center">
          <Target className="w-8 h-8 mx-auto mb-2 opacity-80" />
          <p className="text-3xl font-bold">{punctualityRate}%</p>
          <p className="text-xs opacity-80">معدل الانضباط</p>
        </div>
        
        <div className="bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl p-4 text-white text-center">
          <Zap className="w-8 h-8 mx-auto mb-2 opacity-80" />
          <p className="text-3xl font-bold">{stats.overtime_hours_this_month.toFixed(1)}</p>
          <p className="text-xs opacity-80">ساعات إضافية</p>
        </div>
      </div>

      {/* Late Minutes Details */}
      {totalLateMinutes > 0 && (
        <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <Timer className="w-4 h-4" />
              تفاصيل التأخير
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-amber-600">{totalLateMinutes}</p>
                <p className="text-xs text-muted-foreground">دقائق التأخير</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-600">{Math.round(lateToAbsenceStats.remainingLateMinutes)}</p>
                <p className="text-xs text-muted-foreground">المتبقية للخصم</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-red-600">{lateToAbsenceStats.equivalentAbsenceDays}</p>
                <p className="text-xs text-muted-foreground">أيام الخصم</p>
              </div>
            </div>
            
            {/* Progress to next absence day */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>تقدم نحو يوم غياب</span>
                <span>{Math.round(lateToAbsenceStats.remainingLateMinutes)}/120 دقيقة</span>
              </div>
              <div className="h-2 bg-amber-200 dark:bg-amber-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-amber-500 rounded-full transition-all"
                  style={{ width: `${lateToAbsenceStats.progressToNextAbsenceDay}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Achievements */}
      {(stats.on_time_count_this_month >= 20 || stats.total_points >= 200 || stats.absence_days_this_month === 0) && (
        <Card className="border-yellow-200 dark:border-yellow-800 bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-950/20 dark:to-amber-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Award className="w-4 h-4 text-yellow-600" />
              إنجازاتك
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {stats.on_time_count_this_month >= 20 && (
                <Badge variant="secondary" className="bg-white/80 dark:bg-slate-800/80">
                  🏆 الالتزام المثالي
                </Badge>
              )}
              {stats.total_points >= 200 && (
                <Badge variant="secondary" className="bg-white/80 dark:bg-slate-800/80">
                  ⭐ نجم الشهر
                </Badge>
              )}
              {stats.absence_days_this_month === 0 && (
                <Badge variant="secondary" className="bg-white/80 dark:bg-slate-800/80">
                  ✅ حضور كامل
                </Badge>
              )}
              {streak >= 5 && (
                <Badge variant="secondary" className="bg-white/80 dark:bg-slate-800/80">
                  🔥 {streak} أيام متتالية
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
