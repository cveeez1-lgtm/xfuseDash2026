'use client';

import { useState, useMemo } from 'react';
import { Attendance, User, Holiday } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon,
  CheckCircle,
  XCircle,
  Clock,
  MapPin,
  Gift,
  Coffee
} from 'lucide-react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameMonth, 
  isToday,
  addMonths,
  subMonths,
  getDay,
  isSameDay,
  parseISO,
  isWeekend
} from 'date-fns';
import { ar } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface Props {
  attendanceRecords: Attendance[];
  users?: User[];
  holidays?: Holiday[];
  selectedUserId?: string;
  onUserChange?: (userId: string) => void;
  workDays?: number[];
}

type DayStatus = 'present' | 'late' | 'absent' | 'leave' | 'holiday' | 'weekend' | 'remote' | 'future';

const statusConfig: Record<DayStatus, { color: string; bgColor: string; icon: any; label: string }> = {
  present: { color: 'text-green-600', bgColor: 'bg-green-100 dark:bg-green-900/30', icon: CheckCircle, label: 'حاضر' },
  late: { color: 'text-orange-600', bgColor: 'bg-orange-100 dark:bg-orange-900/30', icon: Clock, label: 'متأخر' },
  absent: { color: 'text-red-600', bgColor: 'bg-red-100 dark:bg-red-900/30', icon: XCircle, label: 'غائب' },
  leave: { color: 'text-purple-600', bgColor: 'bg-purple-100 dark:bg-purple-900/30', icon: Coffee, label: 'إجازة' },
  holiday: { color: 'text-indigo-600', bgColor: 'bg-indigo-100 dark:bg-indigo-900/30', icon: Gift, label: 'عطلة' },
  weekend: { color: 'text-gray-400', bgColor: 'bg-gray-50 dark:bg-gray-900/30', icon: CalendarIcon, label: 'عطلة أسبوعية' },
  remote: { color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-900/30', icon: MapPin, label: 'عن بُعد' },
  future: { color: 'text-gray-300', bgColor: 'bg-transparent', icon: CalendarIcon, label: 'قادم' },
};

const WEEKDAYS = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

export default function AttendanceCalendar({ 
  attendanceRecords, 
  users = [], 
  holidays = [],
  selectedUserId,
  onUserChange,
  workDays = [0, 1, 2, 3, 4] // الأحد - الخميس
}: Props) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // حساب أيام البداية الفارغة (للمحاذاة)
  const startDayOfWeek = getDay(monthStart);

  // الحصول على حالة اليوم
  const getDayStatus = (date: Date): { status: DayStatus; record?: Attendance } => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const today = new Date();
    
    // مستقبل
    if (date > today) return { status: 'future' };

    // عطلة رسمية
    const holiday = holidays.find(h => {
      const holidayDate = new Date(h.date);
      if (h.end_date) {
        const endDate = new Date(h.end_date);
        return date >= holidayDate && date <= endDate;
      }
      return isSameDay(date, holidayDate);
    });
    if (holiday) return { status: 'holiday' };

    // عطلة أسبوعية
    const dayOfWeek = getDay(date);
    if (!workDays.includes(dayOfWeek)) return { status: 'weekend' };

    // سجل الحضور
    const record = attendanceRecords.find(r => 
      r.date === dateStr && 
      (!selectedUserId || r.user_id === selectedUserId)
    );

    if (!record) return { status: 'absent' };

    if (record.status === 'leave') return { status: 'leave', record };
    if (record.work_location === 'remote') return { status: 'remote', record };
    if (record.is_late) return { status: 'late', record };
    return { status: 'present', record };
  };

  // إحصائيات الشهر
  const monthStats = useMemo(() => {
    const stats = {
      present: 0,
      late: 0,
      absent: 0,
      leave: 0,
      remote: 0,
      workDays: 0,
    };

    daysInMonth.forEach(day => {
      if (day > new Date()) return;
      
      const dayOfWeek = getDay(day);
      if (!workDays.includes(dayOfWeek)) return;

      const holiday = holidays.find(h => isSameDay(day, new Date(h.date)));
      if (holiday) return;

      stats.workDays++;
      const { status } = getDayStatus(day);

      if (status === 'present') stats.present++;
      else if (status === 'late') stats.late++;
      else if (status === 'absent') stats.absent++;
      else if (status === 'leave') stats.leave++;
      else if (status === 'remote') stats.remote++;
    });

    return stats;
  }, [daysInMonth, attendanceRecords, holidays, workDays, selectedUserId]);

  const attendanceRate = monthStats.workDays > 0 
    ? ((monthStats.present + monthStats.late + monthStats.remote) / monthStats.workDays * 100).toFixed(1)
    : '0';

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              تقويم الحضور
            </CardTitle>
            <CardDescription>عرض شهري لسجل الحضور والغياب</CardDescription>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* اختيار الموظف */}
            {users.length > 0 && onUserChange && (
              <Select value={selectedUserId || 'all'} onValueChange={onUserChange}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="اختر موظف" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الموظفين</SelectItem>
                  {users.map(user => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* التنقل بين الأشهر */}
            <div className="flex items-center gap-1 border rounded-lg">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8"
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <span className="px-3 font-medium text-sm min-w-[120px] text-center">
                {format(currentMonth, 'MMMM yyyy', { locale: ar })}
              </span>
              <Button 
                variant="ghost" 
                size="icon"
                className="h-8 w-8"
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* ملخص الشهر */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          <div className="text-center p-2 rounded-lg bg-green-50 dark:bg-green-900/20">
            <p className="text-lg font-bold text-green-600">{monthStats.present}</p>
            <p className="text-xs text-muted-foreground">حاضر</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-orange-50 dark:bg-orange-900/20">
            <p className="text-lg font-bold text-orange-600">{monthStats.late}</p>
            <p className="text-xs text-muted-foreground">متأخر</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-red-50 dark:bg-red-900/20">
            <p className="text-lg font-bold text-red-600">{monthStats.absent}</p>
            <p className="text-xs text-muted-foreground">غائب</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-purple-50 dark:bg-purple-900/20">
            <p className="text-lg font-bold text-purple-600">{monthStats.leave}</p>
            <p className="text-xs text-muted-foreground">إجازة</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20">
            <p className="text-lg font-bold text-blue-600">{monthStats.remote}</p>
            <p className="text-xs text-muted-foreground">عن بُعد</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-primary/10">
            <p className="text-lg font-bold text-primary">{attendanceRate}%</p>
            <p className="text-xs text-muted-foreground">نسبة الحضور</p>
          </div>
        </div>

        {/* التقويم */}
        <div className="border rounded-lg overflow-hidden">
          {/* رأس الأيام */}
          <div className="grid grid-cols-7 bg-muted/50">
            {WEEKDAYS.map((day, i) => (
              <div 
                key={day} 
                className={cn(
                  "py-2 text-center text-xs font-medium",
                  !workDays.includes(i) && "text-muted-foreground"
                )}
              >
                {day}
              </div>
            ))}
          </div>

          {/* أيام الشهر */}
          <div className="grid grid-cols-7">
            {/* خلايا فارغة للمحاذاة */}
            {Array.from({ length: startDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square border-t border-r" />
            ))}

            {/* أيام الشهر */}
            {daysInMonth.map((day) => {
              const { status, record } = getDayStatus(day);
              const config = statusConfig[status];
              const StatusIcon = config.icon;
              const isCurrentDay = isToday(day);

              return (
                <Popover key={day.toISOString()}>
                  <PopoverTrigger asChild>
                    <button
                      className={cn(
                        "aspect-square border-t border-r p-1 transition-all hover:bg-accent relative",
                        config.bgColor,
                        isCurrentDay && "ring-2 ring-primary ring-inset",
                        status === 'future' && "cursor-default"
                      )}
                      disabled={status === 'future'}
                    >
                      <div className="flex flex-col items-center justify-center h-full">
                        <span className={cn(
                          "text-xs sm:text-sm font-medium",
                          config.color,
                          isCurrentDay && "text-primary font-bold"
                        )}>
                          {format(day, 'd')}
                        </span>
                        {status !== 'future' && status !== 'weekend' && (
                          <StatusIcon className={cn("h-3 w-3 sm:h-4 sm:w-4 mt-0.5", config.color)} />
                        )}
                      </div>
                    </button>
                  </PopoverTrigger>
                  {status !== 'future' && (
                    <PopoverContent className="w-64 p-3" align="center">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <StatusIcon className={cn("h-5 w-5", config.color)} />
                          <div>
                            <p className="font-medium">{format(day, 'EEEE، dd MMMM', { locale: ar })}</p>
                            <Badge variant="outline" className={config.color}>{config.label}</Badge>
                          </div>
                        </div>

                        {record && (
                          <div className="pt-2 border-t space-y-1 text-sm">
                            {record.check_in && (
                              <p>
                                <span className="text-muted-foreground">الحضور:</span>{' '}
                                <span className="font-medium">
                                  {format(parseISO(record.check_in), 'hh:mm a', { locale: ar })}
                                </span>
                              </p>
                            )}
                            {record.check_out && (
                              <p>
                                <span className="text-muted-foreground">الانصراف:</span>{' '}
                                <span className="font-medium">
                                  {format(parseISO(record.check_out), 'hh:mm a', { locale: ar })}
                                </span>
                              </p>
                            )}
                            {record.work_hours && (
                              <p>
                                <span className="text-muted-foreground">ساعات العمل:</span>{' '}
                                <span className="font-medium">{record.work_hours}</span>
                              </p>
                            )}
                            {record.late_minutes > 0 && (
                              <p className="text-orange-600">
                                تأخير: {record.late_minutes} دقيقة
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </PopoverContent>
                  )}
                </Popover>
              );
            })}
          </div>
        </div>

        {/* مفتاح الألوان */}
        <div className="flex flex-wrap gap-3 justify-center text-xs">
          {Object.entries(statusConfig)
            .filter(([key]) => key !== 'future')
            .map(([key, value]) => (
              <div key={key} className="flex items-center gap-1">
                <div className={cn("w-3 h-3 rounded", value.bgColor, "border")} />
                <span className="text-muted-foreground">{value.label}</span>
              </div>
            ))}
        </div>
      </CardContent>
    </Card>
  );
}
