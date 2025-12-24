'use client';

import { useState } from 'react';
import { Attendance, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear, addMonths, subMonths, parseISO, differenceInMinutes } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Calendar, ChevronLeft, ChevronRight, Clock, TrendingUp, TrendingDown, AlertCircle, CheckCircle } from 'lucide-react';
import { getStatusLabel, getStatusColor, getWorkLocationLabel, intervalToHours } from '@/lib/attendance-utils';

interface Props {
  currentUser: User;
  attendanceRecords: Attendance[];
  shiftEndTime?: string; // وقت نهاية الدوام من الإعدادات (مثال: "17:00")
}

interface MonthStats {
  totalWorkDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  earlyCheckoutDays: number;
  totalWorkHours: number;
  expectedWorkHours: number;
  totalOvertimeHours: number;
  averageWorkHours: number;
}

// دالة مساعدة للتحقق من الانصراف المبكر
const isEarlyCheckout = (checkOutTime: string, shiftEndTime: string = '17:00'): boolean => {
  const checkOut = new Date(checkOutTime);
  const [endHour, endMin] = shiftEndTime.split(':').map(Number);
  
  const checkOutMinutes = checkOut.getHours() * 60 + checkOut.getMinutes();
  const endMinutes = endHour * 60 + endMin;
  
  return checkOutMinutes < endMinutes;
};

export default function AttendanceHistory({ currentUser, attendanceRecords, shiftEndTime = '17:00' }: Props) {
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Get records for selected month
  const monthStart = startOfMonth(selectedDate);
  const monthEnd = endOfMonth(selectedDate);

  const monthRecords = attendanceRecords.filter((record) => {
    const recordDate = parseISO(record.date);
    return recordDate >= monthStart && recordDate <= monthEnd && record.user_id === currentUser.id;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Calculate month statistics
  const calculateMonthStats = (): MonthStats => {
    const presentDays = monthRecords.filter(r => r.status === 'present' || r.status === 'late').length;
    const absentDays = monthRecords.filter(r => r.status === 'absent').length;
    const lateDays = monthRecords.filter(r => r.is_late).length;

    // Early checkout: استخدام الإعدادات بدلاً من القيمة الثابتة
    const earlyCheckoutDays = monthRecords.filter(r => {
      if (!r.check_out) return false;
      return isEarlyCheckout(r.check_out, shiftEndTime);
    }).length;

    const totalWorkHours = monthRecords.reduce((sum, r) => {
      if (r.work_hours) {
        return sum + intervalToHours(r.work_hours);
      }
      return sum;
    }, 0);

    const totalOvertimeHours = monthRecords.reduce((sum, r) => {
      return sum + (r.overtime_minutes / 60);
    }, 0);

    // Expected work hours: 8 hours per work day
    const workDaysInMonth = monthRecords.length; // Days where attendance was recorded
    const expectedWorkHours = workDaysInMonth * 8;

    return {
      totalWorkDays: workDaysInMonth,
      presentDays,
      absentDays,
      lateDays,
      earlyCheckoutDays,
      totalWorkHours,
      expectedWorkHours,
      totalOvertimeHours,
      averageWorkHours: workDaysInMonth > 0 ? totalWorkHours / workDaysInMonth : 0,
    };
  };

  const stats = calculateMonthStats();

  const handlePreviousMonth = () => {
    setSelectedDate(subMonths(selectedDate, 1));
  };

  const handleNextMonth = () => {
    setSelectedDate(addMonths(selectedDate, 1));
  };

  const handleToday = () => {
    setSelectedDate(new Date());
  };

  const getRowColor = (record: Attendance) => {
    if (record.status === 'absent') return 'bg-red-50';
    if (record.is_late) return 'bg-orange-50';
    if (record.check_out && new Date(record.check_out).getHours() < 17) return 'bg-yellow-50';
    return '';
  };

  return (
    <div className="space-y-6">
      {/* Month Selector */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                سجل الحضور والانصراف
              </CardTitle>
              <CardDescription>عرض تفصيلي لسجل حضورك الشهري</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handlePreviousMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <div className="text-center min-w-[150px]">
                <p className="font-semibold">{format(selectedDate, 'MMMM yyyy', { locale: ar })}</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleNextMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={handleToday}>
                اليوم
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Monthly Statistics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">أيام الحضور</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.presentDays}</div>
            <p className="text-xs text-muted-foreground">من {stats.totalWorkDays} يوم عمل</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">أيام الغياب</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.absentDays}</div>
            <p className="text-xs text-muted-foreground">يوم غياب</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">أيام التأخير</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.lateDays}</div>
            <p className="text-xs text-muted-foreground">يوم متأخر</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">انصراف مبكر</CardTitle>
            <TrendingDown className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.earlyCheckoutDays}</div>
            <p className="text-xs text-muted-foreground">يوم انصراف مبكر</p>
          </CardContent>
        </Card>
      </div>

      {/* Work Hours Statistics */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ساعات العمل الفعلية</CardTitle>
            <Clock className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.totalWorkHours.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">ساعة</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ساعات العمل المفترضة</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.expectedWorkHours.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">ساعة (8 ساعات/يوم)</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">الوقت الإضافي</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.totalOvertimeHours.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">ساعة إضافية</p>
          </CardContent>
        </Card>
      </div>

      {/* Attendance Table */}
      <Card>
        <CardHeader>
          <CardTitle>سجل الحضور التفصيلي</CardTitle>
          <CardDescription>
            {monthRecords.length} سجل في {format(selectedDate, 'MMMM yyyy', { locale: ar })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {monthRecords.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">اليوم</TableHead>
                    <TableHead className="text-right">الحضور</TableHead>
                    <TableHead className="text-right">الانصراف</TableHead>
                    <TableHead className="text-right">ساعات العمل</TableHead>
                    <TableHead className="text-right">موقع العمل</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">ملاحظات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthRecords.map((record) => (
                    <TableRow key={record.id} className={getRowColor(record)}>
                      <TableCell className="font-medium">
                        {format(parseISO(record.date), 'dd MMM yyyy', { locale: ar })}
                      </TableCell>
                      <TableCell>
                        {format(parseISO(record.date), 'EEEE', { locale: ar })}
                      </TableCell>
                      <TableCell>
                        {record.check_in ? (
                          <div>
                            <span>{format(parseISO(record.check_in), 'hh:mm a', { locale: ar })}</span>
                            {record.is_late && (
                              <Badge variant="destructive" className="mr-2 text-xs">
                                متأخر {record.late_minutes} د
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {record.check_out ? (
                          <div>
                            <span>{format(parseISO(record.check_out), 'hh:mm a', { locale: ar })}</span>
                            {record.auto_checkout && (
                              <Badge variant="secondary" className="mr-2 text-xs">
                                تلقائي
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {record.work_hours ? (
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">
                              {intervalToHours(record.work_hours).toFixed(1)} ساعة
                            </span>
                            {record.overtime_minutes > 0 && (
                              <Badge variant="outline" className="text-blue-600">
                                +{(record.overtime_minutes / 60).toFixed(1)} إضافي
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {record.work_location ? (
                          <span className="text-sm">{getWorkLocationLabel(record.work_location)}</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusColor(record.status) as any}>
                          {getStatusLabel(record.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 text-xs">
                          {record.is_late && (
                            <span className="text-orange-600">تأخير {record.late_minutes} دقيقة</span>
                          )}
                          {record.check_out && new Date(record.check_out).getHours() < 17 && (
                            <span className="text-yellow-600">انصراف مبكر</span>
                          )}
                          {record.points > 0 && (
                            <span className="text-green-600">نقاط: {record.points}</span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              <Calendar className="mx-auto h-12 w-12 mb-4 opacity-50" />
              <p>لا توجد سجلات حضور لهذا الشهر</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Summary */}
      <Card className="border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-lg">ملخص الأداء الشهري</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm font-medium">معدل الحضور:</span>
                <span className="text-sm font-bold text-green-600">
                  {stats.totalWorkDays > 0 ? ((stats.presentDays / stats.totalWorkDays) * 100).toFixed(1) : 0}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">معدل التأخير:</span>
                <span className="text-sm font-bold text-orange-600">
                  {stats.presentDays > 0 ? ((stats.lateDays / stats.presentDays) * 100).toFixed(1) : 0}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">متوسط ساعات العمل اليومية:</span>
                <span className="text-sm font-bold text-primary">
                  {stats.averageWorkHours.toFixed(1)} ساعة
                </span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm font-medium">الفرق عن المتوقع:</span>
                <span className={`text-sm font-bold ${stats.totalWorkHours >= stats.expectedWorkHours ? 'text-green-600' : 'text-red-600'}`}>
                  {stats.totalWorkHours >= stats.expectedWorkHours ? '+' : ''}
                  {(stats.totalWorkHours - stats.expectedWorkHours).toFixed(1)} ساعة
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">إجمالي الوقت الإضافي:</span>
                <span className="text-sm font-bold text-blue-600">
                  {stats.totalOvertimeHours.toFixed(1)} ساعة
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">الانصراف المبكر:</span>
                <span className="text-sm font-bold text-yellow-600">
                  {stats.earlyCheckoutDays} يوم
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
