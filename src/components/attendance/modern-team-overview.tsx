'use client';

import { useMemo } from 'react';
import { Attendance, User, TeamAttendanceStats } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format, parseISO, startOfMonth, subDays, eachDayOfInterval } from 'date-fns';
import { ar } from 'date-fns/locale';
import { motion } from 'framer-motion';
import CountUp from 'react-countup';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { 
  Users, 
  Clock, 
  MapPin, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle2,
  Timer,
  Coffee,
  UserCheck,
  UserX,
  Building,
  Home,
  Briefcase,
  Award,
  Target,
  Zap,
  Activity
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getWorkLocationLabel } from '@/lib/attendance-utils';

interface Props {
  users: User[];
  attendanceRecords: Attendance[];
  todayRecords: Attendance[];
  teamStats: TeamAttendanceStats;
}

// Animated number component
function AnimatedNumber({ value, suffix = '', decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  return (
    <CountUp end={value} duration={2} decimals={decimals} suffix={suffix} />
  );
}

// Circular stat card
function CircularStatCard({ 
  title, 
  value, 
  maxValue = 100, 
  color, 
  icon: Icon,
  subtitle 
}: { 
  title: string; 
  value: number; 
  maxValue?: number; 
  color: string; 
  icon: any;
  subtitle?: string;
}) {
  const percentage = Math.min((value / maxValue) * 100, 100);
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -5 }}
      className="bg-card rounded-2xl p-4 border shadow-sm hover:shadow-md transition-all"
    >
      <div className="flex items-center gap-4">
        <div className="w-20 h-20">
          <CircularProgressbar
            value={percentage}
            text={`${value.toFixed(0)}%`}
            styles={buildStyles({
              textSize: '22px',
              pathColor: color,
              textColor: color,
              trailColor: '#e5e7eb',
              pathTransitionDuration: 1.5,
            })}
          />
        </div>
        <div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Icon className="w-4 h-4" />
            <span className="text-sm">{title}</span>
          </div>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// Status badge for employees
function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; color: string; icon: any }> = {
    present: { label: 'حاضر', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', icon: UserCheck },
    late: { label: 'متأخر', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', icon: Timer },
    checked_out: { label: 'انصرف', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', icon: Coffee },
    absent: { label: 'غائب', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: UserX },
  };
  
  const { label, color, icon: Icon } = config[status] || config.absent;
  
  return (
    <Badge className={cn("gap-1", color)}>
      <Icon className="w-3 h-3" />
      {label}
    </Badge>
  );
}

// Work location badge
function LocationBadge({ location }: { location?: string }) {
  if (!location) return null;
  
  const config: Record<string, { icon: any; color: string }> = {
    office: { icon: Building, color: 'text-blue-600' },
    remote: { icon: Home, color: 'text-green-600' },
    client_visit: { icon: Briefcase, color: 'text-purple-600' },
  };
  
  const { icon: Icon, color } = config[location] || { icon: MapPin, color: 'text-gray-600' };
  
  return (
    <div className={cn("flex items-center gap-1 text-xs", color)}>
      <Icon className="w-3 h-3" />
      <span>{getWorkLocationLabel(location)}</span>
    </div>
  );
}

// Activity chart (mini bar chart)
function MiniActivityChart({ data }: { data: number[] }) {
  const max = Math.max(...data, 1);
  
  return (
    <div className="flex items-end gap-1 h-12">
      {data.map((value, i) => (
        <motion.div
          key={i}
          initial={{ height: 0 }}
          animate={{ height: `${(value / max) * 100}%` }}
          transition={{ delay: i * 0.1 }}
          className="flex-1 bg-gradient-to-t from-violet-500 to-violet-400 rounded-t min-h-[2px]"
        />
      ))}
    </div>
  );
}

export default function ModernTeamOverview({ users, attendanceRecords, todayRecords, teamStats }: Props) {
  // Get user status
  const getUserStatus = (userId: string) => {
    const record = todayRecords.find(r => r.user_id === userId);
    if (!record) return 'absent';
    if (record.check_out) return 'checked_out';
    if (record.is_late) return 'late';
    if (record.check_in) return 'present';
    return 'absent';
  };

  // Calculate today stats
  const todayStats = useMemo(() => {
    const present = todayRecords.filter(r => r.check_in && !r.check_out).length;
    const checkedOut = todayRecords.filter(r => r.check_out).length;
    const late = todayRecords.filter(r => r.is_late).length;
    const absent = users.length - todayRecords.length;
    const remote = todayRecords.filter(r => r.work_location === 'remote').length;
    const office = todayRecords.filter(r => r.work_location === 'office').length;
    
    return { present, checkedOut, late, absent, remote, office, total: users.length };
  }, [todayRecords, users]);

  // Activity data for last 7 days
  const activityData = useMemo(() => {
    const days = eachDayOfInterval({
      start: subDays(new Date(), 6),
      end: new Date()
    });
    
    return days.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      return attendanceRecords.filter(r => r.date === dateStr).length;
    });
  }, [attendanceRecords]);

  // Top performers this month
  const topPerformers = useMemo(() => {
    const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd');
    const monthRecords = attendanceRecords.filter(r => r.date >= monthStart);
    
    const userStats = new Map<string, { onTime: number; total: number; points: number }>();
    
    monthRecords.forEach(r => {
      const current = userStats.get(r.user_id) || { onTime: 0, total: 0, points: 0 };
      current.total++;
      if (!r.is_late && r.check_in) current.onTime++;
      current.points += r.points || 0;
      userStats.set(r.user_id, current);
    });

    return Array.from(userStats.entries())
      .map(([userId, stats]) => {
        const user = users.find(u => u.id === userId);
        return {
          user,
          ...stats,
          rate: stats.total > 0 ? (stats.onTime / stats.total) * 100 : 0
        };
      })
      .filter(s => s.user)
      .sort((a, b) => b.rate - a.rate)
      .slice(0, 5);
  }, [attendanceRecords, users]);

  // Employees at risk
  const atRiskEmployees = teamStats.employees_at_risk || [];

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <CircularStatCard
          title="معدل الالتزام"
          value={teamStats.punctuality_rate}
          color="#10B981"
          icon={CheckCircle2}
          subtitle="حضور في الوقت"
        />
        <CircularStatCard
          title="معدل الغياب"
          value={teamStats.absence_rate}
          color="#EF4444"
          icon={AlertTriangle}
          subtitle="هذا الشهر"
        />
        <CircularStatCard
          title="العمل عن بُعد"
          value={teamStats.remote_work_rate}
          color="#8B5CF6"
          icon={Home}
          subtitle="من إجمالي الأيام"
        />
        <CircularStatCard
          title="العمل بالمكتب"
          value={teamStats.office_work_rate}
          color="#3B82F6"
          icon={Building}
          subtitle="حضور فعلي"
        />
      </div>

      {/* Live Status Grid */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Today's Numbers */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="w-4 h-4 text-violet-500" />
              إحصائيات اليوم
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-center">
                <UserCheck className="w-5 h-5 mx-auto mb-1 text-emerald-600" />
                <p className="text-2xl font-bold text-emerald-600">
                  <AnimatedNumber value={todayStats.present} />
                </p>
                <p className="text-xs text-muted-foreground">حاضر</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-center">
                <Timer className="w-5 h-5 mx-auto mb-1 text-amber-600" />
                <p className="text-2xl font-bold text-amber-600">
                  <AnimatedNumber value={todayStats.late} />
                </p>
                <p className="text-xs text-muted-foreground">متأخر</p>
              </div>
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 text-center">
                <UserX className="w-5 h-5 mx-auto mb-1 text-red-600" />
                <p className="text-2xl font-bold text-red-600">
                  <AnimatedNumber value={todayStats.absent} />
                </p>
                <p className="text-xs text-muted-foreground">غائب</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-center">
                <Coffee className="w-5 h-5 mx-auto mb-1 text-blue-600" />
                <p className="text-2xl font-bold text-blue-600">
                  <AnimatedNumber value={todayStats.checkedOut} />
                </p>
                <p className="text-xs text-muted-foreground">انصرف</p>
              </div>
            </div>

            {/* Activity Chart */}
            <div>
              <p className="text-xs text-muted-foreground mb-2">نشاط آخر 7 أيام</p>
              <MiniActivityChart data={activityData} />
            </div>
          </CardContent>
        </Card>

        {/* Team Members */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-500" />
                حالة الفريق
              </CardTitle>
              <Badge variant="outline">{users.length} موظف</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] pr-4">
              <div className="space-y-2">
                {users.map((user, index) => {
                  const status = getUserStatus(user.id);
                  const record = todayRecords.find(r => r.user_id === user.id);
                  
                  return (
                    <motion.div
                      key={user.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.03 }}
                      className="flex items-center justify-between p-3 rounded-xl border bg-card hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="w-10 h-10 border-2 border-background shadow-sm">
                          <AvatarImage src={user.photo_url || undefined} />
                          <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-sm">
                            {user.name?.charAt(0) || user.email.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{user.name || user.email}</p>
                          <p className="text-xs text-muted-foreground">{user.job_title || user.role}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {record?.check_in && (
                          <div className="text-left hidden sm:block">
                            <p className="text-xs text-muted-foreground">دخول</p>
                            <p className="text-sm font-medium">{record.check_in.slice(0, 5)}</p>
                          </div>
                        )}
                        <LocationBadge location={record?.work_location} />
                        <StatusBadge status={status} />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Section */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Top Performers */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Award className="w-4 h-4 text-yellow-500" />
              أفضل الموظفين هذا الشهر
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topPerformers.length > 0 ? (
                topPerformers.map((item, index) => (
                  <motion.div
                    key={item.user?.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center gap-3"
                  >
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold",
                      index === 0 && "bg-yellow-100 text-yellow-700",
                      index === 1 && "bg-slate-100 text-slate-700",
                      index === 2 && "bg-amber-100 text-amber-700",
                      index > 2 && "bg-muted text-muted-foreground"
                    )}>
                      {index + 1}
                    </div>
                    <Avatar className="w-8 h-8">
                      <AvatarImage src={item.user?.photo_url || undefined} />
                      <AvatarFallback className="text-xs">{item.user?.name?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.user?.name}</p>
                      <p className="text-xs text-muted-foreground">{item.total} يوم عمل</p>
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-emerald-600">{item.rate.toFixed(0)}%</p>
                      <p className="text-xs text-muted-foreground">انضباط</p>
                    </div>
                  </motion.div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-4">لا توجد بيانات كافية</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* At Risk Employees */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              موظفون يحتاجون متابعة
            </CardTitle>
          </CardHeader>
          <CardContent>
            {atRiskEmployees.length > 0 ? (
              <div className="space-y-3">
                {atRiskEmployees.map((item, index) => {
                  const riskConfig: Record<string, { label: string; color: string }> = {
                    excessive_overtime: { label: 'وقت إضافي مفرط', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
                    working_off_days: { label: 'عمل في الإجازات', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
                    frequent_absences: { label: 'غياب متكرر', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
                  };
                  
                  const risk = riskConfig[item.risk_type] || { label: item.risk_type, color: 'bg-muted' };
                  
                  return (
                    <motion.div
                      key={item.user_id}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-center justify-between p-3 rounded-xl bg-red-50/50 dark:bg-red-950/20 border border-red-200 dark:border-red-800"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                          <AlertTriangle className="w-5 h-5 text-red-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{item.user_name}</p>
                          <Badge variant="outline" className={cn("text-xs", risk.color)}>
                            {risk.label}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="text-lg font-bold text-red-600">{item.metric_value}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500 mb-2" />
                <p className="text-muted-foreground">جميع الموظفين بحالة جيدة</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
