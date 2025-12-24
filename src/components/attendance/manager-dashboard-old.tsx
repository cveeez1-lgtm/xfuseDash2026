'use client';

import { useState } from 'react';
import { Attendance, User, LeaveRequest, Holiday, AttendanceAdjustment } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { ar } from 'date-fns/locale';
import { 
  Users, 
  Clock, 
  AlertTriangle, 
  TrendingUp, 
  MapPin, 
  Download, 
  Calendar as CalendarIcon,
  Edit,
  CheckCircle,
  XCircle,
  FileText,
  PlusCircle,
  BarChart3
} from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useSupabaseQuery, useSupabaseMutation } from '@/hooks/supabase';
import { 
  calculateTeamStats,
  generatePayrollExport,
  getStatusLabel,
  getStatusColor,
  getWorkLocationLabel,
  getLeaveTypeLabel,
  formatDuration,
  intervalToHours
} from '@/lib/attendance-utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import TeamOverview from '@/components/attendance/team-overview';
import AnalyticsDashboard from '@/components/attendance/analytics-dashboard';
import AttendanceManagement from '@/components/attendance/attendance-management';
import LeaveApproval from '@/components/attendance/leave-approval';
import PayrollExport from '@/components/attendance/payroll-export';
import HolidayManagement from '@/components/attendance/holiday-management';
import ShiftManagement from '@/components/attendance/shift-management';
import AttendanceSettingsComponent from '@/components/attendance/attendance-settings';
import AttendanceCalendar from '@/components/attendance/attendance-calendar';
import AdvancedCharts from '@/components/attendance/advanced-charts';
import AdvancedFilters, { AttendanceFilters, defaultFilters } from '@/components/attendance/advanced-filters';
import MultiFormatExport from '@/components/attendance/multi-format-export';

interface Props {
  currentUser: User;
  attendanceRecords: Attendance[];
  todayAttendance: Attendance | null;
  onRefetch: () => void;
}

export default function ManagerDashboard({ currentUser, attendanceRecords, todayAttendance, onRefetch }: Props) {
  const [selectedTab, setSelectedTab] = useState('overview');
  const [filters, setFilters] = useState<AttendanceFilters>(defaultFilters);
  const [selectedCalendarUser, setSelectedCalendarUser] = useState<string>('all');
  const { toast } = useToast();
  const supabase = createBrowserClient();

  const { data: users } = useSupabaseQuery<User>({
    table: 'users',
    select: '*',
    filter: { active: true },
    realtime: true,
  });

  const { data: leaveRequests } = useSupabaseQuery<LeaveRequest>({
    table: 'leave_requests',
    select: '*, user:users!leave_requests_user_id_fkey(id, name, photo_url), reviewer:users!leave_requests_reviewed_by_fkey(id, name)',
    realtime: true,
  });

  const { data: holidays } = useSupabaseQuery<Holiday>({
    table: 'holidays',
    select: '*',
    realtime: true,
  });

  const teamStats = calculateTeamStats(attendanceRecords);

  const today = format(new Date(), 'yyyy-MM-dd');
  const todayRecords = attendanceRecords.filter(r => r.date === today);
  
  const checkedIn = todayRecords.filter(r => r.check_in && !r.check_out).length;
  const checkedOut = todayRecords.filter(r => r.check_out).length;
  const absent = (users?.length || 0) - todayRecords.length;
  const late = todayRecords.filter(r => r.is_late).length;
  const remote = todayRecords.filter(r => r.work_location === 'remote').length;
  const onLeave = todayRecords.filter(r => r.status === 'leave').length;

  const pendingLeaveRequests = leaveRequests?.filter(r => r.status === 'pending') || [];

  // تطبيق الفلاتر على السجلات
  const filteredRecords = attendanceRecords.filter(record => {
    // فلتر البحث
    if (filters.search) {
      const user = users?.find(u => u.id === record.user_id);
      const searchLower = filters.search.toLowerCase();
      const matchName = user?.name?.toLowerCase().includes(searchLower);
      const matchEmail = user?.email?.toLowerCase().includes(searchLower);
      if (!matchName && !matchEmail) return false;
    }

    // فلتر التاريخ
    if (filters.dateRange.from) {
      const recordDate = new Date(record.date);
      if (recordDate < filters.dateRange.from) return false;
      if (filters.dateRange.to && recordDate > filters.dateRange.to) return false;
    }

    // فلتر الحالة
    if (filters.status.length > 0) {
      const isLate = record.is_late;
      const status = isLate ? 'late' : record.status;
      if (!filters.status.includes(status)) return false;
    }

    // فلتر الموقع
    if (filters.workLocation.length > 0 && record.work_location) {
      if (!filters.workLocation.includes(record.work_location)) return false;
    }

    // فلتر الموظفين
    if (filters.users.length > 0) {
      if (!filters.users.includes(record.user_id)) return false;
    }

    // فلتر التأخير
    if (filters.isLate === true && !record.is_late) return false;

    // فلتر الوقت الإضافي
    if (filters.hasOvertime === true && (!record.overtime_minutes || record.overtime_minutes <= 0)) return false;

    return true;
  });

  // حساب عدد الفلاتر النشطة
  const activeFiltersCount = [
    filters.search,
    filters.dateRange.from,
    filters.status.length > 0,
    filters.workLocation.length > 0,
    filters.departments.length > 0,
    filters.users.length > 0,
    filters.isLate,
    filters.hasOvertime,
  ].filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">حاضر الآن</CardTitle>
            <Users className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{checkedIn}</div>
            <p className="text-xs text-muted-foreground">موظف في العمل</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">انصرف</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{checkedOut}</div>
            <p className="text-xs text-muted-foreground">موظف</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">متأخر</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{late}</div>
            <p className="text-xs text-muted-foreground">موظف</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">غائب</CardTitle>
            <Users className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{absent}</div>
            <p className="text-xs text-muted-foreground">موظف</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">عن بُعد</CardTitle>
            <MapPin className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{remote}</div>
            <p className="text-xs text-muted-foreground">موظف</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">في إجازة</CardTitle>
            <CalendarIcon className="h-4 w-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-indigo-600">{onLeave}</div>
            <p className="text-xs text-muted-foreground">موظف</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList className="grid w-full grid-cols-4 md:grid-cols-5 lg:grid-cols-10 h-auto gap-1 p-1">
          <TabsTrigger value="overview" className="text-xs md:text-sm">
            <Users className="h-4 w-4 md:ml-2" />
            <span className="hidden md:inline">نظرة عامة</span>
          </TabsTrigger>
          <TabsTrigger value="calendar" className="text-xs md:text-sm">
            <CalendarIcon className="h-4 w-4 md:ml-2" />
            <span className="hidden md:inline">التقويم</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="text-xs md:text-sm">
            <BarChart3 className="h-4 w-4 md:ml-2" />
            <span className="hidden md:inline">التحليلات</span>
          </TabsTrigger>
          <TabsTrigger value="charts" className="text-xs md:text-sm">
            <TrendingUp className="h-4 w-4 md:ml-2" />
            <span className="hidden md:inline">المخططات</span>
          </TabsTrigger>
          <TabsTrigger value="attendance" className="text-xs md:text-sm">
            <Clock className="h-4 w-4 md:ml-2" />
            <span className="hidden md:inline">الحضور</span>
          </TabsTrigger>
          <TabsTrigger value="leaves" className="text-xs md:text-sm relative">
            <CalendarIcon className="h-4 w-4 md:ml-2" />
            <span className="hidden md:inline">الإجازات</span>
            {pendingLeaveRequests.length > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-[10px]" variant="destructive">
                {pendingLeaveRequests.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="holidays" className="text-xs md:text-sm">
            <CalendarIcon className="h-4 w-4 md:ml-2" />
            <span className="hidden md:inline">العطلات</span>
          </TabsTrigger>
          <TabsTrigger value="shifts" className="text-xs md:text-sm">
            <Clock className="h-4 w-4 md:ml-2" />
            <span className="hidden md:inline">المناوبات</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="text-xs md:text-sm">
            <Edit className="h-4 w-4 md:ml-2" />
            <span className="hidden md:inline">الإعدادات</span>
          </TabsTrigger>
          <TabsTrigger value="payroll" className="text-xs md:text-sm">
            <FileText className="h-4 w-4 md:ml-2" />
            <span className="hidden md:inline">الرواتب</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <TeamOverview
            users={users || []}
            attendanceRecords={filteredRecords}
            todayRecords={todayRecords}
            teamStats={teamStats}
          />
        </TabsContent>

        {/* تبويب التقويم الجديد */}
        <TabsContent value="calendar" className="space-y-4">
          <AttendanceCalendar
            attendanceRecords={filteredRecords}
            users={users || []}
            holidays={holidays || []}
            selectedUserId={selectedCalendarUser === 'all' ? undefined : selectedCalendarUser}
            onUserChange={(userId) => setSelectedCalendarUser(userId)}
          />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <AnalyticsDashboard
            attendanceRecords={filteredRecords}
            users={users || []}
            teamStats={teamStats}
          />
        </TabsContent>

        {/* تبويب المخططات المتقدمة الجديد */}
        <TabsContent value="charts" className="space-y-4">
          <AdvancedCharts
            attendanceRecords={filteredRecords}
            users={users || []}
          />
        </TabsContent>

        <TabsContent value="attendance" className="space-y-4">
          {/* الفلاتر المتقدمة */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <AdvancedFilters
              users={users || []}
              filters={filters}
              onFiltersChange={setFilters}
              onReset={() => setFilters(defaultFilters)}
              activeFiltersCount={activeFiltersCount}
            />
            <MultiFormatExport
              data={filteredRecords}
              users={users || []}
              filename={`attendance-report-${format(new Date(), 'yyyy-MM-dd')}`}
            />
          </div>
          
          <AttendanceManagement
            currentUser={currentUser}
            attendanceRecords={filteredRecords}
            users={users || []}
            onRefetch={onRefetch}
          />
        </TabsContent>

        <TabsContent value="leaves" className="space-y-4">
          <LeaveApproval
            currentUser={currentUser}
            leaveRequests={leaveRequests || []}
            onRefetch={onRefetch}
          />
        </TabsContent>

        <TabsContent value="holidays" className="space-y-4">
          <HolidayManagement
            currentUser={currentUser}
            holidays={holidays || []}
            onRefetch={onRefetch}
          />
        </TabsContent>

        <TabsContent value="shifts" className="space-y-4">
          <ShiftManagement
            currentUser={currentUser}
            users={users || []}
            onRefetch={onRefetch}
          />
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <AttendanceSettingsComponent currentUser={currentUser} />
        </TabsContent>

        <TabsContent value="payroll" className="space-y-4">
          <PayrollExport
            attendanceRecords={attendanceRecords}
            users={users || []}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
