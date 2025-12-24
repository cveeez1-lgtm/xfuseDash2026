'use client';

import { useState, useEffect } from 'react';
import { User, Attendance, AttendanceSettings } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Bell, 
  BellOff, 
  AlertTriangle, 
  AlertCircle, 
  Info,
  X,
  Clock,
  UserX,
  LogOut,
  Trash2,
  CheckCircle,
  Settings
} from 'lucide-react';
import { formatDistanceToNow, format, differenceInMinutes, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { createBrowserClient } from '@/lib/supabase/client';
import { useSupabaseQuery } from '@/hooks/supabase';

interface AttendanceAlert {
  id: string;
  type: 'late_arrival' | 'missed_checkout' | 'absent' | 'early_checkout' | 'approaching_checkout' | 'team_late' | 'team_absent';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  timestamp: Date;
  userId?: string;
  userName?: string;
  dismissed: boolean;
}

interface Props {
  currentUser: User;
}

const alertIcons = {
  late_arrival: Clock,
  missed_checkout: LogOut,
  absent: UserX,
  early_checkout: LogOut,
  approaching_checkout: Clock,
  team_late: AlertTriangle,
  team_absent: UserX,
};

const severityConfig = {
  critical: {
    icon: AlertCircle,
    color: 'text-red-600',
    bgColor: 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800',
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800',
  },
  info: {
    icon: Info,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800',
  },
};

export default function AttendanceNotificationBell({ currentUser }: Props) {
  const [alerts, setAlerts] = useState<AttendanceAlert[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const supabase = createBrowserClient();

  // جلب إعدادات الحضور
  const { data: settingsData } = useSupabaseQuery<AttendanceSettings>({
    table: 'attendance_settings',
    select: '*',
    limit: 1,
  });
  const settings = settingsData?.[0];

  // جلب سجلات اليوم
  const today = format(new Date(), 'yyyy-MM-dd');
  const { data: todayRecords } = useSupabaseQuery<Attendance>({
    table: 'attendance',
    select: '*, user:users(*)',
    filter: { date: today },
    realtime: true,
  });

  // جلب المستخدمين للمدير
  const { data: users } = useSupabaseQuery<User>({
    table: 'users',
    select: '*',
    filter: { active: true },
  });

  // توليد التنبيهات
  useEffect(() => {
    if (!settings) return;

    const generateAlerts = () => {
      const newAlerts: AttendanceAlert[] = [];
      const now = new Date();
      const isManager = currentUser.role === 'admin' || currentUser.role === 'moderator' || currentUser.role === 'team_leader';

      // تنبيه للموظف - لم يسجل حضور
      const myRecord = todayRecords?.find(r => r.user_id === currentUser.id);
      if (!myRecord) {
        const checkInEnd = settings.check_in_end_time || '10:00';
        const [endHour, endMinute] = checkInEnd.split(':').map(Number);
        const checkInEndTime = new Date();
        checkInEndTime.setHours(endHour, endMinute, 0, 0);

        if (now > checkInEndTime) {
          newAlerts.push({
            id: `absent-${currentUser.id}-${today}`,
            type: 'absent',
            title: 'لم تسجل حضورك',
            message: 'يرجى تسجيل الحضور أو التواصل مع المدير',
            severity: 'critical',
            timestamp: now,
            userId: currentUser.id,
            dismissed: false,
          });
        }
      }

      // تنبيه اقتراب موعد الانصراف
      if (myRecord && !myRecord.check_out) {
        const checkOutTime = settings.shift_end_time || '17:00';
        const [hour, minute] = checkOutTime.split(':').map(Number);
        const expectedCheckout = new Date();
        expectedCheckout.setHours(hour, minute, 0, 0);

        const minutesUntilCheckout = differenceInMinutes(expectedCheckout, now);
        if (minutesUntilCheckout > 0 && minutesUntilCheckout <= 15) {
          newAlerts.push({
            id: `checkout-reminder-${today}`,
            type: 'approaching_checkout',
            title: 'اقتراب موعد الانصراف',
            message: `يتبقى ${minutesUntilCheckout} دقيقة`,
            severity: 'info',
            timestamp: now,
            dismissed: false,
          });
        }
      }

      // تنبيهات للمدير
      if (isManager && users) {
        const startTime = settings.shift_start_time || '09:00';
        const [startHour, startMinute] = startTime.split(':').map(Number);
        const shiftStart = new Date();
        shiftStart.setHours(startHour, startMinute, 0, 0);

        // بعد 30 دقيقة من بداية الدوام
        const checkAfter = new Date(shiftStart);
        checkAfter.setMinutes(checkAfter.getMinutes() + 30);

        if (now >= checkAfter) {
          // موظفين متأخرين
          const lateArrivals = todayRecords?.filter(r => {
            if (!r.check_in) return false;
            const checkInTime = parseISO(r.check_in);
            return checkInTime > shiftStart;
          }) || [];

          // موظفين غائبين
          const absentUsers = users.filter(u => 
            !todayRecords?.some(r => r.user_id === u.id) &&
            u.id !== currentUser.id
          );

          if (lateArrivals.length > 0) {
            newAlerts.push({
              id: `team-late-${today}`,
              type: 'team_late',
              title: 'موظفون متأخرون',
              message: `${lateArrivals.length} موظف تأخر اليوم`,
              severity: lateArrivals.length > 2 ? 'warning' : 'info',
              timestamp: now,
              dismissed: false,
            });
          }

          if (absentUsers.length > 0) {
            newAlerts.push({
              id: `team-absent-${today}`,
              type: 'team_absent',
              title: 'موظفون غائبون',
              message: `${absentUsers.length} موظف غائب اليوم`,
              severity: absentUsers.length > 2 ? 'warning' : 'info',
              timestamp: now,
              dismissed: false,
            });
          }
        }

        // تنبيه انصراف غير مسجل
        const autoCheckoutTime = settings.auto_checkout_time || '18:00';
        const [autoHour, autoMinute] = autoCheckoutTime.split(':').map(Number);
        const autoTime = new Date();
        autoTime.setHours(autoHour, autoMinute, 0, 0);

        if (now >= autoTime) {
          const missingCheckouts = todayRecords?.filter(r => r.check_in && !r.check_out) || [];
          if (missingCheckouts.length > 0) {
            newAlerts.push({
              id: `missing-checkouts-${today}`,
              type: 'missed_checkout',
              title: 'انصراف غير مسجل',
              message: `${missingCheckouts.length} موظف لم يسجل انصرافه`,
              severity: 'warning',
              timestamp: now,
              dismissed: false,
            });
          }
        }
      }

      setAlerts(newAlerts);
    };

    generateAlerts();
    const interval = setInterval(generateAlerts, 5 * 60 * 1000); // كل 5 دقائق

    return () => clearInterval(interval);
  }, [settings, todayRecords, users, currentUser]);

  const dismissAlert = (alertId: string) => {
    setAlerts(prev => prev.filter(a => a.id !== alertId));
  };

  const clearAll = () => {
    setAlerts([]);
    setIsOpen(false);
  };

  const activeAlerts = alerts.filter(a => !a.dismissed);
  const criticalCount = activeAlerts.filter(a => a.severity === 'critical').length;
  const warningCount = activeAlerts.filter(a => a.severity === 'warning').length;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="relative h-9 w-9 md:h-10 md:w-10"
        >
          <Bell className={cn(
            "h-5 w-5 transition-colors",
            criticalCount > 0 && "text-red-600 animate-pulse",
            warningCount > 0 && criticalCount === 0 && "text-orange-600"
          )} />
          {activeAlerts.length > 0 && (
            <span className={cn(
              "absolute -top-1 -right-1 h-5 w-5 rounded-full text-[10px] font-bold flex items-center justify-center text-white",
              criticalCount > 0 ? "bg-red-600" : warningCount > 0 ? "bg-orange-500" : "bg-primary"
            )}>
              {activeAlerts.length > 9 ? '9+' : activeAlerts.length}
            </span>
          )}
          <span className="sr-only">تنبيهات الحضور</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 md:w-96 p-0" align="end">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <h4 className="font-semibold">تنبيهات الحضور</h4>
          </div>
          {activeAlerts.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearAll} className="text-xs">
              <Trash2 className="h-3 w-3 ml-1" />
              مسح الكل
            </Button>
          )}
        </div>

        {activeAlerts.length > 0 ? (
          <ScrollArea className="h-[300px]">
            <div className="p-2 space-y-2">
              {activeAlerts
                .sort((a, b) => {
                  const severityOrder = { critical: 0, warning: 1, info: 2 };
                  return severityOrder[a.severity] - severityOrder[b.severity];
                })
                .map(alert => {
                  const config = severityConfig[alert.severity];
                  const AlertIcon = alertIcons[alert.type] || Bell;

                  return (
                    <div
                      key={alert.id}
                      className={cn(
                        "relative p-3 rounded-lg border transition-all",
                        config.bgColor
                      )}
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-1 left-1 h-6 w-6 opacity-60 hover:opacity-100"
                        onClick={() => dismissAlert(alert.id)}
                      >
                        <X className="h-3 w-3" />
                      </Button>

                      <div className="flex gap-3">
                        <div className={cn("p-2 rounded-full bg-white dark:bg-gray-800 shrink-0", config.color)}>
                          <AlertIcon className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0 pr-4">
                          <p className="font-medium text-sm">{alert.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{alert.message}</p>
                          <p className="text-[10px] text-muted-foreground mt-1">
                            {formatDistanceToNow(alert.timestamp, { addSuffix: true, locale: ar })}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </ScrollArea>
        ) : (
          <div className="p-8 text-center">
            <BellOff className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-sm font-medium">لا توجد تنبيهات</p>
            <p className="text-xs text-muted-foreground">ستظهر التنبيهات هنا</p>
          </div>
        )}

        <div className="p-2 border-t">
          <Button variant="ghost" size="sm" className="w-full justify-center text-xs" asChild>
            <a href="/attendance">
              <Clock className="h-3 w-3 ml-1" />
              الذهاب لصفحة الحضور
            </a>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
