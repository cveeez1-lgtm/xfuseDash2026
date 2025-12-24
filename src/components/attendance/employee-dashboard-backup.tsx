'use client';

import { useState, useEffect } from 'react';
import { Attendance, User, LeaveRequest, AttendanceStats } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Progress } from '@/components/ui/progress';
import { format, formatDistanceToNow, differenceInSeconds, differenceInDays, isFriday, startOfMonth, endOfMonth, isBefore, isAfter, isToday } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Clock, LogIn, LogOut, MapPin, TrendingUp, TrendingDown, Award, Calendar as CalendarIcon, FileText, Trophy, AlertTriangle, Timer, UserX } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useSupabaseQuery } from '@/hooks/supabase';
import {
  isWorkDay,
  isWithinCheckInWindow,
  isCheckOutAvailable,
  calculateAttendanceStats,
  getStatusLabel,
  getStatusColor,
  getWorkLocationLabel,
  formatDuration,
  DEFAULT_SHIFT,
  intervalToHours,
  calculateLateToAbsenceDays,
  calculateMissingAttendanceDays,
  calculateTotalAbsenceDays,
  LATE_TO_ABSENCE_CONFIG,
  isWorkDayCustom,
  isWithinCheckInWindowCustom,
  getWorkDayNames
} from '@/lib/attendance-utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AttendanceHistory from './attendance-history';

interface Props {
  currentUser: User;
  attendanceRecords: Attendance[];
  todayAttendance: Attendance | null;
  onRefetch: () => void;
}

export default function EmployeeDashboard({ currentUser, attendanceRecords, todayAttendance: initialTodayAttendance, onRefetch }: Props) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [workLocation, setWorkLocation] = useState<'office' | 'remote' | 'client_visit'>('office');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<'sick' | 'vacation' | 'personal' | 'emergency'>('vacation');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveStartDate, setLeaveStartDate] = useState<Date>();
  const [leaveEndDate, setLeaveEndDate] = useState<Date>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attendanceSettings, setAttendanceSettings] = useState<any>(null);
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(initialTodayAttendance);
  const { toast } = useToast();
  const supabase = createBrowserClient();

  // Update local todayAttendance when prop changes
  useEffect(() => {
    setTodayAttendance(initialTodayAttendance);
  }, [initialTodayAttendance]);

  // Load attendance settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('attendance_settings')
          .select('*')
          .limit(1)
          .single();

        if (error) throw error;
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

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());

      if (todayAttendance?.check_in && !todayAttendance?.check_out) {
        const checkInTime = new Date(todayAttendance.check_in);
        const seconds = differenceInSeconds(new Date(), checkInTime);
        setElapsedSeconds(seconds);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [todayAttendance]);

  const { data: leaveRequests } = useSupabaseQuery<LeaveRequest>({
    table: 'leave_requests',
    select: '*',
    filter: { user_id: currentUser.id },
    realtime: true,
    enabled: !!currentUser?.id, // Only run query when currentUser.id is loaded
  });

  const stats = calculateAttendanceStats(attendanceRecords, currentUser.id);

  // حساب إجمالي دقائق التأخير من سجلات الحضور
  const totalLateMinutes = attendanceRecords
    .filter(r => r.user_id === currentUser.id && r.is_late)
    .reduce((sum, r) => sum + (r.late_minutes || 0), 0);

  // حساب تحويل ساعات التأخير إلى أيام غياب
  const lateToAbsenceStats = calculateLateToAbsenceDays(totalLateMinutes);

  // حساب أيام الغياب الفعلية (الأيام التي لم يسجل فيها الموظف حضور)
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const missingAttendance = calculateMissingAttendanceDays(
    attendanceRecords,
    currentUser.id,
    monthStart,
    monthEnd,
    attendanceSettings?.work_days || [0, 1, 2, 3, 4, 6]
  );

  // إجمالي أيام الغياب (الفعلية + المحسوبة من التأخير)
  const totalAbsenceData = calculateTotalAbsenceDays(
    missingAttendance.missingDaysCount,
    totalLateMinutes
  );

  const handleCheckIn = async () => {
    if (!isWorkDayCustom(currentTime, attendanceSettings)) {
      toast({
        title: 'يوم عطلة',
        description: `أيام العمل هي: ${getWorkDayNames(attendanceSettings)}`,
        variant: 'destructive',
      });
      return;
    }

    if (!isWithinCheckInWindowCustom(currentTime, attendanceSettings)) {
      const startTime = attendanceSettings?.check_in_start_time || '08:00';
      const endTime = attendanceSettings?.check_in_end_time || '09:00';

      toast({
        title: 'خارج وقت التسجيل',
        description: `يمكن تسجيل الحضور فقط بين ${startTime} - ${endTime}`,
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const now = new Date().toISOString();

      const { error } = await supabase
        .from('attendance')
        .insert({
          user_id: currentUser.id,
          date: today,
          check_in: now,
          work_location: workLocation,
          status: 'present',
        });

      if (error) throw error;

      // Update local state immediately
      setTodayAttendance({
        id: '', // Will be set by refetch
        user_id: currentUser.id,
        date: today,
        check_in: now,
        work_location: workLocation,
        status: 'present',
        late_minutes: 0,
        overtime_minutes: 0,
        is_late: false,
        auto_checkout: false,
        points: 0,
        created_at: now,
        updated_at: now,
      } as Attendance);

      toast({
        title: 'تم تسجيل الحضور',
        description: `تم تسجيل حضورك بنجاح في ${format(new Date(), 'hh:mm a', { locale: ar })}`,
      });

      onRefetch();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل تسجيل الحضور',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    if (!todayAttendance) return;

    setIsSubmitting(true);
    try {
      const now = new Date().toISOString();

      const { error } = await supabase
        .from('attendance')
        .update({ check_out: now })
        .eq('id', todayAttendance.id);

      if (error) throw error;

      // Update local state immediately
      setTodayAttendance({
        ...todayAttendance,
        check_out: now,
      });

      toast({
        title: 'تم تسجيل الانصراف',
        description: `تم تسجيل انصرافك بنجاح في ${format(new Date(), 'hh:mm a', { locale: ar })}`,
      });

      onRefetch();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل تسجيل الانصراف',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // دالة التحقق من صحة طلب الإجازة
  const validateLeaveRequest = (): boolean => {
    // التحقق من وجود التواريخ
    if (!leaveStartDate || !leaveEndDate) {
      toast({
        title: 'خطأ',
        description: 'يرجى اختيار تاريخ البداية والنهاية',
        variant: 'destructive',
      });
      return false;
    }

    // التحقق من أن تاريخ البداية ليس في الماضي
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (isBefore(leaveStartDate, today)) {
      toast({
        title: 'خطأ',
        description: 'لا يمكن طلب إجازة بتاريخ سابق',
        variant: 'destructive',
      });
      return false;
    }

    // التحقق من أن تاريخ النهاية بعد أو يساوي تاريخ البداية
    if (isBefore(leaveEndDate, leaveStartDate)) {
      toast({
        title: 'خطأ',
        description: 'تاريخ النهاية يجب أن يكون بعد أو يساوي تاريخ البداية',
        variant: 'destructive',
      });
      return false;
    }

    // حساب عدد أيام الإجازة المطلوبة
    const requestedDays = differenceInDays(leaveEndDate, leaveStartDate) + 1;

    // التحقق من الرصيد المتاح حسب نوع الإجازة
    if (leaveType === 'vacation') {
      const availableBalance = currentUser.vacation_balance || 21;
      if (requestedDays > availableBalance) {
        toast({
          title: 'رصيد غير كافي',
          description: `رصيدك المتاح من الإجازات السنوية ${availableBalance} يوم فقط، وأنت تطلب ${requestedDays} يوم`,
          variant: 'destructive',
        });
        return false;
      }
    } else if (leaveType === 'sick') {
      const availableBalance = currentUser.sick_leave_balance || 14;
      if (requestedDays > availableBalance) {
        toast({
          title: 'رصيد غير كافي',
          description: `رصيدك المتاح من الإجازات المرضية ${availableBalance} يوم فقط، وأنت تطلب ${requestedDays} يوم`,
          variant: 'destructive',
        });
        return false;
      }
    }

    // التحقق من عدم وجود طلب معلق لنفس الفترة
    const pendingRequests = leaveRequests?.filter(r => r.status === 'pending') || [];
    const hasOverlap = pendingRequests.some(r => {
      const existingStart = new Date(r.start_date);
      const existingEnd = new Date(r.end_date);
      return (
        (leaveStartDate >= existingStart && leaveStartDate <= existingEnd) ||
        (leaveEndDate >= existingStart && leaveEndDate <= existingEnd) ||
        (leaveStartDate <= existingStart && leaveEndDate >= existingEnd)
      );
    });

    if (hasOverlap) {
      toast({
        title: 'تعارض في التواريخ',
        description: 'لديك طلب إجازة معلق يتعارض مع هذه الفترة',
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  const handleLeaveRequest = async () => {
    // التحقق من صحة الطلب أولاً
    if (!validateLeaveRequest()) {
      return;
    }

    setIsSubmitting(true);
    try {
      // نتأكد من وجود التواريخ (تم التحقق منها في validateLeaveRequest)
      if (!leaveStartDate || !leaveEndDate) return;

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

      toast({
        title: 'تم إرسال الطلب',
        description: 'تم إرسال طلب الإجازة بنجاح',
      });

      setLeaveDialogOpen(false);
      setLeaveReason('');
      setLeaveStartDate(undefined);
      setLeaveEndDate(undefined);
      onRefetch();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل إرسال طلب الإجازة',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const canCheckIn = !todayAttendance || !todayAttendance.check_in;
  const canCheckOut = todayAttendance && todayAttendance.check_in && !todayAttendance.check_out;

  const formatElapsedTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const weekComparison = stats.total_hours_this_week - stats.total_hours_last_week;
  const monthComparison = stats.total_hours_this_month - stats.total_hours_last_month;

  return (
    <Tabs defaultValue="dashboard" className="space-y-6">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="dashboard">
          <Clock className="h-4 w-4 ml-2" />
          لوحة التحكم
        </TabsTrigger>
        <TabsTrigger value="history">
          <CalendarIcon className="h-4 w-4 ml-2" />
          سجل الحضور
        </TabsTrigger>
        <TabsTrigger value="leaves">
          <FileText className="h-4 w-4 ml-2" />
          الإجازات
        </TabsTrigger>
      </TabsList>

      <TabsContent value="dashboard" className="space-y-6">
      {/* Live Status Card */}
      <Card className="border-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl">الحالة الحالية</CardTitle>
              <CardDescription>{format(currentTime, 'EEEE، dd MMMM yyyy', { locale: ar })}</CardDescription>
            </div>
            <Clock className="h-8 w-8 text-primary animate-pulse" />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Time */}
          <div className="text-center">
            <p className="text-5xl font-bold">{format(currentTime, 'hh:mm:ss a', { locale: ar })}</p>
          </div>

          {/* Status Display */}
          {todayAttendance ? (
            <div className="space-y-4">
              {/* Check-In Status */}
              {todayAttendance.check_in && (
                <div className="flex items-center justify-between rounded-lg border p-4 bg-green-50">
                  <div className="flex items-center gap-3">
                    <LogIn className="h-6 w-6 text-green-600" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">وقت الحضور</p>
                      <p className="text-2xl font-bold">
                        {format(new Date(todayAttendance.check_in), 'hh:mm a', { locale: ar })}
                      </p>
                      {todayAttendance.is_late && (
                        <p className="text-sm text-orange-600">
                          متأخر {formatDuration(todayAttendance.late_minutes)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="default" className="mb-2">تم التسجيل</Badge>
                    {todayAttendance.work_location && (
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="h-4 w-4" />
                        <span>{getWorkLocationLabel(todayAttendance.work_location)}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Live Timer */}
              {canCheckOut && (
                <div className="rounded-lg border-2 border-primary p-6 text-center bg-blue-50">
                  <p className="text-sm font-medium text-muted-foreground mb-2">ساعات العمل اليوم</p>
                  <p className="text-4xl font-bold text-primary">{formatElapsedTime(elapsedSeconds)}</p>
                  <div className="mt-2 text-sm text-muted-foreground">
                    <Clock className="inline h-4 w-4 mr-1" />
                    يعمل منذ {formatDistanceToNow(new Date(todayAttendance.check_in!), { locale: ar, addSuffix: true })}
                  </div>
                </div>
              )}

              {/* Check-Out Status */}
              {todayAttendance.check_out && (
                <div className="flex items-center justify-between rounded-lg border p-4 bg-red-50">
                  <div className="flex items-center gap-3">
                    <LogOut className="h-6 w-6 text-red-600" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">وقت الانصراف</p>
                      <p className="text-2xl font-bold">
                        {format(new Date(todayAttendance.check_out), 'hh:mm a', { locale: ar })}
                      </p>
                      {todayAttendance.auto_checkout && (
                        <p className="text-sm text-orange-600">تسجيل تلقائي</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="secondary">تم التسجيل</Badge>
                    {todayAttendance.overtime_minutes > 0 && (
                      <p className="text-sm text-blue-600 mt-2">
                        وقت إضافي: {formatDuration(todayAttendance.overtime_minutes)}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              {!todayAttendance.check_out && (
                <Button
                  onClick={handleCheckOut}
                  disabled={!canCheckOut || isSubmitting}
                  className="w-full"
                  size="lg"
                  variant="destructive"
                >
                  <LogOut className="ml-2 h-5 w-5" />
                  {isSubmitting ? 'جاري التسجيل...' : 'تسجيل الانصراف'}
                </Button>
              )}

              {todayAttendance.check_out && (
                <div className="rounded-lg border-2 border-green-600 p-4 text-center bg-green-50">
                  <p className="font-medium text-green-700">تم إكمال يوم العمل!</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    إجمالي ساعات العمل: {intervalToHours(todayAttendance.work_hours).toFixed(2)} ساعة
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg border border-dashed p-8 text-center">
                <Clock className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">لم يتم تسجيل الحضور</h3>
                <p className="text-sm text-muted-foreground mb-2">
                  سجل حضورك الآن لبدء يوم العمل
                </p>
                {attendanceSettings && (
                  <p className="text-xs text-muted-foreground mb-4">
                    وقت الحضور: {attendanceSettings.check_in_start_time} - {attendanceSettings.check_in_end_time}
                  </p>
                )}
                
                {/* Work Location Selector */}
                <div className="max-w-xs mx-auto mb-4">
                  <Label htmlFor="work-location" className="text-right block mb-2">اختر موقع العمل</Label>
                  <Select value={workLocation} onValueChange={(value: any) => setWorkLocation(value)}>
                    <SelectTrigger id="work-location">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="office">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          <span>المكتب</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="remote">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          <span>عن بُعد</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="client_visit">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          <span>زيارة عميل</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                onClick={handleCheckIn}
                disabled={!canCheckIn || !isWorkDayCustom(currentTime) || isSubmitting}
                className="w-full"
                size="lg"
              >
                <LogIn className="ml-2 h-5 w-5" />
                {isSubmitting ? 'جاري التسجيل...' : 'تسجيل الحضور'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Analytics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ساعات هذا الأسبوع</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_hours_this_week.toFixed(1)} ساعة</div>
            <div className="flex items-center text-xs text-muted-foreground mt-1">
              {weekComparison >= 0 ? (
                <>
                  <TrendingUp className="h-3 w-3 text-green-600 ml-1" />
                  <span className="text-green-600">+{weekComparison.toFixed(1)} عن الأسبوع الماضي</span>
                </>
              ) : (
                <>
                  <TrendingDown className="h-3 w-3 text-red-600 ml-1" />
                  <span className="text-red-600">{weekComparison.toFixed(1)} عن الأسبوع الماضي</span>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ساعات هذا الشهر</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_hours_this_month.toFixed(1)} ساعة</div>
            <div className="flex items-center text-xs text-muted-foreground mt-1">
              {monthComparison >= 0 ? (
                <>
                  <TrendingUp className="h-3 w-3 text-green-600 ml-1" />
                  <span className="text-green-600">+{monthComparison.toFixed(1)} عن الشهر الماضي</span>
                </>
              ) : (
                <>
                  <TrendingDown className="h-3 w-3 text-red-600 ml-1" />
                  <span className="text-red-600">{monthComparison.toFixed(1)} عن الشهر الماضي</span>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">أيام الغياب</CardTitle>
            <UserX className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{totalAbsenceData.totalAbsenceDays}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {totalAbsenceData.actualAbsenceDays} فعلي + {totalAbsenceData.lateBasedAbsenceDays} من التأخير
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">النقاط</CardTitle>
            <Award className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.total_points}</div>
            <p className="text-xs text-muted-foreground mt-1">نقاط التميز</p>
          </CardContent>
        </Card>
      </div>

      {/* Late Hours to Absence Days Card */}
      <Card className="border-orange-200 bg-gradient-to-r from-orange-50 to-red-50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-orange-600" />
            <div>
              <CardTitle>تحويل ساعات التأخير إلى أيام غياب</CardTitle>
              <CardDescription>كل {LATE_TO_ABSENCE_CONFIG.LATE_HOURS_FOR_CONVERSION} ساعات تأخير = {LATE_TO_ABSENCE_CONFIG.ABSENCE_DAYS_EQUIVALENT} أيام غياب</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {/* إجمالي ساعات التأخير */}
            <div className="rounded-lg border bg-white p-4 text-center">
              <Timer className="h-6 w-6 text-orange-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-orange-600">
                {lateToAbsenceStats.totalLateHours.toFixed(1)}
              </p>
              <p className="text-sm text-muted-foreground">ساعات التأخير</p>
            </div>

            {/* أيام الغياب المحسوبة */}
            <div className="rounded-lg border bg-white p-4 text-center">
              <UserX className="h-6 w-6 text-red-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-red-600">
                {lateToAbsenceStats.equivalentAbsenceDays}
              </p>
              <p className="text-sm text-muted-foreground">أيام غياب محسوبة</p>
            </div>

            {/* المتبقي للوصول ليوم غياب جديد */}
            <div className="rounded-lg border bg-white p-4 text-center">
              <Clock className="h-6 w-6 text-blue-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-blue-600">
                {(LATE_TO_ABSENCE_CONFIG.HOURS_PER_ABSENCE_DAY - lateToAbsenceStats.remainingLateHours).toFixed(1)}
              </p>
              <p className="text-sm text-muted-foreground">ساعات متبقية ليوم غياب</p>
            </div>
          </div>

          {/* شريط التقدم للوصول ليوم غياب جديد */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">التقدم نحو يوم غياب جديد</span>
              <span className="text-sm text-muted-foreground">
                {lateToAbsenceStats.remainingLateHours.toFixed(1)} / {LATE_TO_ABSENCE_CONFIG.HOURS_PER_ABSENCE_DAY} ساعة
              </span>
            </div>
            <Progress
              value={lateToAbsenceStats.progressToNextAbsenceDay}
              className="h-3"
            />
          </div>

          {/* تفاصيل إضافية */}
          <div className="rounded-lg border bg-white p-4">
            <h4 className="font-medium mb-3">ملخص الغياب الشهري</h4>
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">أيام الغياب الفعلية:</span>
                <span className="font-medium text-red-600">{totalAbsenceData.actualAbsenceDays} يوم</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">أيام غياب من التأخير:</span>
                <span className="font-medium text-orange-600">{totalAbsenceData.lateBasedAbsenceDays} يوم</span>
              </div>
              <div className="flex justify-between border-t pt-2 mt-2">
                <span className="font-medium">إجمالي أيام الغياب:</span>
                <span className="font-bold text-red-600">{totalAbsenceData.totalAbsenceDays} يوم</span>
              </div>
            </div>
          </div>

          {/* تحذير إذا كان التأخير كبير */}
          {lateToAbsenceStats.equivalentAbsenceDays >= 2 && (
            <div className="rounded-lg border border-red-300 bg-red-50 p-4">
              <div className="flex items-center gap-2 text-red-700">
                <AlertTriangle className="h-5 w-5" />
                <p className="font-medium">تنبيه: ساعات التأخير المتراكمة أدت إلى احتساب {lateToAbsenceStats.equivalentAbsenceDays} أيام غياب!</p>
              </div>
              <p className="text-sm text-red-600 mt-1">
                يرجى الالتزام بمواعيد الحضور لتجنب المزيد من أيام الغياب المحسوبة.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Attendance Performance */}
      <Card>
        <CardHeader>
          <CardTitle>الأداء الشهري</CardTitle>
          <CardDescription>تقييم الحضور والالتزام</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">الحضور في الوقت المحدد</span>
              <span className="text-sm text-muted-foreground">
                {stats.on_time_count_this_month} / {stats.on_time_count_this_month + stats.late_count_this_month}
              </span>
            </div>
            <Progress
              value={(stats.on_time_count_this_month / (stats.on_time_count_this_month + stats.late_count_this_month || 1)) * 100}
              className="h-2"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">الوقت الإضافي</span>
              <span className="text-sm text-muted-foreground">
                {stats.overtime_hours_this_month.toFixed(1)} ساعة
              </span>
            </div>
            <Progress
              value={Math.min((stats.overtime_hours_this_month / 20) * 100, 100)}
              className="h-2"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">أيام الحضور هذا الشهر</span>
              <span className="text-sm text-muted-foreground">
                {missingAttendance.attendedDaysCount} / {missingAttendance.totalWorkDays}
              </span>
            </div>
            <Progress
              value={(missingAttendance.attendedDaysCount / (missingAttendance.totalWorkDays || 1)) * 100}
              className="h-2"
            />
          </div>
        </CardContent>
      </Card>
      </TabsContent>

      {/* History Tab */}
      <TabsContent value="history">
        <AttendanceHistory currentUser={currentUser} attendanceRecords={attendanceRecords} />
      </TabsContent>

      {/* Leaves Tab */}
      <TabsContent value="leaves" className="space-y-6">
      {/* Leave Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>إدارة الإجازات</CardTitle>
              <CardDescription>طلب إجازة أو عرض الطلبات السابقة</CardDescription>
            </div>
            <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <FileText className="ml-2 h-4 w-4" />
                  طلب إجازة
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>طلب إجازة جديد</DialogTitle>
                  <DialogDescription>
                    املأ البيانات التالية لطلب إجازة
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="leave-type">نوع الإجازة</Label>
                    <Select value={leaveType} onValueChange={(value: any) => setLeaveType(value)}>
                      <SelectTrigger id="leave-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="vacation">إجازة سنوية</SelectItem>
                        <SelectItem value="sick">إجازة مرضية</SelectItem>
                        <SelectItem value="personal">إجازة شخصية</SelectItem>
                        <SelectItem value="emergency">إجازة طارئة</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label>تاريخ البداية</Label>
                      <Calendar
                        mode="single"
                        selected={leaveStartDate}
                        onSelect={setLeaveStartDate}
                        locale={ar}
                        className="rounded-md border mt-2"
                      />
                    </div>
                    <div>
                      <Label>تاريخ النهاية</Label>
                      <Calendar
                        mode="single"
                        selected={leaveEndDate}
                        onSelect={setLeaveEndDate}
                        locale={ar}
                        className="rounded-md border mt-2"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="leave-reason">السبب (اختياري)</Label>
                    <Textarea
                      id="leave-reason"
                      value={leaveReason}
                      onChange={(e) => setLeaveReason(e.target.value)}
                      placeholder="اكتب سبب الإجازة..."
                      rows={3}
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setLeaveDialogOpen(false)} disabled={isSubmitting}>
                      إلغاء
                    </Button>
                    <Button onClick={handleLeaveRequest} disabled={isSubmitting}>
                      {isSubmitting ? 'جاري الإرسال...' : 'إرسال الطلب'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {leaveRequests && leaveRequests.length > 0 ? (
            <div className="space-y-2">
              {leaveRequests.map((request) => (
                <div key={request.id} className="flex items-center justify-between rounded-lg border p-4">
                  <div>
                    <p className="font-medium">{request.type === 'vacation' ? 'إجازة سنوية' : request.type === 'sick' ? 'إجازة مرضية' : request.type === 'personal' ? 'إجازة شخصية' : 'إجازة طارئة'}</p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(request.start_date), 'dd MMM', { locale: ar })} - {format(new Date(request.end_date), 'dd MMM yyyy', { locale: ar })}
                      {request.days_count && ` (${request.days_count} أيام)`}
                    </p>
                  </div>
                  <Badge
                    variant={
                      request.status === 'approved' ? 'default' :
                      request.status === 'rejected' ? 'destructive' : 'secondary'
                    }
                  >
                    {request.status === 'approved' ? 'موافق' : request.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              لا توجد طلبات إجازة
            </div>
          )}

          <div className="mt-4 pt-4 border-t">
            <div className="flex items-center justify-between text-sm">
              <span>رصيد الإجازات السنوية:</span>
              <span className="font-medium">{currentUser.vacation_balance || 21} يوم</span>
            </div>
            <div className="flex items-center justify-between text-sm mt-2">
              <span>رصيد الإجازات المرضية:</span>
              <span className="font-medium">{currentUser.sick_leave_balance || 14} يوم</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Gamification Achievement */}
      {stats.total_points > 0 && (
        <Card className="border-yellow-200 bg-gradient-to-r from-yellow-50 to-orange-50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Trophy className="h-8 w-8 text-yellow-600" />
              <div>
                <CardTitle>إنجازاتك</CardTitle>
                <CardDescription>استمر في التميز!</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 md:grid-cols-3">
              {stats.on_time_count_this_month >= 20 && (
                <div className="rounded-lg border bg-white p-3 text-center">
                  <Award className="h-6 w-6 text-yellow-600 mx-auto mb-1" />
                  <p className="text-sm font-medium">الالتزام المثالي</p>
                  <p className="text-xs text-muted-foreground">20+ يوم في الوقت</p>
                </div>
              )}
              {stats.total_points >= 200 && (
                <div className="rounded-lg border bg-white p-3 text-center">
                  <Award className="h-6 w-6 text-yellow-600 mx-auto mb-1" />
                  <p className="text-sm font-medium">نجم الشهر</p>
                  <p className="text-xs text-muted-foreground">200+ نقطة</p>
                </div>
              )}
              {stats.absence_days_this_month === 0 && (
                <div className="rounded-lg border bg-white p-3 text-center">
                  <Award className="h-6 w-6 text-yellow-600 mx-auto mb-1" />
                  <p className="text-sm font-medium">حضور كامل</p>
                  <p className="text-xs text-muted-foreground">بدون غياب</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
      </TabsContent>
    </Tabs>
  );
}
