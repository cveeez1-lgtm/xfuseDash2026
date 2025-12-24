'use client';

import { Attendance, User, TeamAttendanceStats } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { AlertTriangle, MapPin, Clock, CheckCircle } from 'lucide-react';
import { getStatusLabel, getStatusColor, getWorkLocationLabel } from '@/lib/attendance-utils';

interface Props {
  users: User[];
  attendanceRecords: Attendance[];
  todayRecords: Attendance[];
  teamStats: TeamAttendanceStats;
}

export default function TeamOverview({ users, attendanceRecords, todayRecords, teamStats }: Props) {
  const getUserStatus = (userId: string) => {
    const record = todayRecords.find(r => r.user_id === userId);
    if (!record) return { status: 'absent', label: 'غائب', color: 'text-red-600' };
    if (record.check_out) return { status: 'checked_out', label: 'انصرف', color: 'text-blue-600' };
    if (record.check_in) {
      if (record.is_late) return { status: 'late', label: 'متأخر', color: 'text-orange-600' };
      return { status: 'present', label: 'حاضر', color: 'text-green-600' };
    }
    return { status: 'unknown', label: '-', color: 'text-gray-600' };
  };

  return (
    <>
      {/* Team KPIs */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">معدل الالتزام</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {teamStats.punctuality_rate.toFixed(1)}%
            </div>
            <Progress value={teamStats.punctuality_rate} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">حضور في الوقت المحدد</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">معدل الغياب</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {teamStats.absence_rate.toFixed(1)}%
            </div>
            <Progress value={teamStats.absence_rate} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">أيام الغياب</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">العمل عن بُعد</CardTitle>
            <MapPin className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {teamStats.remote_work_rate.toFixed(1)}%
            </div>
            <Progress value={teamStats.remote_work_rate} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">من إجمالي أيام العمل</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">متوسط الوقت الإضافي</CardTitle>
            <Clock className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {teamStats.average_overtime_hours.toFixed(1)}
            </div>
            <p className="text-xs text-muted-foreground">ساعة / موظف</p>
          </CardContent>
        </Card>
      </div>

      {/* Who's In */}
      <Card>
        <CardHeader>
          <CardTitle>الموظفون الحاليون</CardTitle>
          <CardDescription>الحالة الحية لجميع أعضاء الفريق</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {users.map((user) => {
              const status = getUserStatus(user.id);
              const record = todayRecords.find(r => r.user_id === user.id);
              
              return (
                <div
                  key={user.id}
                  className="flex items-center justify-between rounded-lg border p-4 hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={user.photo_url || undefined} />
                      <AvatarFallback>
                        {user.name?.[0] || user.email[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{user.name || user.email}</p>
                      <p className="text-sm text-muted-foreground">{user.role}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {record?.check_in && (
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">حضور</p>
                        <p className="text-sm font-medium">
                          {format(new Date(record.check_in), 'hh:mm a', { locale: ar })}
                        </p>
                      </div>
                    )}

                    {record?.work_location && (
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        <span>{getWorkLocationLabel(record.work_location)}</span>
                      </div>
                    )}

                    <Badge className={status.color}>
                      {status.label}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Work Trends */}
      <Card>
        <CardHeader>
          <CardTitle>توزيع أماكن العمل</CardTitle>
          <CardDescription>نسب العمل من المكتب وعن بُعد وزيارات العملاء</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">المكتب</span>
                <span className="text-sm text-muted-foreground">
                  {teamStats.office_work_rate.toFixed(1)}%
                </span>
              </div>
              <Progress value={teamStats.office_work_rate} className="h-2" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">عن بُعد</span>
                <span className="text-sm text-muted-foreground">
                  {teamStats.remote_work_rate.toFixed(1)}%
                </span>
              </div>
              <Progress value={teamStats.remote_work_rate} className="h-2" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">زيارات عملاء</span>
                <span className="text-sm text-muted-foreground">
                  {teamStats.client_visit_rate.toFixed(1)}%
                </span>
              </div>
              <Progress value={teamStats.client_visit_rate} className="h-2" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Burnout Predictor */}
      {teamStats.employees_at_risk.length > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <CardTitle className="text-orange-900">تنبيه: موظفون معرضون للخطر</CardTitle>
            </div>
            <CardDescription className="text-orange-700">
              موظفون يحتاجون إلى متابعة خاصة
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {teamStats.employees_at_risk.map((emp) => (
                <div
                  key={emp.user_id}
                  className="flex items-center justify-between rounded-lg border border-orange-200 bg-white p-3"
                >
                  <div>
                    <p className="font-medium">{emp.user_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {emp.risk_type === 'excessive_overtime' && 'وقت إضافي مفرط'}
                      {emp.risk_type === 'working_off_days' && 'العمل في أيام العطلة'}
                      {emp.risk_type === 'frequent_absences' && 'غياب متكرر'}
                    </p>
                  </div>
                  <Badge variant="destructive">
                    {emp.metric_value}
                    {emp.risk_type === 'excessive_overtime' ? ' ساعة' : ' أيام'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
