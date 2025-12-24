'use client';

import { useState, useEffect, useCallback } from 'react';
import { User, Attendance, AttendanceSettings } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle,
  DialogFooter 
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { format, differenceInSeconds, differenceInMinutes, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import { 
  Clock, 
  LogIn, 
  LogOut, 
  MapPin, 
  Building2, 
  Home, 
  Car,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Navigation,
  Timer,
  Coffee
} from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  isWorkDayCustom,
  isWithinCheckInWindowCustom,
  getWorkDayNames,
  formatDuration
} from '@/lib/attendance-utils';

interface Props {
  currentUser: User;
  todayAttendance: Attendance | null;
  settings: AttendanceSettings | null;
  onRefetch: () => void;
}

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  address?: string;
}

type WorkLocationType = 'office' | 'remote' | 'client_visit';

const WORK_LOCATIONS: { value: WorkLocationType; label: string; icon: React.ElementType; color: string }[] = [
  { value: 'office', label: 'المكتب', icon: Building2, color: 'bg-blue-500' },
  { value: 'remote', label: 'عن بُعد', icon: Home, color: 'bg-green-500' },
  { value: 'client_visit', label: 'زيارة عميل', icon: Car, color: 'bg-purple-500' },
];

export default function QuickAttendance({ 
  currentUser, 
  todayAttendance: initialTodayAttendance, 
  settings,
  onRefetch 
}: Props) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(initialTodayAttendance);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<WorkLocationType>('office');
  const [geoLocation, setGeoLocation] = useState<LocationData | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [showCheckoutConfirm, setShowCheckoutConfirm] = useState(false);
  const [earlyCheckoutWarning, setEarlyCheckoutWarning] = useState<string | null>(null);
  
  const { toast } = useToast();
  const supabase = createBrowserClient();

  // تحديث الحضور المحلي عند تغيير الخارجي
  useEffect(() => {
    setTodayAttendance(initialTodayAttendance);
  }, [initialTodayAttendance]);

  // تحديث الوقت كل ثانية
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

  // الحصول على الموقع الجغرافي
  const getLocation = useCallback((): Promise<LocationData> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('المتصفح لا يدعم تحديد الموقع'));
        return;
      }

      setIsGettingLocation(true);
      setLocationError(null);

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const locationData: LocationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };

          // محاولة الحصول على العنوان (اختياري)
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${locationData.latitude}&lon=${locationData.longitude}&accept-language=ar`
            );
            const data = await response.json();
            if (data.display_name) {
              locationData.address = data.display_name;
            }
          } catch {
            // تجاهل خطأ العنوان
          }

          setGeoLocation(locationData);
          setIsGettingLocation(false);
          resolve(locationData);
        },
        (error) => {
          setIsGettingLocation(false);
          let errorMessage = 'فشل في تحديد الموقع';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'يرجى السماح بالوصول للموقع لتسجيل الحضور';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'معلومات الموقع غير متاحة';
              break;
            case error.TIMEOUT:
              errorMessage = 'انتهت مهلة طلب الموقع';
              break;
          }
          setLocationError(errorMessage);
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  // تسجيل الحضور
  const handleCheckIn = async () => {
    // التحقق من يوم العمل
    if (!isWorkDayCustom(currentTime, settings)) {
      toast({
        title: 'يوم عطلة',
        description: `أيام العمل هي: ${getWorkDayNames(settings)}`,
        variant: 'destructive',
      });
      return;
    }

    // التحقق من وقت الحضور
    if (!isWithinCheckInWindowCustom(currentTime, settings)) {
      const startTime = settings?.check_in_start_time || '08:00';
      const endTime = settings?.check_in_end_time || '09:00';

      toast({
        title: 'خارج وقت التسجيل',
        description: `يمكن تسجيل الحضور بين ${startTime} - ${endTime}`,
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      // الحصول على الموقع أولاً
      let location: LocationData | null = null;
      try {
        location = await getLocation();
      } catch (err) {
        // السماح بالتسجيل بدون موقع مع تحذير
        const proceed = confirm('لم يتم تحديد الموقع. هل تريد المتابعة بدون تسجيل الموقع؟');
        if (!proceed) {
          setIsSubmitting(false);
          return;
        }
      }

      const today = format(new Date(), 'yyyy-MM-dd');
      const now = new Date().toISOString();

      // حساب التأخير
      const shiftStart = settings?.shift_start_time || '09:00';
      const [startHour, startMinute] = shiftStart.split(':').map(Number);
      const shiftStartTime = new Date();
      shiftStartTime.setHours(startHour, startMinute, 0, 0);
      
      const lateMinutes = Math.max(0, differenceInMinutes(new Date(), shiftStartTime));
      const isLate = lateMinutes > (settings?.late_threshold_minutes || 15);

      const { error } = await supabase
        .from('attendance')
        .insert({
          user_id: currentUser.id,
          date: today,
          check_in: now,
          work_location: selectedLocation,
          status: isLate ? 'late' : 'present',
          is_late: isLate,
          late_minutes: lateMinutes,
          check_in_latitude: location?.latitude,
          check_in_longitude: location?.longitude,
          check_in_address: location?.address,
          check_in_accuracy: location?.accuracy,
        });

      if (error) throw error;

      // تحديث الحالة المحلية
      setTodayAttendance({
        id: '',
        user_id: currentUser.id,
        date: today,
        check_in: now,
        work_location: selectedLocation,
        status: isLate ? 'late' : 'present',
        late_minutes: lateMinutes,
        overtime_minutes: 0,
        is_late: isLate,
        auto_checkout: false,
        points: 0,
        created_at: now,
        updated_at: now,
      } as Attendance);

      toast({
        title: '✅ تم تسجيل الحضور',
        description: `${format(new Date(), 'hh:mm a', { locale: ar })} - ${WORK_LOCATIONS.find(l => l.value === selectedLocation)?.label}`,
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

  // التحقق من الانصراف المبكر
  const checkEarlyCheckout = (): string | null => {
    if (!settings) return null;
    
    const shiftEnd = settings.shift_end_time || '17:00';
    const [endHour, endMinute] = shiftEnd.split(':').map(Number);
    const shiftEndTime = new Date();
    shiftEndTime.setHours(endHour, endMinute, 0, 0);
    
    const now = new Date();
    const minutesUntilEnd = differenceInMinutes(shiftEndTime, now);
    const earlyThreshold = settings.early_checkout_threshold_minutes || 30;
    
    if (minutesUntilEnd > earlyThreshold) {
      return `متبقي ${formatDuration(minutesUntilEnd)} على نهاية الدوام. الانصراف الآن يُعد انصرافاً مبكراً.`;
    }
    
    return null;
  };

  // محاولة تسجيل الانصراف
  const attemptCheckOut = () => {
    const warning = checkEarlyCheckout();
    if (warning) {
      setEarlyCheckoutWarning(warning);
      setShowCheckoutConfirm(true);
    } else {
      handleCheckOut();
    }
  };

  // تسجيل الانصراف
  const handleCheckOut = async () => {
    if (!todayAttendance) return;

    setShowCheckoutConfirm(false);
    setIsSubmitting(true);

    try {
      // الحصول على الموقع
      let location: LocationData | null = null;
      try {
        location = await getLocation();
      } catch (err) {
        // السماح بالانصراف بدون موقع
      }

      const now = new Date().toISOString();
      
      // حساب الوقت الإضافي
      const shiftEnd = settings?.shift_end_time || '17:00';
      const [endHour, endMinute] = shiftEnd.split(':').map(Number);
      const shiftEndTime = new Date();
      shiftEndTime.setHours(endHour, endMinute, 0, 0);
      
      const overtimeMinutes = Math.max(0, differenceInMinutes(new Date(), shiftEndTime));

      const { error } = await supabase
        .from('attendance')
        .update({
          check_out: now,
          overtime_minutes: overtimeMinutes,
          check_out_latitude: location?.latitude,
          check_out_longitude: location?.longitude,
          check_out_address: location?.address,
          check_out_accuracy: location?.accuracy,
        })
        .eq('id', todayAttendance.id);

      if (error) throw error;

      setTodayAttendance({
        ...todayAttendance,
        check_out: now,
        overtime_minutes: overtimeMinutes,
      });

      toast({
        title: '✅ تم تسجيل الانصراف',
        description: format(new Date(), 'hh:mm a', { locale: ar }),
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

  // تنسيق الوقت المنقضي
  const formatElapsedTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // حساب نسبة اكتمال يوم العمل
  const calculateWorkProgress = () => {
    if (!todayAttendance?.check_in || !settings) return 0;
    
    const checkIn = new Date(todayAttendance.check_in);
    const shiftEnd = settings.shift_end_time || '17:00';
    const [endHour, endMinute] = shiftEnd.split(':').map(Number);
    const shiftEndTime = new Date();
    shiftEndTime.setHours(endHour, endMinute, 0, 0);
    
    const totalMinutes = differenceInMinutes(shiftEndTime, checkIn);
    const elapsedMinutes = differenceInMinutes(new Date(), checkIn);
    
    return Math.min(100, Math.max(0, (elapsedMinutes / totalMinutes) * 100));
  };

  const canCheckIn = !todayAttendance || !todayAttendance.check_in;
  const canCheckOut = todayAttendance && todayAttendance.check_in && !todayAttendance.check_out;
  const isCompleted = todayAttendance?.check_in && todayAttendance?.check_out;
  const workProgress = calculateWorkProgress();

  return (
    <>
      <Card className={cn(
        "overflow-hidden transition-all",
        isCompleted && "border-green-500 bg-green-50/50",
        canCheckOut && "border-blue-500 bg-blue-50/50"
      )}>
        <CardContent className="p-0">
          {/* Header with Time */}
          <div className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground p-4 sm:p-6">
            <div className="text-center">
              <p className="text-sm opacity-90 mb-1">
                {format(currentTime, 'EEEE، dd MMMM yyyy', { locale: ar })}
              </p>
              <p className="text-3xl sm:text-4xl font-bold font-mono">
                {format(currentTime, 'hh:mm:ss a', { locale: ar })}
              </p>
            </div>
          </div>

          {/* Main Content */}
          <div className="p-4 sm:p-6 space-y-4">
            {/* Status Badge */}
            <div className="flex justify-center">
              {isCompleted ? (
                <Badge className="bg-green-500 text-white px-4 py-2 text-base">
                  <CheckCircle2 className="w-5 h-5 ml-2" />
                  تم إكمال يوم العمل
                </Badge>
              ) : canCheckOut ? (
                <Badge className="bg-blue-500 text-white px-4 py-2 text-base animate-pulse">
                  <Timer className="w-5 h-5 ml-2" />
                  جاري العمل
                </Badge>
              ) : (
                <Badge variant="outline" className="px-4 py-2 text-base">
                  <Coffee className="w-5 h-5 ml-2" />
                  في انتظار تسجيل الحضور
                </Badge>
              )}
            </div>

            {/* Work Timer */}
            {canCheckOut && (
              <div className="space-y-3">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">ساعات العمل</p>
                  <p className="text-4xl sm:text-5xl font-bold font-mono text-blue-600">
                    {formatElapsedTime(elapsedSeconds)}
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>التقدم</span>
                    <span>{Math.round(workProgress)}%</span>
                  </div>
                  <Progress value={workProgress} className="h-2" />
                </div>
              </div>
            )}

            {/* Check-in Info */}
            {todayAttendance?.check_in && (
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-center">
                  <LogIn className="w-5 h-5 text-green-600 mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">الحضور</p>
                  <p className="font-bold text-green-700">
                    {format(new Date(todayAttendance.check_in), 'hh:mm a', { locale: ar })}
                  </p>
                  {todayAttendance.is_late && (
                    <p className="text-xs text-orange-600">
                      متأخر {formatDuration(todayAttendance.late_minutes)}
                    </p>
                  )}
                </div>

                {todayAttendance.check_out ? (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-center">
                    <LogOut className="w-5 h-5 text-red-600 mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground">الانصراف</p>
                    <p className="font-bold text-red-700">
                      {format(new Date(todayAttendance.check_out), 'hh:mm a', { locale: ar })}
                    </p>
                    {todayAttendance.overtime_minutes > 0 && (
                      <p className="text-xs text-blue-600">
                        إضافي {formatDuration(todayAttendance.overtime_minutes)}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-lg bg-gray-50 border border-gray-200 p-3 text-center">
                    <LogOut className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground">الانصراف</p>
                    <p className="font-bold text-gray-400">--:-- --</p>
                  </div>
                )}
              </div>
            )}

            {/* Work Location Selection (for check-in) */}
            {canCheckIn && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-center">اختر موقع العمل</p>
                <div className="grid grid-cols-3 gap-2">
                  {WORK_LOCATIONS.map((location) => {
                    const Icon = location.icon;
                    return (
                      <button
                        key={location.value}
                        onClick={() => setSelectedLocation(location.value)}
                        className={cn(
                          "flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all",
                          selectedLocation === location.value
                            ? "border-primary bg-primary/10 scale-105"
                            : "border-gray-200 hover:border-gray-300"
                        )}
                      >
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center text-white",
                          location.color
                        )}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-medium">{location.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Location Status */}
            {(canCheckIn || canCheckOut) && (
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                {isGettingLocation ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري تحديد الموقع...</span>
                  </>
                ) : geoLocation ? (
                  <>
                    <Navigation className="w-4 h-4 text-green-600" />
                    <span className="text-green-600">تم تحديد الموقع</span>
                  </>
                ) : locationError ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-orange-500" />
                    <span className="text-orange-500 text-xs">{locationError}</span>
                  </>
                ) : (
                  <>
                    <MapPin className="w-4 h-4" />
                    <span>سيتم تسجيل موقعك تلقائياً</span>
                  </>
                )}
              </div>
            )}

            {/* Action Button */}
            <div className="pt-2">
              {canCheckIn && (
                <Button
                  onClick={handleCheckIn}
                  disabled={isSubmitting || !isWorkDayCustom(currentTime, settings)}
                  className="w-full h-14 text-lg rounded-xl bg-green-600 hover:bg-green-700"
                  size="lg"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                      جاري التسجيل...
                    </>
                  ) : (
                    <>
                      <LogIn className="w-5 h-5 ml-2" />
                      تسجيل الحضور
                    </>
                  )}
                </Button>
              )}

              {canCheckOut && (
                <Button
                  onClick={attemptCheckOut}
                  disabled={isSubmitting}
                  className="w-full h-14 text-lg rounded-xl bg-red-600 hover:bg-red-700"
                  size="lg"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                      جاري التسجيل...
                    </>
                  ) : (
                    <>
                      <LogOut className="w-5 h-5 ml-2" />
                      تسجيل الانصراف
                    </>
                  )}
                </Button>
              )}

              {isCompleted && (
                <div className="text-center text-sm text-muted-foreground">
                  <p>إجمالي ساعات العمل اليوم</p>
                  <p className="text-xl font-bold text-green-600">
                    {todayAttendance?.work_hours 
                      ? formatDuration(parseInt(todayAttendance.work_hours) * 60)
                      : formatElapsedTime(
                          differenceInSeconds(
                            new Date(todayAttendance!.check_out!),
                            new Date(todayAttendance!.check_in!)
                          )
                        )
                    }
                  </p>
                </div>
              )}
            </div>

            {/* Shift Info */}
            {settings && (
              <div className="text-center text-xs text-muted-foreground border-t pt-3">
                <p>
                  <Clock className="w-3 h-3 inline ml-1" />
                  الدوام: {settings.shift_start_time} - {settings.shift_end_time}
                </p>
                <p className="mt-1">
                  تسجيل الحضور: {settings.check_in_start_time} - {settings.check_in_end_time}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Early Checkout Confirmation Dialog */}
      <Dialog open={showCheckoutConfirm} onOpenChange={setShowCheckoutConfirm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-orange-600">
              <AlertTriangle className="w-5 h-5" />
              انصراف مبكر
            </DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-3">
                <Alert variant="destructive" className="bg-orange-50 border-orange-200">
                  <AlertDescription className="text-orange-800">
                    {earlyCheckoutWarning}
                  </AlertDescription>
                </Alert>
                <p className="text-sm">
                  هل أنت متأكد من تسجيل الانصراف الآن؟ سيتم تسجيل هذا كانصراف مبكر.
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setShowCheckoutConfirm(false)}>
              إلغاء
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleCheckOut}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'جاري التسجيل...' : 'تأكيد الانصراف'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
