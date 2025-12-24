'use client';

import { useState, useEffect } from 'react';
import { useSupabaseQuery, useSupabaseMutation } from '@/hooks/supabase';
import { Attendance, User, LeaveRequest, AttendanceStats } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format, formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Clock, LogIn, LogOut, MapPin, TrendingUp, TrendingDown, Award, AlertTriangle } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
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
  intervalToHours
} from '@/lib/attendance-utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import EmployeeDashboard from '@/components/attendance/employee-dashboard';
import ManagerDashboard from '@/components/attendance/manager-dashboard';
import { EmployeeDashboardSkeleton, ManagerDashboardSkeleton } from '@/components/attendance/attendance-skeleton';

export default function AttendancePage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const { toast } = useToast();
  const supabase = createBrowserClient();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
        
        if (authError) {
          setLoadingError('فشل في التحقق من المستخدم');
          console.error('Auth error:', authError);
          return;
        }

        if (authUser) {
          const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('uid', authUser.id)
            .single();
          
          if (error) {
            setLoadingError('فشل في تحميل بيانات المستخدم');
            console.error('Error fetching user:', error);
            return;
          }
          
          if (data) setCurrentUser(data);
        }
      } catch (err) {
        setLoadingError('حدث خطأ غير متوقع');
        console.error('Unexpected error:', err);
      }
    };
    fetchCurrentUser();
  }, []);

  const {
    data: attendanceRecords,
    isLoading,
    error: queryError,
    refetch,
  } = useSupabaseQuery<Attendance>({
    table: 'attendance',
    select: '*, user:users(id, name, photo_url, role, employee_id)',
    filter: currentUser?.role === 'admin' ? {} : { user_id: currentUser?.id },
    realtime: true,
    enabled: !!currentUser, // Only run query when currentUser is loaded
  });

  useEffect(() => {
    if (attendanceRecords && currentUser) {
      const today = format(new Date(), 'yyyy-MM-dd');
      const record = attendanceRecords.find(
        (r) => r.user_id === currentUser.id && r.date === today
      );
      setTodayAttendance(record || null);
    }
  }, [attendanceRecords, currentUser]);

  const isManager = currentUser?.role === 'admin' || currentUser?.role === 'team_leader';

  // Show error state
  if (loadingError) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="نظام الحضور والانصراف"
          description="حدث خطأ أثناء التحميل"
        />
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="text-center">
              <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-red-800 mb-2">خطأ في التحميل</h3>
              <p className="text-red-600 mb-4">{loadingError}</p>
              <Button onClick={() => window.location.reload()} variant="outline">
                إعادة المحاولة
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show loading skeleton
  if (!currentUser || (currentUser && isLoading)) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="نظام الحضور والانصراف"
          description="جاري التحميل..."
        />
        {isManager ? <ManagerDashboardSkeleton /> : <EmployeeDashboardSkeleton />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="نظام الحضور والانصراف"
        description={isManager ? "إدارة شاملة لحضور الموظفين" : "متابعة حضورك وإنجازاتك"}
      />

      {isManager ? (
        <ManagerDashboard
          currentUser={currentUser}
          attendanceRecords={attendanceRecords || []}
          todayAttendance={todayAttendance}
          onRefetch={refetch}
        />
      ) : (
        <EmployeeDashboard
          currentUser={currentUser}
          attendanceRecords={attendanceRecords || []}
          todayAttendance={todayAttendance}
          onRefetch={refetch}
        />
      )}
    </div>
  );
}
