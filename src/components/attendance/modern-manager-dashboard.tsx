'use client';

import { useState, useMemo } from 'react';
import { Attendance, User, LeaveRequest, Holiday } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { format, startOfMonth, subDays, eachDayOfInterval } from 'date-fns';
import { ar } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  Clock, 
  TrendingUp, 
  Calendar as CalendarIcon,
  CheckCircle2,
  Timer,
  Search,
  Building,
  Home,
  UserCheck,
  UserX,
  Coffee,
  BarChart3,
  Bell,
  Settings,
  Check,
  X,
  FileText,
  Sparkles,
  Wallet,
  MapPin
} from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useSupabaseQuery } from '@/hooks/supabase';
import { cn } from '@/lib/utils';
import { calculateTeamStats } from '@/lib/attendance-utils';

// Import all components from old dashboard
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

// Modern enhanced components
import ModernTeamOverview from '@/components/attendance/modern-team-overview';
import ModernAnalyticsDashboard from '@/components/attendance/modern-analytics-dashboard';
import ModernLeaveApproval from '@/components/attendance/modern-leave-approval';

interface Props {
  currentUser: User;
  attendanceRecords: Attendance[];
  todayAttendance: Attendance | null;
  onRefetch: () => void;
}

// Stat card component
function StatCard({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  color, 
  onClick
}: { 
  title: string; 
  value: number | string; 
  subtitle: string; 
  icon: any; 
  color: string;
  onClick?: () => void;
}) {
  const colorClasses: Record<string, string> = {
    green: 'from-emerald-500 to-green-600',
    blue: 'from-blue-500 to-indigo-600',
    orange: 'from-orange-500 to-amber-600',
    red: 'from-red-500 to-rose-600',
    purple: 'from-purple-500 to-violet-600',
    cyan: 'from-cyan-500 to-teal-600',
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      onClick={onClick}
      className={cn(
        "relative overflow-hidden rounded-2xl p-4 text-white cursor-pointer transition-shadow hover:shadow-lg",
        `bg-gradient-to-br ${colorClasses[color]}`
      )}
    >
      <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
      <Icon className="w-6 h-6 mb-2 opacity-80" />
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm opacity-80">{title}</p>
      {subtitle && <p className="text-xs opacity-60 mt-0.5">{subtitle}</p>}
    </motion.div>
  );
}

// Employee status card
function EmployeeStatusCard({ 
  user, 
  attendance, 
  onClick 
}: { 
  user: User; 
  attendance?: Attendance; 
  onClick?: () => void;
}) {
  const getStatus = () => {
    if (!attendance) return { label: 'غائب', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: UserX };
    if (attendance.check_out) return { label: 'انصرف', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400', icon: Coffee };
    if (attendance.is_late) return { label: 'متأخر', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', icon: Timer };
    return { label: 'حاضر', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', icon: UserCheck };
  };

  const status = getStatus();
  const StatusIcon = status.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      onClick={onClick}
      className="flex items-center gap-3 p-3 rounded-xl bg-card border cursor-pointer hover:shadow-md transition-all"
    >
      <Avatar className="w-10 h-10">
        <AvatarImage src={user.photo_url || undefined} />
        <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-sm">
          {user.name?.charAt(0)}
        </AvatarFallback>
      </Avatar>
      
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate">{user.name}</p>
        <p className="text-xs text-muted-foreground truncate">{user.job_title || 'موظف'}</p>
      </div>

      <div className="text-left">
        <Badge className={cn("text-xs", status.color)}>
          <StatusIcon className="w-3 h-3 ml-1" />
          {status.label}
        </Badge>
        {attendance?.check_in && (
          <p className="text-xs text-muted-foreground mt-1">
            {attendance.check_in.slice(0, 5)}
          </p>
        )}
      </div>
    </motion.div>
  );
}

// Leave request card
function LeaveRequestCard({ 
  request, 
  user, 
  onApprove, 
  onReject 
}: { 
  request: LeaveRequest; 
  user?: User; 
  onApprove: () => void;
  onReject: () => void;
}) {
  const typeEmoji: Record<string, string> = {
    vacation: '🏖️',
    sick: '🏥',
    personal: '👤',
    emergency: '🚨',
  };

  const typeLabels: Record<string, string> = {
    vacation: 'سنوية',
    sick: 'مرضية',
    personal: 'شخصية',
    emergency: 'طارئة',
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="p-4 rounded-xl border bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800"
    >
      <div className="flex items-start gap-3">
        <Avatar className="w-10 h-10">
          <AvatarImage src={user?.photo_url || undefined} />
          <AvatarFallback>{user?.name?.charAt(0)}</AvatarFallback>
        </Avatar>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <p className="font-medium">{user?.name}</p>
            <Badge variant="outline" className="text-xs">
              {typeEmoji[request.type] || '📅'} {typeLabels[request.type] || request.type}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {format(new Date(request.start_date), 'd MMM', { locale: ar })} - {format(new Date(request.end_date), 'd MMM yyyy', { locale: ar })}
          </p>
          {request.reason && (
            <p className="text-sm mt-1 text-muted-foreground line-clamp-2">{request.reason}</p>
          )}
        </div>

        <div className="flex gap-1">
          <Button
            size="icon"
            variant="ghost"
            onClick={(e) => { e.stopPropagation(); onApprove(); }}
            className="h-8 w-8 rounded-full text-emerald-600 hover:bg-emerald-100 dark:hover:bg-emerald-900/30"
          >
            <Check className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={(e) => { e.stopPropagation(); onReject(); }}
            className="h-8 w-8 rounded-full text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

export default function ModernManagerDashboard({ 
  currentUser, 
  attendanceRecords, 
  todayAttendance, 
  onRefetch 
}: Props) {
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userDetailOpen, setUserDetailOpen] = useState(false);
  const [filters, setFilters] = useState<AttendanceFilters>(defaultFilters);
  const [selectedCalendarUser, setSelectedCalendarUser] = useState<string>('all');
  
  const { toast } = useToast();
  const supabase = createBrowserClient();

  // Fetch data
  const { data: users } = useSupabaseQuery<User>({
    table: 'users',
    select: '*',
    filter: { active: true },
    realtime: true,
  });

  const { data: leaveRequests } = useSupabaseQuery<LeaveRequest>({
    table: 'leave_requests',
    select: '*, user:users!leave_requests_user_id_fkey(id, name, photo_url, job_title)',
    realtime: true,
  });

  const { data: holidays } = useSupabaseQuery<Holiday>({
    table: 'holidays',
    select: '*',
    realtime: true,
  });

  // Calculate stats
  const today = format(new Date(), 'yyyy-MM-dd');
  const todayRecords = attendanceRecords.filter(r => r.date === today);
  const teamStats = calculateTeamStats(attendanceRecords);
  
  const stats = useMemo(() => ({
    total: users?.length || 0,
    present: todayRecords.filter(r => r.check_in && !r.check_out).length,
    checkedOut: todayRecords.filter(r => r.check_out).length,
    absent: (users?.length || 0) - todayRecords.length,
    late: todayRecords.filter(r => r.is_late).length,
    remote: todayRecords.filter(r => r.work_location === 'remote').length,
    onsite: todayRecords.filter(r => r.work_location === 'office').length,
  }), [users, todayRecords]);

  const pendingLeaves = leaveRequests?.filter(r => r.status === 'pending') || [];

  // Filter records
  const filteredRecords = useMemo(() => {
    return attendanceRecords.filter(record => {
      if (filters.search) {
        const user = users?.find(u => u.id === record.user_id);
        const searchLower = filters.search.toLowerCase();
        if (!user?.name?.toLowerCase().includes(searchLower) && 
            !user?.email?.toLowerCase().includes(searchLower)) return false;
      }
      if (filters.dateRange.from) {
        const recordDate = new Date(record.date);
        if (recordDate < filters.dateRange.from) return false;
        if (filters.dateRange.to && recordDate > filters.dateRange.to) return false;
      }
      if (filters.status.length > 0) {
        const status = record.is_late ? 'late' : record.status;
        if (!filters.status.includes(status)) return false;
      }
      if (filters.workLocation.length > 0 && record.work_location) {
        if (!filters.workLocation.includes(record.work_location)) return false;
      }
      if (filters.users.length > 0 && !filters.users.includes(record.user_id)) return false;
      if (filters.isLate === true && !record.is_late) return false;
      if (filters.hasOvertime === true && (!record.overtime_minutes || record.overtime_minutes <= 0)) return false;
      return true;
    });
  }, [attendanceRecords, filters, users]);

  // Active filters count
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

  // Filter users by search
  const filteredUsers = useMemo(() => {
    if (!users) return [];
    if (!searchQuery) return users;
    return users.filter(u => 
      u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [users, searchQuery]);

  // Handle leave action
  const handleLeaveAction = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const { error } = await supabase
        .from('leave_requests')
        .update({ status, reviewed_by: currentUser.id, reviewed_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      toast({ title: status === 'approved' ? 'تمت الموافقة ✅' : 'تم الرفض ❌' });
      onRefetch();
    } catch (error: any) {
      toast({ title: 'خطأ', description: error.message, variant: 'destructive' });
    }
  };

  // Tab configuration - ALL TABS from old dashboard
  const tabs = [
    { id: 'overview', label: 'نظرة عامة', icon: Users },
    { id: 'employees', label: 'الموظفين', icon: UserCheck },
    { id: 'calendar', label: 'التقويم', icon: CalendarIcon },
    { id: 'analytics', label: 'التحليلات', icon: BarChart3 },
    { id: 'charts', label: 'المخططات', icon: TrendingUp },
    { id: 'attendance', label: 'الحضور', icon: Clock },
    { id: 'leaves', label: 'الإجازات', icon: CalendarIcon, badge: pendingLeaves.length },
    { id: 'holidays', label: 'العطلات', icon: CalendarIcon },
    { id: 'shifts', label: 'المناوبات', icon: Clock },
    { id: 'settings', label: 'الإعدادات', icon: Settings },
    { id: 'payroll', label: 'الرواتب', icon: Wallet },
  ];

  return (
    <div className="min-h-screen pb-6 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between flex-wrap gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold">مرحباً، {currentUser.name?.split(' ')[0]} 👋</h1>
          <p className="text-muted-foreground">
            {format(new Date(), 'EEEE، d MMMM yyyy', { locale: ar })}
          </p>
        </div>
        
        {pendingLeaves.length > 0 && (
          <Badge 
            className="bg-amber-500 text-white animate-pulse cursor-pointer"
            onClick={() => setActiveTab('leaves')}
          >
            <Bell className="w-4 h-4 ml-1" />
            {pendingLeaves.length} طلب إجازة جديد
          </Badge>
        )}
      </motion.div>

      {/* Quick Stats */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3"
      >
        <StatCard title="حاضر الآن" value={stats.present} subtitle="في العمل" icon={UserCheck} color="green" onClick={() => setActiveTab('employees')} />
        <StatCard title="انصرف" value={stats.checkedOut} subtitle="اليوم" icon={Coffee} color="blue" onClick={() => setActiveTab('employees')} />
        <StatCard title="متأخر" value={stats.late} subtitle="اليوم" icon={Timer} color="orange" onClick={() => setActiveTab('attendance')} />
        <StatCard title="غائب" value={stats.absent} subtitle="موظف" icon={UserX} color="red" onClick={() => setActiveTab('attendance')} />
        <StatCard title="عن بُعد" value={stats.remote} subtitle="يعمل من المنزل" icon={Home} color="purple" onClick={() => setActiveTab('employees')} />
        <StatCard title="بالمكتب" value={stats.onsite} subtitle="حضوري" icon={Building} color="cyan" onClick={() => setActiveTab('employees')} />
      </motion.div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="w-full h-auto p-1 bg-muted/50 rounded-xl overflow-x-auto flex-nowrap justify-start gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="rounded-lg data-[state=active]:bg-background whitespace-nowrap relative px-3 py-2"
              >
                <Icon className="w-4 h-4 ml-1.5" />
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.badge && tab.badge > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <ModernTeamOverview
            users={users || []}
            attendanceRecords={filteredRecords}
            todayRecords={todayRecords}
            teamStats={teamStats}
          />
        </TabsContent>

        {/* Employees Tab */}
        <TabsContent value="employees" className="space-y-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="ابحث عن موظف..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10 rounded-xl h-12"
            />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <AnimatePresence>
              {filteredUsers.map((user, index) => {
                const userAttendance = todayRecords.find(r => r.user_id === user.id);
                return (
                  <motion.div
                    key={user.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <EmployeeStatusCard
                      user={user}
                      attendance={userAttendance}
                      onClick={() => {
                        setSelectedUser(user);
                        setUserDetailOpen(true);
                      }}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </TabsContent>

        {/* Calendar Tab */}
        <TabsContent value="calendar" className="space-y-4">
          <AttendanceCalendar
            attendanceRecords={filteredRecords}
            users={users || []}
            holidays={holidays || []}
            selectedUserId={selectedCalendarUser === 'all' ? undefined : selectedCalendarUser}
            onUserChange={(userId) => setSelectedCalendarUser(userId)}
          />
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-4">
          <ModernAnalyticsDashboard
            attendanceRecords={filteredRecords}
            users={users || []}
            teamStats={teamStats}
          />
        </TabsContent>

        {/* Charts Tab */}
        <TabsContent value="charts" className="space-y-4">
          <AdvancedCharts
            attendanceRecords={filteredRecords}
            users={users || []}
          />
        </TabsContent>

        {/* Attendance Tab */}
        <TabsContent value="attendance" className="space-y-4">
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

        {/* Leaves Tab */}
        <TabsContent value="leaves" className="space-y-4">
          <ModernLeaveApproval
            currentUser={currentUser}
            leaveRequests={leaveRequests || []}
            onRefetch={onRefetch}
          />
        </TabsContent>

        {/* Holidays Tab */}
        <TabsContent value="holidays" className="space-y-4">
          <HolidayManagement
            currentUser={currentUser}
            holidays={holidays || []}
            onRefetch={onRefetch}
          />
        </TabsContent>

        {/* Shifts Tab */}
        <TabsContent value="shifts" className="space-y-4">
          <ShiftManagement
            currentUser={currentUser}
            users={users || []}
            onRefetch={onRefetch}
          />
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-4">
          <AttendanceSettingsComponent currentUser={currentUser} />
        </TabsContent>

        {/* Payroll Tab */}
        <TabsContent value="payroll" className="space-y-4">
          <PayrollExport
            attendanceRecords={attendanceRecords}
            users={users || []}
          />
        </TabsContent>
      </Tabs>

      {/* User Detail Dialog */}
      <Dialog open={userDetailOpen} onOpenChange={setUserDetailOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          {selectedUser && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={selectedUser.photo_url || undefined} />
                    <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                      {selectedUser.name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <DialogTitle>{selectedUser.name}</DialogTitle>
                    <p className="text-sm text-muted-foreground">{selectedUser.job_title || 'موظف'}</p>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30">
                    <p className="text-xl font-bold text-emerald-600">
                      {attendanceRecords.filter(r => 
                        r.user_id === selectedUser.id && 
                        r.date >= format(startOfMonth(new Date()), 'yyyy-MM-dd') &&
                        !r.is_late
                      ).length}
                    </p>
                    <p className="text-xs text-muted-foreground">حضور منتظم</p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30">
                    <p className="text-xl font-bold text-amber-600">
                      {attendanceRecords.filter(r => 
                        r.user_id === selectedUser.id && 
                        r.date >= format(startOfMonth(new Date()), 'yyyy-MM-dd') &&
                        r.is_late
                      ).length}
                    </p>
                    <p className="text-xs text-muted-foreground">تأخير</p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30">
                    <p className="text-xl font-bold text-blue-600">
                      {attendanceRecords.filter(r => 
                        r.user_id === selectedUser.id && 
                        r.date >= format(startOfMonth(new Date()), 'yyyy-MM-dd')
                      ).length}
                    </p>
                    <p className="text-xs text-muted-foreground">أيام العمل</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium mb-2">آخر الحضور</p>
                  <ScrollArea className="h-40">
                    <div className="space-y-2">
                      {attendanceRecords
                        .filter(r => r.user_id === selectedUser.id)
                        .slice(0, 7)
                        .map((record) => (
                          <div
                            key={record.id}
                            className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                          >
                            <span className="text-sm">
                              {format(new Date(record.date), 'EEEE d MMM', { locale: ar })}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                {record.check_in?.slice(0, 5)} - {record.check_out?.slice(0, 5) || '--:--'}
                              </span>
                              {record.is_late && (
                                <Badge variant="outline" className="text-amber-600 text-xs">
                                  متأخر
                                </Badge>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  </ScrollArea>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
