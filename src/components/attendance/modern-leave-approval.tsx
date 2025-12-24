'use client';

import { useState, useMemo } from 'react';
import { LeaveRequest, User } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format, differenceInDays, parseISO, isWithinInterval, startOfMonth, endOfMonth } from 'date-fns';
import { ar } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import CountUp from 'react-countup';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { 
  CheckCircle2, 
  XCircle, 
  Clock,
  CalendarDays,
  User as UserIcon,
  FileText,
  Sparkles,
  AlertTriangle,
  CalendarCheck,
  CalendarX,
  Calendar,
  Palmtree,
  Baby,
  Heart,
  GraduationCap,
  Plane,
  MessageSquare,
  Send,
  RotateCcw,
  Filter
} from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { getLeaveTypeLabel } from '@/lib/attendance-utils';
import { cn } from '@/lib/utils';

interface Props {
  currentUser: User;
  leaveRequests: LeaveRequest[];
  onRefetch: () => void;
}

// Leave type icons mapping
const leaveTypeIcons: Record<string, any> = {
  annual: Palmtree,
  sick: Heart,
  unpaid: CalendarX,
  maternity: Baby,
  paternity: Baby,
  study: GraduationCap,
  emergency: AlertTriangle,
  travel: Plane,
};

// Leave type colors
const leaveTypeColors: Record<string, { bg: string; text: string; badge: string }> = {
  annual: { bg: 'bg-blue-50 dark:bg-blue-950/30', text: 'text-blue-600', badge: 'bg-blue-100 text-blue-700' },
  sick: { bg: 'bg-red-50 dark:bg-red-950/30', text: 'text-red-600', badge: 'bg-red-100 text-red-700' },
  unpaid: { bg: 'bg-gray-50 dark:bg-gray-950/30', text: 'text-gray-600', badge: 'bg-gray-100 text-gray-700' },
  maternity: { bg: 'bg-pink-50 dark:bg-pink-950/30', text: 'text-pink-600', badge: 'bg-pink-100 text-pink-700' },
  paternity: { bg: 'bg-cyan-50 dark:bg-cyan-950/30', text: 'text-cyan-600', badge: 'bg-cyan-100 text-cyan-700' },
  study: { bg: 'bg-purple-50 dark:bg-purple-950/30', text: 'text-purple-600', badge: 'bg-purple-100 text-purple-700' },
  emergency: { bg: 'bg-amber-50 dark:bg-amber-950/30', text: 'text-amber-600', badge: 'bg-amber-100 text-amber-700' },
  travel: { bg: 'bg-indigo-50 dark:bg-indigo-950/30', text: 'text-indigo-600', badge: 'bg-indigo-100 text-indigo-700' },
};

// Stat Card Component
function StatCard({ 
  title, 
  value, 
  icon: Icon, 
  color,
  total,
  showProgress = false
}: { 
  title: string; 
  value: number; 
  icon: any; 
  color: string;
  total?: number;
  showProgress?: boolean;
}) {
  const colorClasses: Record<string, { bg: string; text: string; progress: string }> = {
    amber: { bg: 'bg-amber-50 dark:bg-amber-950/30', text: 'text-amber-600', progress: '#F59E0B' },
    green: { bg: 'bg-emerald-50 dark:bg-emerald-950/30', text: 'text-emerald-600', progress: '#10B981' },
    red: { bg: 'bg-red-50 dark:bg-red-950/30', text: 'text-red-600', progress: '#EF4444' },
    blue: { bg: 'bg-blue-50 dark:bg-blue-950/30', text: 'text-blue-600', progress: '#3B82F6' },
  };
  
  const colors = colorClasses[color] || colorClasses.blue;
  const percentage = total && total > 0 ? (value / total) * 100 : 0;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("rounded-2xl p-4", colors.bg)}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className={cn("text-3xl font-bold mt-1", colors.text)}>
            <CountUp end={value} duration={1.5} />
          </p>
        </div>
        {showProgress && total ? (
          <div className="w-14 h-14">
            <CircularProgressbar
              value={percentage}
              text={`${Math.round(percentage)}%`}
              styles={buildStyles({
                textSize: '28px',
                pathColor: colors.progress,
                textColor: colors.progress,
                trailColor: '#E5E7EB',
              })}
            />
          </div>
        ) : (
          <div className={cn("p-2 rounded-xl", colors.bg)}>
            <Icon className={cn("w-6 h-6", colors.text)} />
          </div>
        )}
      </div>
    </motion.div>
  );
}

// Leave Request Card
function LeaveRequestCard({ 
  request, 
  onApprove, 
  onReject,
  onViewDetails,
  isProcessing 
}: { 
  request: LeaveRequest; 
  onApprove: () => void;
  onReject: () => void;
  onViewDetails: () => void;
  isProcessing: boolean;
}) {
  const colors = leaveTypeColors[request.type] || leaveTypeColors.annual;
  const Icon = leaveTypeIcons[request.type] || Calendar;
  const days = request.days_count || differenceInDays(parseISO(request.end_date), parseISO(request.start_date)) + 1;
  
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      whileHover={{ scale: 1.01 }}
      className={cn(
        "rounded-2xl p-4 border transition-all cursor-pointer",
        colors.bg,
        "hover:shadow-md"
      )}
      onClick={onViewDetails}
    >
      <div className="flex items-start gap-4">
        {/* User Avatar */}
        <Avatar className="w-12 h-12 border-2 border-background shadow">
          <AvatarImage src={request.user?.photo_url || undefined} />
          <AvatarFallback className="bg-primary/10">
            {request.user?.name?.charAt(0) || 'م'}
          </AvatarFallback>
        </Avatar>
        
        {/* Request Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-semibold">{request.user?.name || 'موظف'}</h4>
            <Badge className={cn("text-xs", colors.badge)}>
              <Icon className="w-3 h-3 ml-1" />
              {getLeaveTypeLabel(request.type)}
            </Badge>
          </div>
          
          <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <CalendarDays className="w-4 h-4" />
              {format(parseISO(request.start_date), 'd MMM', { locale: ar })}
              {request.start_date !== request.end_date && (
                <> - {format(parseISO(request.end_date), 'd MMM', { locale: ar })}</>
              )}
            </div>
            <Badge variant="outline" className="text-xs">
              {days} {days === 1 ? 'يوم' : 'أيام'}
            </Badge>
          </div>
          
          {request.reason && (
            <p className="text-sm text-muted-foreground mt-2 line-clamp-1">
              <MessageSquare className="w-3 h-3 inline ml-1" />
              {request.reason}
            </p>
          )}
        </div>
        
        {/* Actions */}
        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl"
            onClick={onApprove}
            disabled={isProcessing}
          >
            <CheckCircle2 className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-red-600 border-red-200 hover:bg-red-50 rounded-xl"
            onClick={onReject}
            disabled={isProcessing}
          >
            <XCircle className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// Processed Request Card (for history)
function ProcessedRequestCard({ request }: { request: LeaveRequest }) {
  const colors = leaveTypeColors[request.type] || leaveTypeColors.annual;
  const Icon = leaveTypeIcons[request.type] || Calendar;
  const days = request.days_count || differenceInDays(parseISO(request.end_date), parseISO(request.start_date)) + 1;
  const isApproved = request.status === 'approved';
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={cn(
        "rounded-xl p-3 border bg-card",
        isApproved ? "border-emerald-200 dark:border-emerald-900" : "border-red-200 dark:border-red-900"
      )}
    >
      <div className="flex items-center gap-3">
        <Avatar className="w-10 h-10">
          <AvatarImage src={request.user?.photo_url || undefined} />
          <AvatarFallback>{request.user?.name?.charAt(0) || 'م'}</AvatarFallback>
        </Avatar>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm">{request.user?.name}</span>
            <Badge variant="outline" className={cn("text-xs", colors.badge)}>
              {getLeaveTypeLabel(request.type)}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {format(parseISO(request.start_date), 'd MMM', { locale: ar })} • {days} أيام
          </p>
        </div>
        
        <Badge className={cn(
          "text-xs",
          isApproved ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
        )}>
          {isApproved ? (
            <><CheckCircle2 className="w-3 h-3 ml-1" /> موافق</>
          ) : (
            <><XCircle className="w-3 h-3 ml-1" /> مرفوض</>
          )}
        </Badge>
      </div>
    </motion.div>
  );
}

export default function ModernLeaveApproval({ currentUser, leaveRequests, onRefetch }: Props) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [activeTab, setActiveTab] = useState('pending');
  const { toast } = useToast();
  const supabase = createBrowserClient();

  // Calculate stats
  const stats = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    
    const pending = leaveRequests.filter(r => r.status === 'pending');
    const approved = leaveRequests.filter(r => r.status === 'approved');
    const rejected = leaveRequests.filter(r => r.status === 'rejected');
    
    const thisMonth = leaveRequests.filter(r => {
      const date = parseISO(r.created_at);
      return isWithinInterval(date, { start: monthStart, end: monthEnd });
    });
    
    const totalDaysRequested = pending.reduce((sum, r) => sum + (r.days_count || 0), 0);
    
    return {
      pending: pending.length,
      approved: approved.length,
      rejected: rejected.length,
      total: leaveRequests.length,
      thisMonth: thisMonth.length,
      totalDays: totalDaysRequested,
    };
  }, [leaveRequests]);

  const pendingRequests = useMemo(() => 
    leaveRequests.filter(r => r.status === 'pending')
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [leaveRequests]
  );

  const processedRequests = useMemo(() => 
    leaveRequests.filter(r => r.status !== 'pending')
      .sort((a, b) => new Date(b.reviewed_at || b.created_at).getTime() - new Date(a.reviewed_at || a.created_at).getTime()),
    [leaveRequests]
  );

  const handleApprove = async (requestId: string) => {
    setIsProcessing(true);
    try {
      const { error } = await supabase
        .from('leave_requests')
        .update({
          status: 'approved',
          reviewed_by: currentUser.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: '✅ تمت الموافقة',
        description: 'تمت الموافقة على طلب الإجازة بنجاح',
      });

      setDetailsOpen(false);
      onRefetch();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل الموافقة على الطلب',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (requestId: string) => {
    setIsProcessing(true);
    try {
      const { error } = await supabase
        .from('leave_requests')
        .update({
          status: 'rejected',
          reviewed_by: currentUser.id,
          reviewed_at: new Date().toISOString(),
          rejection_reason: rejectNote || undefined,
        })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: '❌ تم الرفض',
        description: 'تم رفض طلب الإجازة',
      });

      setDetailsOpen(false);
      setRejectNote('');
      onRefetch();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل رفض الطلب',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="طلبات معلقة"
          value={stats.pending}
          icon={Clock}
          color="amber"
          total={stats.total}
          showProgress
        />
        <StatCard
          title="تم قبولها"
          value={stats.approved}
          icon={CheckCircle2}
          color="green"
        />
        <StatCard
          title="تم رفضها"
          value={stats.rejected}
          icon={XCircle}
          color="red"
        />
        <StatCard
          title="هذا الشهر"
          value={stats.thisMonth}
          icon={Calendar}
          color="blue"
        />
      </div>

      {/* Main Content */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              إدارة طلبات الإجازات
            </CardTitle>
            {stats.pending > 0 && (
              <Badge className="bg-amber-100 text-amber-700">
                {stats.pending} طلب بانتظار المراجعة
              </Badge>
            )}
          </div>
        </CardHeader>
        
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="pending" className="gap-2">
                <Clock className="w-4 h-4" />
                المعلقة ({stats.pending})
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-2">
                <RotateCcw className="w-4 h-4" />
                السجل ({processedRequests.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending">
              {pendingRequests.length > 0 ? (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-3 pr-4">
                    <AnimatePresence>
                      {pendingRequests.map((request, index) => (
                        <motion.div
                          key={request.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                        >
                          <LeaveRequestCard
                            request={request}
                            onApprove={() => handleApprove(request.id)}
                            onReject={() => {
                              setSelectedRequest(request);
                              setDetailsOpen(true);
                            }}
                            onViewDetails={() => {
                              setSelectedRequest(request);
                              setDetailsOpen(true);
                            }}
                            isProcessing={isProcessing}
                          />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </ScrollArea>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-12 text-center"
                >
                  <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                  </div>
                  <h3 className="font-semibold text-lg">لا توجد طلبات معلقة</h3>
                  <p className="text-muted-foreground text-sm mt-1">
                    تم مراجعة جميع طلبات الإجازات 🎉
                  </p>
                </motion.div>
              )}
            </TabsContent>

            <TabsContent value="history">
              {processedRequests.length > 0 ? (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2 pr-4">
                    {processedRequests.map((request, index) => (
                      <motion.div
                        key={request.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: index * 0.02 }}
                      >
                        <ProcessedRequestCard request={request} />
                      </motion.div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                  <FileText className="w-12 h-12 mb-4 opacity-50" />
                  <p>لا يوجد سجل طلبات</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Request Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>تفاصيل طلب الإجازة</DialogTitle>
          </DialogHeader>
          
          {selectedRequest && (
            <div className="space-y-4">
              {/* User Info */}
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-xl">
                <Avatar className="w-12 h-12">
                  <AvatarImage src={selectedRequest.user?.photo_url || undefined} />
                  <AvatarFallback>{selectedRequest.user?.name?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold">{selectedRequest.user?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedRequest.user?.job_title || selectedRequest.user?.role}
                  </p>
                </div>
              </div>
              
              {/* Leave Details */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">نوع الإجازة</span>
                  <Badge className={leaveTypeColors[selectedRequest.type]?.badge}>
                    {getLeaveTypeLabel(selectedRequest.type)}
                  </Badge>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">من</span>
                  <span className="font-medium">
                    {format(parseISO(selectedRequest.start_date), 'dd MMMM yyyy', { locale: ar })}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">إلى</span>
                  <span className="font-medium">
                    {format(parseISO(selectedRequest.end_date), 'dd MMMM yyyy', { locale: ar })}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">عدد الأيام</span>
                  <Badge variant="outline">{selectedRequest.days_count} أيام</Badge>
                </div>
                
                {selectedRequest.reason && (
                  <div className="pt-2 border-t">
                    <p className="text-sm text-muted-foreground mb-1">السبب:</p>
                    <p className="text-sm bg-muted/50 p-3 rounded-lg">
                      {selectedRequest.reason}
                    </p>
                  </div>
                )}
              </div>
              
              {/* Reject Note (only for pending) */}
              {selectedRequest.status === 'pending' && (
                <div className="space-y-2">
                  <label className="text-sm text-muted-foreground">
                    ملاحظة الرفض (اختياري)
                  </label>
                  <Textarea
                    placeholder="اكتب سبب الرفض..."
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    className="resize-none"
                  />
                </div>
              )}
            </div>
          )}
          
          <DialogFooter className="gap-2">
            {selectedRequest?.status === 'pending' && (
              <>
                <Button
                  variant="outline"
                  className="text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => handleReject(selectedRequest.id)}
                  disabled={isProcessing}
                >
                  <XCircle className="w-4 h-4 ml-2" />
                  رفض
                </Button>
                <Button
                  className="bg-emerald-500 hover:bg-emerald-600"
                  onClick={() => handleApprove(selectedRequest.id)}
                  disabled={isProcessing}
                >
                  <CheckCircle2 className="w-4 h-4 ml-2" />
                  موافقة
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
