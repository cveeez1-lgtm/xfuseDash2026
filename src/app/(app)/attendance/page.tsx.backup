'use client';

import { useState, useEffect } from 'react';
import { useSupabaseQuery, useSupabaseMutation } from '@/hooks/supabase';
import { Attendance, User } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { format, startOfMonth, endOfMonth, isSameDay, isToday } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Clock, LogIn, LogOut, Calendar as CalendarIcon, Users } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';

export default function AttendancePage() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const { toast } = useToast();
  const supabase = createBrowserClient();

  useEffect(() => {
    const fetchCurrentUser = async () => {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      if (authUser) {
        const { data } = await supabase
          .from('users')
          .select('*')
          .eq('id', authUser.id)
          .single();
        if (data) setCurrentUser(data);
      }
    };
    fetchCurrentUser();
  }, []);

  const startDate = format(startOfMonth(selectedDate), 'yyyy-MM-dd');
  const endDate = format(endOfMonth(selectedDate), 'yyyy-MM-dd');

  const {
    data: attendanceRecords,
    isLoading,
    refetch,
  } = useSupabaseQuery<Attendance>({
    table: 'attendance',
    select: '*',
    filter: currentUser?.role === 'admin' ? {} : { user_id: currentUser?.id },
    realtime: true,
  });

  const { data: users } = useSupabaseQuery<User>({
    table: 'users',
    select: 'id, full_name, avatar_url, role',
    filter: { status: 'active' },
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

  const { insert, update } = useSupabaseMutation({
    table: 'attendance',
    onSuccess: () => refetch(),
  });

  const handleCheckIn = async () => {
    if (!currentUser) return;

    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const now = new Date().toISOString();

      await insert({
        user_id: currentUser.id,
        date: today,
        check_in: now,
        status: 'present',
      });

      toast({
        title: 'تم تسجيل الحضور',
        description: `تم تسجيل حضورك بنجاح في ${format(new Date(), 'hh:mm a', {
          locale: ar,
        })}`,
      });
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل تسجيل الحضور',
        variant: 'destructive',
      });
    }
  };

  const handleCheckOut = async () => {
    if (!currentUser || !todayAttendance) return;

    try {
      const now = new Date().toISOString();

      await update(todayAttendance.id, {
        check_out: now,
      });

      toast({
        title: 'تم تسجيل الانصراف',
        description: `تم تسجيل انصرافك بنجاح في ${format(new Date(), 'hh:mm a', {
          locale: ar,
        })}`,
      });
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل تسجيل الانصراف',
        variant: 'destructive',
      });
    }
  };

  const getAttendanceForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return attendanceRecords?.filter((r) => r.date === dateStr) || [];
  };

  const presentCount =
    attendanceRecords?.filter((r) => r.status === 'present').length || 0;
  const absentCount =
    attendanceRecords?.filter((r) => r.status === 'absent').length || 0;
  const lateCount =
    attendanceRecords?.filter((r) => r.status === 'late').length || 0;

  const canCheckIn = !todayAttendance || !todayAttendance.check_in;
  const canCheckOut = todayAttendance && todayAttendance.check_in && !todayAttendance.check_out;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="الحضور والانصراف"
        description="إدارة حضور وانصراف الموظفين"
      />

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">الحضور</CardTitle>
            <Users className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{presentCount}</div>
            <p className="text-xs text-muted-foreground">موظف حاضر</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">الغياب</CardTitle>
            <Users className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{absentCount}</div>
            <p className="text-xs text-muted-foreground">موظف غائب</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">التأخير</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{lateCount}</div>
            <p className="text-xs text-muted-foreground">موظف متأخر</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">الإجمالي</CardTitle>
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users?.length || 0}</div>
            <p className="text-xs text-muted-foreground">موظف نشط</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Check In/Out Card */}
        <Card>
          <CardHeader>
            <CardTitle>تسجيل الحضور والانصراف</CardTitle>
            <CardDescription>سجل حضورك أو انصرافك اليوم</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {todayAttendance ? (
              <div className="space-y-4">
                {todayAttendance.check_in && (
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="flex items-center gap-3">
                      <LogIn className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="text-sm font-medium">وقت الحضور</p>
                        <p className="text-2xl font-bold">
                          {format(new Date(todayAttendance.check_in), 'hh:mm a', {
                            locale: ar,
                          })}
                        </p>
                      </div>
                    </div>
                    <Badge variant="default">تم التسجيل</Badge>
                  </div>
                )}

                {todayAttendance.check_out && (
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="flex items-center gap-3">
                      <LogOut className="h-5 w-5 text-red-600" />
                      <div>
                        <p className="text-sm font-medium">وقت الانصراف</p>
                        <p className="text-2xl font-bold">
                          {format(new Date(todayAttendance.check_out), 'hh:mm a', {
                            locale: ar,
                          })}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary">تم التسجيل</Badge>
                  </div>
                )}

                {!todayAttendance.check_out && (
                  <Button
                    onClick={handleCheckOut}
                    disabled={!canCheckOut}
                    className="w-full"
                    variant="destructive"
                  >
                    <LogOut className="ml-2 h-4 w-4" />
                    تسجيل الانصراف
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-lg border border-dashed p-8 text-center">
                  <Clock className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold">لم يتم تسجيل الحضور</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    سجل حضورك الآن لبدء يوم العمل
                  </p>
                </div>
                <Button onClick={handleCheckIn} disabled={!canCheckIn} className="w-full">
                  <LogIn className="ml-2 h-4 w-4" />
                  تسجيل الحضور
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Calendar Card */}
        <Card>
          <CardHeader>
            <CardTitle>التقويم</CardTitle>
            <CardDescription>اختر تاريخاً لعرض سجلات الحضور</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              locale={ar}
              className="rounded-md border"
            />
          </CardContent>
        </Card>
      </div>

      {/* Attendance Records for Selected Date */}
      <Card>
        <CardHeader>
          <CardTitle>
            سجلات الحضور -{' '}
            {format(selectedDate, 'dd MMMM yyyy', { locale: ar })}
          </CardTitle>
          <CardDescription>
            {getAttendanceForDate(selectedDate).length} موظف
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-10 text-center text-muted-foreground">
              جاري التحميل...
            </div>
          ) : getAttendanceForDate(selectedDate).length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">
              لا توجد سجلات حضور لهذا التاريخ
            </div>
          ) : (
            <div className="space-y-2">
              {getAttendanceForDate(selectedDate).map((record) => {
                const user = users?.find((u) => u.id === record.user_id);
                return (
                  <div
                    key={record.id}
                    className="flex items-center justify-between rounded-lg border p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div>
                        <p className="font-medium">{user?.full_name || 'مستخدم'}</p>
                        <p className="text-sm text-muted-foreground">
                          {user?.role || '-'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {record.check_in && (
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">الحضور</p>
                          <p className="font-medium">
                            {format(new Date(record.check_in), 'hh:mm a', {
                              locale: ar,
                            })}
                          </p>
                        </div>
                      )}
                      {record.check_out && (
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">الانصراف</p>
                          <p className="font-medium">
                            {format(new Date(record.check_out), 'hh:mm a', {
                              locale: ar,
                            })}
                          </p>
                        </div>
                      )}
                      <Badge
                        variant={
                          record.status === 'present'
                            ? 'default'
                            : record.status === 'late'
                            ? 'secondary'
                            : 'destructive'
                        }
                      >
                        {record.status === 'present'
                          ? 'حاضر'
                          : record.status === 'late'
                          ? 'متأخر'
                          : record.status === 'absent'
                          ? 'غائب'
                          : record.status === 'half_day'
                          ? 'نصف يوم'
                          : 'إجازة'}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
