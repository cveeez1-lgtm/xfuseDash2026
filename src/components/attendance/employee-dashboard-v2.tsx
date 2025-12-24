'use client';

import { useState, useEffect } from 'react';
import { Attendance, User, LeaveRequest, AttendanceSettings } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format, differenceInDays, isBefore, startOfMonth, endOfMonth } from 'date-fns';
import { ar } from 'date-fns/locale';
import { 
  Calendar as CalendarIcon, 
  Plus,
  History,
  ChartBar,
  FileText,
  ChevronDown,
  Briefcase,
  Clock
} from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useSupabaseQuery } from '@/hooks/supabase';
import { cn } from '@/lib/utils';

// Import new components
import AttendanceHero from './attendance-hero';
import AttendanceStats from './attendance-stats';
import AttendanceHistory from './attendance-history';

interface Props {
  currentUser: User;
  attendanceRecords: Attendance[];
  todayAttendance: Attendance | null;
  onRefetch: () => void;
}

export default function EmployeeDashboardV2({ 
  currentUser, 
  attendanceRecords, 
  todayAttendance, 
  onRefetch 
}: Props) {
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<'sick' | 'vacation' | 'personal' | 'emergency'>('vacation');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveStartDate, setLeaveStartDate] = useState<Date>();
  const [leaveEndDate, setLeaveEndDate] = useState<Date>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attendanceSettings, setAttendanceSettings] = useState<AttendanceSettings | null>(null);
  const [activeSection, setActiveSection] = useState<'stats' | 'history' | 'leaves'>('stats');
  const { toast } = useToast();
  const supabase = createBrowserClient();

  // Load attendance settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('attendance_settings')
          .select('*')
          .limit(1)
          .single();

        if (error) throw error;
        if (data) {
          setAttendanceSettings({
            ...data,
            work_days: Array.isArray(data.work_days) ? data.work_days : JSON.parse(data.work_days),
          });
        }
      } catch (error) {
        console.error('Error loading settings:', error);
      }
    };
    loadSettings();
  }, []);

  const { data: leaveRequests } = useSupabaseQuery<LeaveRequest>({
    table: 'leave_requests',
    select: '*',
    filter: { user_id: currentUser.id },
    realtime: true,
    enabled: !!currentUser?.id,
  });

  // Leave request validation
  const validateLeaveRequest = (): boolean => {
    if (!leaveStartDate || !leaveEndDate) {
      toast({
        title: 'خطأ',
        description: 'يرجى اختيار تاريخ البداية والنهاية',
        variant: 'destructive',
      });
      return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (isBefore(leaveStartDate, today)) {
      toast({
        title: 'خطأ',
        description: 'لا يمكن طلب إجازة بتاريخ سابق',
        variant: 'destructive',
      });
      return false;
    }

    if (isBefore(leaveEndDate, leaveStartDate)) {
      toast({
        title: 'خطأ',
        description: 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية',
        variant: 'destructive',
      });
      return false;
    }

    const requestedDays = differenceInDays(leaveEndDate, leaveStartDate) + 1;

    if (leaveType === 'vacation') {
      const availableBalance = currentUser.vacation_balance || 21;
      if (requestedDays > availableBalance) {
        toast({
          title: 'رصيد غير كافي',
          description: `رصيدك المتاح ${availableBalance} يوم، وأنت تطلب ${requestedDays} يوم`,
          variant: 'destructive',
        });
        return false;
      }
    }

    return true;
  };

  const handleLeaveRequest = async () => {
    if (!validateLeaveRequest()) return;

    setIsSubmitting(true);
    try {
      if (!leaveStartDate || !leaveEndDate) return;

      const { error } = await supabase
        .from('leave_requests')
        .insert({
          user_id: currentUser.id,
          start_date: format(leaveStartDate, 'yyyy-MM-dd'),
          end_date: format(leaveEndDate, 'yyyy-MM-dd'),
          type: leaveType,
          reason: leaveReason,
          status: 'pending',
        });

      if (error) throw error;

      toast({
        title: 'تم إرسال الطلب',
        description: 'تم إرسال طلب الإجازة بنجاح',
      });

      setLeaveDialogOpen(false);
      setLeaveReason('');
      setLeaveStartDate(undefined);
      setLeaveEndDate(undefined);
      onRefetch();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل إرسال طلب الإجازة',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const pendingLeaves = leaveRequests?.filter(l => l.status === 'pending') || [];

  const sectionButtons = [
    { id: 'stats', label: 'الإحصائيات', icon: ChartBar },
    { id: 'history', label: 'السجل', icon: History },
    { id: 'leaves', label: 'الإجازات', icon: CalendarIcon, badge: pendingLeaves.length },
  ];

  return (
    <div className="space-y-6 pb-20">
      {/* Hero Section - Always visible */}
      <AttendanceHero
        currentUser={currentUser}
        todayAttendance={todayAttendance}
        settings={attendanceSettings}
        onRefetch={onRefetch}
      />

      {/* Section Navigation */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 hide-scrollbar">
        {sectionButtons.map((section) => {
          const Icon = section.icon;
          const isActive = activeSection === section.id;
          return (
            <Button
              key={section.id}
              variant={isActive ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveSection(section.id as any)}
              className={cn(
                "flex-shrink-0 gap-2 rounded-full transition-all",
                isActive && "shadow-md"
              )}
            >
              <Icon className="w-4 h-4" />
              {section.label}
              {section.badge && section.badge > 0 && (
                <Badge variant="secondary" className="text-xs px-1.5 py-0">
                  {section.badge}
                </Badge>
              )}
            </Button>
          );
        })}
      </div>

      {/* Stats Section */}
      {activeSection === 'stats' && (
        <AttendanceStats
          currentUser={currentUser}
          attendanceRecords={attendanceRecords}
          settings={attendanceSettings}
        />
      )}

      {/* History Section */}
      {activeSection === 'history' && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <History className="w-4 h-4" />
              سجل الحضور
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <AttendanceHistory 
              currentUser={currentUser}
              attendanceRecords={attendanceRecords.filter(r => r.user_id === currentUser.id)} 
            />
          </CardContent>
        </Card>
      )}

      {/* Leaves Section */}
      {activeSection === 'leaves' && (
        <div className="space-y-4">
          {/* New Leave Request Button */}
          <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full rounded-2xl h-12 text-base">
                <Plus className="w-5 h-5 ml-2" />
                طلب إجازة جديدة
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md rounded-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>طلب إجازة</DialogTitle>
                <DialogDescription>
                  اختر نوع الإجازة والتواريخ
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 py-4">
                <div>
                  <Label className="text-sm font-medium">نوع الإجازة</Label>
                  <Select value={leaveType} onValueChange={(v: any) => setLeaveType(v)}>
                    <SelectTrigger className="mt-2 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="vacation">🏖️ سنوية</SelectItem>
                      <SelectItem value="sick">🏥 مرضية</SelectItem>
                      <SelectItem value="personal">👤 شخصية</SelectItem>
                      <SelectItem value="emergency">🚨 طارئة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">من تاريخ</Label>
                    <div className="mt-2">
                      <Calendar
                        mode="single"
                        selected={leaveStartDate}
                        onSelect={setLeaveStartDate}
                        locale={ar}
                        className="rounded-xl border"
                        disabled={(date) => isBefore(date, new Date())}
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-medium">إلى تاريخ</Label>
                    <div className="mt-2">
                      <Calendar
                        mode="single"
                        selected={leaveEndDate}
                        onSelect={setLeaveEndDate}
                        locale={ar}
                        className="rounded-xl border"
                        disabled={(date) => leaveStartDate ? isBefore(date, leaveStartDate) : isBefore(date, new Date())}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium">السبب (اختياري)</Label>
                  <Textarea
                    value={leaveReason}
                    onChange={(e) => setLeaveReason(e.target.value)}
                    placeholder="اكتب سبب الإجازة..."
                    className="mt-2 rounded-xl"
                    rows={3}
                  />
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setLeaveDialogOpen(false)} className="rounded-xl">
                  إلغاء
                </Button>
                <Button onClick={handleLeaveRequest} disabled={isSubmitting} className="rounded-xl">
                  {isSubmitting ? 'جاري الإرسال...' : 'إرسال الطلب'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Leave Balances */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border-blue-200 dark:border-blue-800">
              <CardContent className="p-4 text-center">
                <Briefcase className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                <p className="text-3xl font-bold text-blue-600">
                  {currentUser.vacation_balance ?? 21}
                </p>
                <p className="text-sm text-muted-foreground">إجازة سنوية</p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 border-emerald-200 dark:border-emerald-800">
              <CardContent className="p-4 text-center">
                <Clock className="w-8 h-8 mx-auto mb-2 text-emerald-600" />
                <p className="text-3xl font-bold text-emerald-600">
                  {currentUser.sick_leave_balance ?? 14}
                </p>
                <p className="text-sm text-muted-foreground">إجازة مرضية</p>
              </CardContent>
            </Card>
          </div>

          {/* Pending Requests */}
          {pendingLeaves.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  طلبات قيد المراجعة
                  <Badge variant="secondary">{pendingLeaves.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {pendingLeaves.map((leave) => (
                  <div 
                    key={leave.id} 
                    className="flex justify-between items-center p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800"
                  >
                    <div>
                      <p className="font-medium text-sm">
                        {leave.type === 'vacation' ? '🏖️ سنوية' : 
                         leave.type === 'sick' ? '🏥 مرضية' :
                         leave.type === 'personal' ? '👤 شخصية' : '🚨 طارئة'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(leave.start_date), 'dd MMM', { locale: ar })} - {format(new Date(leave.end_date), 'dd MMM', { locale: ar })}
                      </p>
                    </div>
                    <Badge variant="outline" className="bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700">
                      قيد المراجعة
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Leave History */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <History className="w-4 h-4" />
                سجل الإجازات
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[200px]">
                {leaveRequests && leaveRequests.filter(l => l.status !== 'pending').length > 0 ? (
                  <div className="space-y-2">
                    {leaveRequests
                      .filter(l => l.status !== 'pending')
                      .map((leave) => (
                        <div 
                          key={leave.id} 
                          className="flex justify-between items-center p-3 rounded-xl border"
                        >
                          <div>
                            <p className="font-medium text-sm">
                              {leave.type === 'vacation' ? '🏖️ سنوية' : 
                               leave.type === 'sick' ? '🏥 مرضية' :
                               leave.type === 'personal' ? '👤 شخصية' : '🚨 طارئة'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(leave.start_date), 'dd/MM/yyyy')} - {format(new Date(leave.end_date), 'dd/MM/yyyy')}
                            </p>
                          </div>
                          <Badge variant={leave.status === 'approved' ? 'default' : 'destructive'}>
                            {leave.status === 'approved' ? '✅ موافق' : '❌ مرفوض'}
                          </Badge>
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    <CalendarIcon className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>لا توجد إجازات سابقة</p>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
