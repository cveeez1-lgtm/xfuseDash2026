'use client';

import { useEffect, useState, useCallback } from 'react';
import { User, Attendance, AttendanceSettings } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { isWorkDayCustom, isWithinCheckInWindowCustom } from '@/lib/attendance-utils';
import { differenceInMinutes, parseISO, format } from 'date-fns';

interface AttendanceAlert {
  id: string;
  type: 'late_arrival' | 'missed_checkout' | 'absent' | 'early_checkout' | 'approaching_checkout';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  timestamp: Date;
  userId?: string;
  userName?: string;
  dismissed: boolean;
}

interface UseAttendanceNotificationsProps {
  currentUser: User;
  todayRecords?: Attendance[];
  settings?: AttendanceSettings | null;
  users?: User[];
  enabled?: boolean;
}

export function useAttendanceNotifications({
  currentUser,
  todayRecords = [],
  settings,
  users = [],
  enabled = true,
}: UseAttendanceNotificationsProps) {
  const [alerts, setAlerts] = useState<AttendanceAlert[]>([]);
  const [lastCheckTime, setLastCheckTime] = useState<Date>(new Date());
  const { toast } = useToast();

  // توليد معرف فريد للتنبيه
  const generateAlertId = (type: string, userId?: string, date?: string) => {
    return `${type}-${userId || 'self'}-${date || format(new Date(), 'yyyy-MM-dd')}`;
  };

  // إضافة تنبيه جديد
  const addAlert = useCallback((alert: Omit<AttendanceAlert, 'id' | 'timestamp' | 'dismissed'>) => {
    const id = generateAlertId(alert.type, alert.userId);
    
    setAlerts(prev => {
      // تجنب التكرار
      if (prev.some(a => a.id === id && !a.dismissed)) {
        return prev;
      }
      
      const newAlert: AttendanceAlert = {
        ...alert,
        id,
        timestamp: new Date(),
        dismissed: false,
      };

      // إظهار toast للتنبيهات الحرجة
      if (alert.severity === 'critical' || alert.severity === 'warning') {
        toast({
          title: alert.title,
          description: alert.message,
          variant: alert.severity === 'critical' ? 'destructive' : 'default',
        });
      }

      return [...prev, newAlert];
    });
  }, [toast]);

  // إلغاء تنبيه
  const dismissAlert = useCallback((alertId: string) => {
    setAlerts(prev => 
      prev.map(a => a.id === alertId ? { ...a, dismissed: true } : a)
    );
  }, []);

  // مسح جميع التنبيهات
  const clearAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

  // فحص تأخر الحضور (للموظف الحالي)
  const checkLateArrival = useCallback(() => {
    if (!settings || !enabled) return;

    const now = new Date();
    const workDays = settings.work_days || [0, 1, 2, 3, 4]; // الأحد إلى الخميس
    
    // تحقق إذا كان يوم عمل
    if (!isWorkDayCustom(now, settings)) return;

    const todayRecord = todayRecords.find(r => r.user_id === currentUser.id);
    
    // إذا لم يسجل حضور ونحن خارج نافذة الحضور
    if (!todayRecord) {
      const checkInEnd = settings.check_in_end_time || '10:00';
      const [endHour, endMinute] = checkInEnd.split(':').map(Number);
      const checkInEndTime = new Date();
      checkInEndTime.setHours(endHour, endMinute, 0, 0);

      if (now > checkInEndTime) {
        addAlert({
          type: 'absent',
          title: 'لم يتم تسجيل الحضور',
          message: 'أنت لم تسجل حضورك اليوم. يرجى التواصل مع المدير إذا كان هناك سبب.',
          severity: 'critical',
          userId: currentUser.id,
          userName: currentUser.name || currentUser.email,
        });
      }
    }
  }, [settings, enabled, todayRecords, currentUser, addAlert]);

  // فحص اقتراب موعد الانصراف
  const checkApproachingCheckout = useCallback(() => {
    if (!settings || !enabled) return;

    const todayRecord = todayRecords.find(r => r.user_id === currentUser.id);
    
    // إذا مسجل حضور ولم يسجل انصراف
    if (todayRecord && !todayRecord.check_out) {
      const checkOutTime = settings.shift_end_time || '17:00';
      const [hour, minute] = checkOutTime.split(':').map(Number);
      const expectedCheckout = new Date();
      expectedCheckout.setHours(hour, minute, 0, 0);

      const now = new Date();
      const minutesUntilCheckout = differenceInMinutes(expectedCheckout, now);

      // تنبيه قبل 15 دقيقة من موعد الانصراف
      if (minutesUntilCheckout > 0 && minutesUntilCheckout <= 15) {
        addAlert({
          type: 'approaching_checkout',
          title: 'اقتراب موعد الانصراف',
          message: `يتبقى ${minutesUntilCheckout} دقيقة على موعد الانصراف`,
          severity: 'info',
          userId: currentUser.id,
        });
      }
    }
  }, [settings, enabled, todayRecords, currentUser, addAlert]);

  // فحص نسيان تسجيل الانصراف (للمدير)
  const checkMissedCheckouts = useCallback(() => {
    if (!settings || !enabled) return;
    if (currentUser.role !== 'moderator' && currentUser.role !== 'team_leader') return;

    const autoCheckoutTime = settings.auto_checkout_time || '18:00';
    const [hour, minute] = autoCheckoutTime.split(':').map(Number);
    const autoTime = new Date();
    autoTime.setHours(hour, minute, 0, 0);

    const now = new Date();
    
    // بعد وقت الانصراف التلقائي
    if (now >= autoTime) {
      const missingCheckouts = todayRecords.filter(r => r.check_in && !r.check_out);
      
      if (missingCheckouts.length > 0) {
        const userNames = missingCheckouts
          .map(r => {
            const user = users.find(u => u.id === r.user_id);
            return user?.name || user?.email || 'موظف';
          })
          .slice(0, 3)
          .join('، ');

        const remaining = missingCheckouts.length > 3 
          ? ` و${missingCheckouts.length - 3} آخرين` 
          : '';

        addAlert({
          type: 'missed_checkout',
          title: 'انصراف غير مسجل',
          message: `${userNames}${remaining} لم يسجلوا انصرافهم`,
          severity: 'warning',
        });
      }
    }
  }, [settings, enabled, todayRecords, currentUser, users, addAlert]);

  // فحص التأخير (للمدير)
  const checkTeamLateArrivals = useCallback(() => {
    if (!settings || !enabled) return;
    if (currentUser.role !== 'moderator' && currentUser.role !== 'team_leader') return;

    const now = new Date();
    const workDays = settings.work_days || [0, 1, 2, 3, 4];
    
    if (!isWorkDayCustom(now, settings)) return;

    const startTime = settings.shift_start_time || '09:00';
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const shiftStart = new Date();
    shiftStart.setHours(startHour, startMinute, 0, 0);

    // تحقق بعد 30 دقيقة من بداية الدوام
    const checkAfter = new Date(shiftStart);
    checkAfter.setMinutes(checkAfter.getMinutes() + 30);

    if (now >= checkAfter) {
      const lateArrivals = todayRecords.filter(r => {
        if (!r.check_in) return false;
        const checkInTime = parseISO(r.check_in);
        return checkInTime > shiftStart;
      });

      const absent = users.filter(u => 
        !todayRecords.some(r => r.user_id === u.id) &&
        u.id !== currentUser.id
      );

      if (lateArrivals.length > 0 || absent.length > 0) {
        let message = '';
        
        if (lateArrivals.length > 0) {
          message += `${lateArrivals.length} موظف تأخر اليوم`;
        }
        
        if (absent.length > 0) {
          if (message) message += ' و';
          message += `${absent.length} غائب`;
        }

        addAlert({
          type: 'late_arrival',
          title: 'تنبيه الحضور',
          message,
          severity: lateArrivals.length > 2 || absent.length > 2 ? 'warning' : 'info',
        });
      }
    }
  }, [settings, enabled, todayRecords, currentUser, users, addAlert]);

  // تشغيل الفحوصات
  useEffect(() => {
    if (!enabled || !settings) return;

    // فحص أولي
    checkLateArrival();
    checkApproachingCheckout();
    checkMissedCheckouts();
    checkTeamLateArrivals();

    // فحص دوري كل 5 دقائق
    const interval = setInterval(() => {
      setLastCheckTime(new Date());
      checkLateArrival();
      checkApproachingCheckout();
      checkMissedCheckouts();
      checkTeamLateArrivals();
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [
    enabled,
    settings,
    checkLateArrival,
    checkApproachingCheckout,
    checkMissedCheckouts,
    checkTeamLateArrivals,
  ]);

  // التنبيهات النشطة فقط
  const activeAlerts = alerts.filter(a => !a.dismissed);

  return {
    alerts: activeAlerts,
    allAlerts: alerts,
    dismissAlert,
    clearAlerts,
    lastCheckTime,
    alertCount: activeAlerts.length,
    criticalCount: activeAlerts.filter(a => a.severity === 'critical').length,
    warningCount: activeAlerts.filter(a => a.severity === 'warning').length,
  };
}

export type { AttendanceAlert };
