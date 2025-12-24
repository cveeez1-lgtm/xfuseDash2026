'use client';

import { useState, useEffect, useCallback } from 'react';
import { User, Attendance, AttendanceSettings } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { format, differenceInSeconds, differenceInMinutes } from 'date-fns';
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
  Sparkles,
  Coffee,
  Sun,
  Moon,
  Sunrise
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
import { motion, AnimatePresence } from 'framer-motion';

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

const WORK_LOCATIONS: { value: WorkLocationType; label: string; icon: React.ElementType; color: string; bgColor: string }[] = [
  { value: 'office', label: 'المكتب', icon: Building2, color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-900/30' },
  { value: 'remote', label: 'عن بُعد', icon: Home, color: 'text-emerald-600', bgColor: 'bg-emerald-100 dark:bg-emerald-900/30' },
  { value: 'client_visit', label: 'زيارة عميل', icon: Car, color: 'text-violet-600', bgColor: 'bg-violet-100 dark:bg-violet-900/30' },
];

// Get greeting based on time of day
function getGreeting(): { text: string; icon: React.ElementType } {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return { text: 'صباح الخير', icon: Sunrise };
  if (hour >= 12 && hour < 17) return { text: 'مساء الخير', icon: Sun };
  return { text: 'مساء الخير', icon: Moon };
}

export default function AttendanceHero({ 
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
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [earlyCheckoutWarning, setEarlyCheckoutWarning] = useState<string | null>(null);
  
  const { toast } = useToast();
  const supabase = createBrowserClient();
  const greeting = getGreeting();
  const GreetingIcon = greeting.icon;

  // تحديث الحضور المحلي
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

          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${locationData.latitude}&lon=${locationData.longitude}&accept-language=ar`
            );
            const data = await response.json();
            if (data.display_name) {
              locationData.address = data.display_name;
            }
          } catch {
            // Ignore address error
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
              errorMessage = 'يرجى السماح بالوصول للموقع';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'الموقع غير متاح';
              break;
            case error.TIMEOUT:
              errorMessage = 'انتهت المهلة';
              break;
          }
          setLocationError(errorMessage);
          reject(new Error(errorMessage));
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    });
  }, []);

  // بدء تسجيل الحضور
  const initiateCheckIn = () => {
    if (!isWorkDayCustom(currentTime, settings)) {
      toast({
        title: 'يوم عطلة',
        description: `أيام العمل: ${getWorkDayNames(settings)}`,
        variant: 'destructive',
      });
      return;
    }

    if (!isWithinCheckInWindowCustom(currentTime, settings)) {
      toast({
        title: 'خارج وقت التسجيل',
        description: `وقت الحضور: ${settings?.check_in_start_time || '08:00'} - ${settings?.check_in_end_time || '10:00'}`,
        variant: 'destructive',
      });
      return;
    }

    setShowLocationPicker(true);
  };

  // تسجيل الحضور
  const handleCheckIn = async () => {
    setShowLocationPicker(false);
    setIsSubmitting(true);
    
    try {
      let location: LocationData | null = null;
      try {
        location = await getLocation();
      } catch (err) {
        // Continue without location
      }

      const today = format(new Date(), 'yyyy-MM-dd');
      const now = new Date().toISOString();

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
        title: '✅ تم تسجيل حضورك',
        description: `${format(new Date(), 'hh:mm a', { locale: ar })}`,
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
      return `متبقي ${formatDuration(minutesUntilEnd)} على نهاية الدوام`;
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
      let location: LocationData | null = null;
      try {
        location = await getLocation();
      } catch (err) {
        // Continue without location
      }

      const now = new Date().toISOString();
      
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
        title: '✅ تم تسجيل انصرافك',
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
      {/* Main Hero Card */}
      <div className={cn(
        "relative overflow-hidden rounded-3xl transition-all duration-500",
        "bg-gradient-to-br",
        isCompleted 
          ? "from-emerald-500 to-teal-600" 
          : canCheckOut 
            ? "from-blue-500 to-indigo-600" 
            : "from-slate-800 to-slate-900 dark:from-slate-900 dark:to-black"
      )}>
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }} />
        </div>

        <div className="relative p-6 sm:p-8 text-white">
          {/* Greeting Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm">
                <GreetingIcon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-white/80 text-sm">{greeting.text}</p>
                <h2 className="text-xl font-bold">{currentUser.name || 'مرحباً'}</h2>
              </div>
            </div>
            <div className="text-left">
              <p className="text-white/70 text-xs">
                {format(currentTime, 'EEEE', { locale: ar })}
              </p>
              <p className="text-sm font-medium">
                {format(currentTime, 'dd MMM yyyy', { locale: ar })}
              </p>
            </div>
          </div>

          {/* Time Display */}
          <div className="text-center mb-8">
            <div className="text-6xl sm:text-7xl font-bold font-mono tracking-tight mb-2">
              {format(currentTime, 'HH:mm')}
            </div>
            <div className="text-xl text-white/60">
              {format(currentTime, 'ss', { locale: ar })}
            </div>
          </div>

          {/* Status Section */}
          <AnimatePresence mode="wait">
            {isCompleted ? (
              <motion.div
                key="completed"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center space-y-4"
              >
                <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-6 py-3">
                  <CheckCircle2 className="w-6 h-6" />
                  <span className="font-semibold text-lg">أنهيت يومك بنجاح!</span>
                </div>
                
                <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                  <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
                    <LogIn className="w-5 h-5 mx-auto mb-2 opacity-80" />
                    <p className="text-xs text-white/70">الحضور</p>
                    <p className="text-lg font-bold">
                      {format(new Date(todayAttendance!.check_in!), 'hh:mm a', { locale: ar })}
                    </p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
                    <LogOut className="w-5 h-5 mx-auto mb-2 opacity-80" />
                    <p className="text-xs text-white/70">الانصراف</p>
                    <p className="text-lg font-bold">
                      {format(new Date(todayAttendance!.check_out!), 'hh:mm a', { locale: ar })}
                    </p>
                  </div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 max-w-xs mx-auto">
                  <p className="text-sm text-white/70">إجمالي ساعات العمل</p>
                  <p className="text-2xl font-bold">
                    {formatElapsedTime(
                      differenceInSeconds(
                        new Date(todayAttendance!.check_out!),
                        new Date(todayAttendance!.check_in!)
                      )
                    )}
                  </p>
                </div>
              </motion.div>
            ) : canCheckOut ? (
              <motion.div
                key="working"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Working Timer */}
                <div className="text-center">
                  <p className="text-white/70 text-sm mb-2">ساعات العمل</p>
                  <div className="text-4xl sm:text-5xl font-bold font-mono">
                    {formatElapsedTime(elapsedSeconds)}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="max-w-md mx-auto">
                  <div className="flex justify-between text-xs text-white/60 mb-2">
                    <span>بداية الدوام</span>
                    <span>{Math.round(workProgress)}%</span>
                    <span>نهاية الدوام</span>
                  </div>
                  <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-white rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${workProgress}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                </div>

                {/* Check-in Info */}
                <div className="flex justify-center gap-4">
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                    <LogIn className="w-4 h-4" />
                    <span className="text-sm">
                      {format(new Date(todayAttendance!.check_in!), 'hh:mm a', { locale: ar })}
                    </span>
                  </div>
                  {todayAttendance?.work_location && (
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm">
                        {WORK_LOCATIONS.find(l => l.value === todayAttendance.work_location)?.label}
                      </span>
                    </div>
                  )}
                </div>

                {/* Checkout Button */}
                <Button
                  onClick={attemptCheckOut}
                  disabled={isSubmitting}
                  size="lg"
                  className="w-full max-w-sm mx-auto h-14 text-lg rounded-2xl bg-white text-slate-900 hover:bg-white/90 shadow-xl"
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
              </motion.div>
            ) : (
              <motion.div
                key="checkin"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center space-y-6"
              >
                <div className="flex items-center justify-center gap-2 text-white/60">
                  <Coffee className="w-5 h-5" />
                  <span>جاهز لبدء يومك؟</span>
                </div>

                <Button
                  onClick={initiateCheckIn}
                  disabled={isSubmitting || !isWorkDayCustom(currentTime, settings)}
                  size="lg"
                  className={cn(
                    "w-full max-w-sm mx-auto h-16 text-xl rounded-2xl shadow-xl",
                    "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600",
                    "transform transition-all duration-200 hover:scale-105 active:scale-95"
                  )}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-6 h-6 ml-2 animate-spin" />
                      جاري التسجيل...
                    </>
                  ) : (
                    <>
                      <LogIn className="w-6 h-6 ml-2" />
                      تسجيل الحضور
                    </>
                  )}
                </Button>

                {settings && (
                  <p className="text-white/50 text-sm">
                    وقت الحضور: {settings.check_in_start_time} - {settings.check_in_end_time}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Location Picker Dialog */}
      <Dialog open={showLocationPicker} onOpenChange={setShowLocationPicker}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader className="text-center">
            <DialogTitle className="text-xl">من أين تعمل اليوم؟</DialogTitle>
            <DialogDescription>
              اختر موقع عملك لتسجيل الحضور
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-3 py-4">
            {WORK_LOCATIONS.map((location) => {
              const Icon = location.icon;
              const isSelected = selectedLocation === location.value;
              return (
                <button
                  key={location.value}
                  onClick={() => setSelectedLocation(location.value)}
                  className={cn(
                    "flex items-center gap-4 p-4 rounded-2xl border-2 transition-all",
                    isSelected 
                      ? "border-primary bg-primary/10 scale-[1.02]" 
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center",
                    location.bgColor
                  )}>
                    <Icon className={cn("w-6 h-6", location.color)} />
                  </div>
                  <div className="flex-1 text-right">
                    <p className="font-semibold">{location.label}</p>
                  </div>
                  {isSelected && (
                    <CheckCircle2 className="w-5 h-5 text-primary" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Location Status */}
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground py-2">
            {isGettingLocation ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري تحديد الموقع...</span>
              </>
            ) : geoLocation ? (
              <>
                <Navigation className="w-4 h-4 text-emerald-500" />
                <span className="text-emerald-600">تم تحديد الموقع</span>
              </>
            ) : (
              <>
                <MapPin className="w-4 h-4" />
                <span>سيتم تسجيل موقعك تلقائياً</span>
              </>
            )}
          </div>

          <DialogFooter>
            <Button
              onClick={handleCheckIn}
              disabled={isSubmitting}
              className="w-full h-12 rounded-xl text-lg"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                  جاري التسجيل...
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5 ml-2" />
                  تأكيد الحضور
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Early Checkout Confirmation Dialog */}
      <Dialog open={showCheckoutConfirm} onOpenChange={setShowCheckoutConfirm}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-amber-600" />
            </div>
            <DialogTitle className="text-xl">انصراف مبكر</DialogTitle>
            <DialogDescription>
              <Alert className="mt-4 bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800">
                <AlertDescription className="text-amber-800 dark:text-amber-200">
                  {earlyCheckoutWarning}
                </AlertDescription>
              </Alert>
            </DialogDescription>
          </DialogHeader>
          
          <p className="text-center text-sm text-muted-foreground">
            هل أنت متأكد من تسجيل الانصراف الآن؟
          </p>

          <DialogFooter className="flex gap-2 sm:gap-2">
            <Button 
              variant="outline" 
              onClick={() => setShowCheckoutConfirm(false)}
              className="flex-1 rounded-xl"
            >
              إلغاء
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleCheckOut}
              disabled={isSubmitting}
              className="flex-1 rounded-xl"
            >
              {isSubmitting ? 'جاري...' : 'تأكيد'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
