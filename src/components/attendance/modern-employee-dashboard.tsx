'use client';

import { useState, useEffect, useMemo } from 'react';
import { Attendance, User, LeaveRequest, AttendanceSettings } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { format, differenceInDays, isBefore, parseISO, differenceInMinutes, isToday, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay } from 'date-fns';
import { ar } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Clock, 
  LogIn, 
  LogOut, 
  Calendar as CalendarIcon,
  Plus,
  CheckCircle2,
  XCircle,
  Timer,
  TrendingUp,
  Flame,
  Award,
  Sun,
  Moon,
  Sunrise,
  MapPin,
  Building,
  Home,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  Heart,
  AlertCircle,
  Sparkles,
  Coffee
} from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useSupabaseQuery } from '@/hooks/supabase';
import { cn } from '@/lib/utils';
import { 
  calculateAttendanceStats, 
  calculateLateToAbsenceDays,
  formatDuration 
} from '@/lib/attendance-utils';

interface Props {
  currentUser: User;
  attendanceRecords: Attendance[];
  todayAttendance: Attendance | null;
  onRefetch: () => void;
}

// Time display component
function LiveClock() {
  const [time, setTime] = useState(new Date());
  
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="text-center">
      <div className="text-6xl font-light tracking-tight tabular-nums">
        {format(time, 'HH:mm')}
      </div>
      <div className="text-xl opacity-70 mt-1">
        {format(time, 'ss')}
      </div>
    </div>
  );
}

// Get greeting based on time
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return { text: 'صباح الخير', icon: Sunrise, color: 'from-amber-400 to-orange-500' };
  if (hour < 17) return { text: 'مساء الخير', icon: Sun, color: 'from-blue-400 to-cyan-500' };
  return { text: 'مساء الخير', icon: Moon, color: 'from-indigo-500 to-purple-600' };
}

// Work location picker
function LocationPicker({ 
  value, 
  onChange 
}: { 
  value: string; 
  onChange: (v: string) => void;
}) {
  const locations = [
    { id: 'office', label: 'المكتب', icon: Building, color: 'bg-blue-500' },
    { id: 'remote', label: 'عن بُعد', icon: Home, color: 'bg-green-500' },
    { id: 'client', label: 'العميل', icon: MapPin, color: 'bg-purple-500' },
  ];

  return (
    <div className="flex gap-2 justify-center">
      {locations.map((loc) => (
        <button
          key={loc.id}
          onClick={() => onChange(loc.id)}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-full transition-all",
            value === loc.id 
              ? `${loc.color} text-white shadow-lg scale-105` 
              : "bg-white/20 hover:bg-white/30"
          )}
        >
          <loc.icon className="w-4 h-4" />
          <span className="text-sm font-medium">{loc.label}</span>
        </button>
      ))}
    </div>
  );
}

// Mini stat card
function MiniStat({ 
  icon: Icon, 
  label, 
  value, 
  color 
}: { 
  icon: any; 
  label: string; 
  value: string | number; 
  color: string;
}) {
  return (
    <div className={cn(
      "rounded-2xl p-4 text-center transition-transform hover:scale-105",
      color
    )}>
      <Icon className="w-6 h-6 mx-auto mb-2 opacity-80" />
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs opacity-80">{label}</p>
    </div>
  );
}

// Week view component
function WeekView({ attendanceRecords }: { attendanceRecords: Attendance[] }) {
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
  
  const dayNames = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

  return (
    <div className="flex justify-between gap-1">
      {days.map((day, index) => {
        const dateStr = format(day, 'yyyy-MM-dd');
        const record = attendanceRecords.find(r => r.date === dateStr);
        const isCurrentDay = isToday(day);
        
        let status = 'none';
        if (record) {
          if (record.is_late) status = 'late';
          else if (record.check_in) status = 'present';
        }

        return (
          <div 
            key={index}
            className={cn(
              "flex-1 rounded-xl p-2 text-center transition-all",
              isCurrentDay && "ring-2 ring-primary ring-offset-2",
              status === 'present' && "bg-emerald-100 dark:bg-emerald-900/30",
              status === 'late' && "bg-amber-100 dark:bg-amber-900/30",
              status === 'none' && "bg-muted/50"
            )}
          >
            <p className="text-xs text-muted-foreground">{dayNames[index]}</p>
            <p className={cn(
              "text-lg font-bold",
              isCurrentDay && "text-primary"
            )}>
              {format(day, 'd')}
            </p>
            {status === 'present' && <CheckCircle2 className="w-4 h-4 mx-auto text-emerald-500" />}
            {status === 'late' && <Timer className="w-4 h-4 mx-auto text-amber-500" />}
          </div>
        );
      })}
    </div>
  );
}

export default function ModernEmployeeDashboard({ 
  currentUser, 
  attendanceRecords, 
  todayAttendance, 
  onRefetch 
}: Props) {
  const [workLocation, setWorkLocation] = useState<string>('office');
  const [isChecking, setIsChecking] = useState(false);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<'sick' | 'vacation' | 'personal' | 'emergency'>('vacation');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveStartDate, setLeaveStartDate] = useState<Date>();
  const [leaveEndDate, setLeaveEndDate] = useState<Date>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attendanceSettings, setAttendanceSettings] = useState<AttendanceSettings | null>(null);
  
  const { toast } = useToast();
  const supabase = createBrowserClient();
  const greeting = getGreeting();
  const GrIcon = greeting.icon;

  // Load settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await supabase
          .from('attendance_settings')
          .select('*')
          .limit(1)
          .single();

        if (data) {
          setAttendanceSettings({
            ...data,
            work_days: Array.isArray(data.work_days) ? data.work_days : JSON.parse(data.work_days),
          });
        }
      } catch (error) {
        console.error('Error loading settings:', error);
      }
    };
    loadSettings();
  }, []);

  // Load leave requests
  const { data: leaveRequests } = useSupabaseQuery<LeaveRequest>({
    table: 'leave_requests',
    select: '*',
    filter: { user_id: currentUser.id },
    realtime: true,
    enabled: !!currentUser?.id,
  });

  // Calculate stats
  const stats = useMemo(() => {
    return calculateAttendanceStats(attendanceRecords, currentUser.id);
  }, [attendanceRecords, currentUser.id]);

  const lateStats = useMemo(() => {
    const userRecords = attendanceRecords.filter(r => r.user_id === currentUser.id);
    const totalLateMinutes = userRecords.reduce((sum, r) => sum + (r.late_minutes || 0), 0);
    return calculateLateToAbsenceDays(totalLateMinutes);
  }, [attendanceRecords, currentUser.id]);

  // Calculate streak
  const streak = useMemo(() => {
    const userRecords = attendanceRecords
      .filter(r => r.user_id === currentUser.id && !r.is_late)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    let count = 0;
    const today = new Date();
    let checkDate = new Date(today);
    
    for (const record of userRecords) {
      const recordDate = new Date(record.date);
      const diff = Math.floor((checkDate.getTime() - recordDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diff <= 1) {
        count++;
        checkDate = recordDate;
      } else break;
    }
    return count;
  }, [attendanceRecords, currentUser.id]);

  // Check in/out handler
  const handleAttendance = async () => {
    setIsChecking(true);
    try {
      const now = new Date();
      const timeStr = format(now, 'HH:mm:ss');
      const dateStr = format(now, 'yyyy-MM-dd');

      if (!todayAttendance?.check_in) {
        // Check in
        const shiftStart = attendanceSettings?.shift_start_time || '09:00';
        const [shiftHour, shiftMin] = shiftStart.split(':').map(Number);
        const shiftStartDate = new Date();
        shiftStartDate.setHours(shiftHour, shiftMin, 0, 0);
        
        const lateMinutes = Math.max(0, differenceInMinutes(now, shiftStartDate));
        const isLate = lateMinutes > (attendanceSettings?.late_threshold_minutes || 15);

        const { error } = await supabase
          .from('attendance')
          .insert({
            user_id: currentUser.id,
            date: dateStr,
            check_in: timeStr,
            work_location: workLocation,
            is_late: isLate,
            late_minutes: isLate ? lateMinutes : 0,
            status: 'present',
          });

        if (error) throw error;

        toast({
          title: 'تم تسجيل الحضور ✅',
          description: isLate 
            ? `تأخرت ${lateMinutes} دقيقة` 
            : 'حضور في الوقت المناسب!',
        });
      } else if (!todayAttendance.check_out) {
        // Check out
        const checkInTime = parseISO(`${dateStr}T${todayAttendance.check_in}`);
        const totalMinutes = differenceInMinutes(now, checkInTime);
        const totalHours = totalMinutes / 60;

        const { error } = await supabase
          .from('attendance')
          .update({
            check_out: timeStr,
            total_hours: totalHours,
          })
          .eq('id', todayAttendance.id);

        if (error) throw error;

        toast({
          title: 'تم تسجيل الانصراف 👋',
          description: `عملت ${formatDuration(totalMinutes)} اليوم`,
        });
      }

      onRefetch();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsChecking(false);
    }
  };

  // Leave request handler
  const handleLeaveRequest = async () => {
    if (!leaveStartDate || !leaveEndDate) {
      toast({ title: 'خطأ', description: 'اختر التواريخ', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('leave_requests')
        .insert({
          user_id: currentUser.id,
          start_date: format(leaveStartDate, 'yyyy-MM-dd'),
          end_date: format(leaveEndDate, 'yyyy-MM-dd'),
          type: leaveType,
          reason: leaveReason,
          status: 'pending',
        });

      if (error) throw error;

      toast({ title: 'تم إرسال الطلب ✅' });
      setLeaveDialogOpen(false);
      setLeaveReason('');
      setLeaveStartDate(undefined);
      setLeaveEndDate(undefined);
      onRefetch();
    } catch (error: any) {
      toast({ title: 'خطأ', description: error.message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isCheckedIn = !!todayAttendance?.check_in;
  const isCheckedOut = !!todayAttendance?.check_out;
  const pendingLeaves = leaveRequests?.filter(l => l.status === 'pending') || [];

  // Calculate work progress
  const workProgress = useMemo(() => {
    if (!todayAttendance?.check_in || todayAttendance.check_out) return 0;
    const checkIn = parseISO(`${format(new Date(), 'yyyy-MM-dd')}T${todayAttendance.check_in}`);
    const now = new Date();
    const worked = differenceInMinutes(now, checkIn);
    const target = 8 * 60; // Default 8 hours
    return Math.min(100, Math.round((worked / target) * 100));
  }, [todayAttendance, attendanceSettings]);

  return (
    <div className="min-h-screen pb-24">
      {/* Hero Section */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "relative overflow-hidden rounded-3xl p-6 text-white mb-6",
          `bg-gradient-to-br ${greeting.color}`,
          isCheckedIn && !isCheckedOut && "from-emerald-500 to-teal-600",
          isCheckedOut && "from-slate-500 to-slate-700"
        )}
      >
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full translate-y-1/2 -translate-x-1/2" />
        </div>

        <div className="relative z-10">
          {/* Greeting */}
          <div className="flex items-center gap-2 mb-4">
            <GrIcon className="w-5 h-5" />
            <span className="text-lg">{greeting.text}، {currentUser.name?.split(' ')[0]}</span>
          </div>

          {/* Clock */}
          <LiveClock />

          {/* Date */}
          <p className="text-center mt-2 opacity-80">
            {format(new Date(), 'EEEE، d MMMM yyyy', { locale: ar })}
          </p>

          {/* Status */}
          {isCheckedOut ? (
            <div className="text-center mt-6">
              <Badge className="bg-white/20 text-white text-lg px-4 py-2">
                <CheckCircle2 className="w-5 h-5 ml-2" />
                انتهى يوم العمل
              </Badge>
            </div>
          ) : isCheckedIn ? (
            <div className="mt-6 space-y-3">
              <div className="flex justify-between text-sm opacity-80">
                <span>تقدم اليوم</span>
                <span>{workProgress}%</span>
              </div>
              <Progress value={workProgress} className="h-2 bg-white/20" />
              <p className="text-center text-sm opacity-80">
                سجلت الحضور في {todayAttendance?.check_in?.slice(0, 5)}
                {todayAttendance?.is_late && (
                  <span className="text-yellow-200"> (متأخر {todayAttendance.late_minutes} دقيقة)</span>
                )}
              </p>
            </div>
          ) : (
            <div className="mt-6">
              <LocationPicker value={workLocation} onChange={setWorkLocation} />
            </div>
          )}

          {/* Action Button */}
          {!isCheckedOut && (
            <motion.div 
              className="mt-6 flex justify-center"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Button
                size="lg"
                onClick={handleAttendance}
                disabled={isChecking}
                className={cn(
                  "h-16 px-12 text-xl font-bold rounded-2xl shadow-xl",
                  !isCheckedIn 
                    ? "bg-white text-emerald-600 hover:bg-white/90" 
                    : "bg-white/20 text-white hover:bg-white/30 border border-white/30"
                )}
              >
                {isChecking ? (
                  <div className="animate-spin w-6 h-6 border-2 border-current border-t-transparent rounded-full" />
                ) : (
                  <>
                    {!isCheckedIn ? <LogIn className="w-6 h-6 ml-3" /> : <LogOut className="w-6 h-6 ml-3" />}
                    {!isCheckedIn ? 'تسجيل الحضور' : 'تسجيل الانصراف'}
                  </>
                )}
              </Button>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Quick Stats */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-4 gap-2 mb-6"
      >
        <MiniStat 
          icon={Clock} 
          label="ساعات الأسبوع" 
          value={stats.total_hours_this_week.toFixed(0)} 
          color="bg-gradient-to-br from-blue-500 to-blue-600 text-white"
        />
        <MiniStat 
          icon={Flame} 
          label="أيام متتالية" 
          value={streak} 
          color="bg-gradient-to-br from-orange-500 to-red-500 text-white"
        />
        <MiniStat 
          icon={Timer} 
          label="تأخير" 
          value={stats.late_count_this_month} 
          color="bg-gradient-to-br from-amber-500 to-amber-600 text-white"
        />
        <MiniStat 
          icon={Award} 
          label="النقاط" 
          value={stats.total_points} 
          color="bg-gradient-to-br from-violet-500 to-purple-600 text-white"
        />
      </motion.div>

      {/* Week Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card className="mb-6">
          <CardContent className="p-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">هذا الأسبوع</h3>
            <WeekView attendanceRecords={attendanceRecords.filter(r => r.user_id === currentUser.id)} />
          </CardContent>
        </Card>
      </motion.div>

      {/* Monthly Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="mb-6">
          <CardContent className="p-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-4">ملخص الشهر</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">ساعات العمل</span>
                  <span className="font-bold">{stats.total_hours_this_month.toFixed(1)}</span>
                </div>
                <Progress value={Math.min(100, (stats.total_hours_this_month / 160) * 100)} className="h-1.5" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">معدل الانضباط</span>
                  <span className="font-bold">
                    {stats.on_time_count_this_month + stats.late_count_this_month > 0
                      ? Math.round((stats.on_time_count_this_month / (stats.on_time_count_this_month + stats.late_count_this_month)) * 100)
                      : 100}%
                  </span>
                </div>
                <Progress 
                  value={stats.on_time_count_this_month + stats.late_count_this_month > 0
                    ? (stats.on_time_count_this_month / (stats.on_time_count_this_month + stats.late_count_this_month)) * 100
                    : 100} 
                  className="h-1.5" 
                />
              </div>
            </div>

            {/* Late warning */}
            {lateStats.equivalentAbsenceDays > 0 && (
              <div className="mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">
                    التأخير = {lateStats.equivalentAbsenceDays} يوم خصم
                  </span>
                </div>
                <p className="text-xs text-amber-600 dark:text-amber-500 mt-1">
                  متبقي {Math.round(lateStats.remainingLateMinutes)} دقيقة قبل خصم يوم إضافي
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Leave Balances & Request */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-muted-foreground">الإجازات</h3>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => setLeaveDialogOpen(true)}
                className="rounded-full"
              >
                <Plus className="w-4 h-4 ml-1" />
                طلب إجازة
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-center">
                <Briefcase className="w-6 h-6 mx-auto mb-1 text-blue-600" />
                <p className="text-2xl font-bold text-blue-600">{currentUser.vacation_balance ?? 21}</p>
                <p className="text-xs text-muted-foreground">إجازة سنوية</p>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-center">
                <Heart className="w-6 h-6 mx-auto mb-1 text-rose-600" />
                <p className="text-2xl font-bold text-rose-600">{currentUser.sick_leave_balance ?? 14}</p>
                <p className="text-xs text-muted-foreground">إجازة مرضية</p>
              </div>
            </div>

            {/* Pending requests */}
            {pendingLeaves.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-xs text-muted-foreground">طلبات قيد المراجعة</p>
                {pendingLeaves.map((leave) => (
                  <div 
                    key={leave.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30"
                  >
                    <span className="text-sm">
                      {leave.type === 'vacation' ? '🏖️' : leave.type === 'sick' ? '🏥' : '📅'}
                      {' '}
                      {format(new Date(leave.start_date), 'd MMM', { locale: ar })}
                      {' - '}
                      {format(new Date(leave.end_date), 'd MMM', { locale: ar })}
                    </span>
                    <Badge variant="outline" className="text-amber-600 border-amber-300">
                      قيد المراجعة
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card>
          <CardContent className="p-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">آخر الحضور</h3>
            <ScrollArea className="h-48">
              <div className="space-y-2">
                {attendanceRecords
                  .filter(r => r.user_id === currentUser.id)
                  .slice(0, 10)
                  .map((record) => (
                    <div 
                      key={record.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center",
                          record.is_late ? "bg-amber-100 text-amber-600" : "bg-emerald-100 text-emerald-600"
                        )}>
                          {record.is_late ? <Timer className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="font-medium text-sm">
                            {format(new Date(record.date), 'EEEE', { locale: ar })}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(record.date), 'd MMMM', { locale: ar })}
                          </p>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-medium">
                          {record.check_in?.slice(0, 5)} - {record.check_out?.slice(0, 5) || '--:--'}
                        </p>
                        {record.work_hours && (
                          <p className="text-xs text-muted-foreground">
                            {record.work_hours} ساعة
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </motion.div>

      {/* Leave Request Dialog */}
      <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle>طلب إجازة</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label>نوع الإجازة</Label>
              <Select value={leaveType} onValueChange={(v: any) => setLeaveType(v)}>
                <SelectTrigger className="mt-2 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vacation">🏖️ سنوية</SelectItem>
                  <SelectItem value="sick">🏥 مرضية</SelectItem>
                  <SelectItem value="personal">👤 شخصية</SelectItem>
                  <SelectItem value="emergency">🚨 طارئة</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">من</Label>
                <Calendar
                  mode="single"
                  selected={leaveStartDate}
                  onSelect={setLeaveStartDate}
                  locale={ar}
                  className="rounded-xl border mt-1 p-0"
                  disabled={(date) => isBefore(date, new Date())}
                />
              </div>
              <div>
                <Label className="text-xs">إلى</Label>
                <Calendar
                  mode="single"
                  selected={leaveEndDate}
                  onSelect={setLeaveEndDate}
                  locale={ar}
                  className="rounded-xl border mt-1 p-0"
                  disabled={(date) => leaveStartDate ? isBefore(date, leaveStartDate) : isBefore(date, new Date())}
                />
              </div>
            </div>

            <div>
              <Label>السبب (اختياري)</Label>
              <Textarea
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                className="mt-2 rounded-xl"
                rows={2}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setLeaveDialogOpen(false)} className="rounded-xl flex-1">
              إلغاء
            </Button>
            <Button onClick={handleLeaveRequest} disabled={isSubmitting} className="rounded-xl flex-1">
              {isSubmitting ? 'جاري...' : 'إرسال'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
