'use client';

import { useState } from 'react';
import { LeaveRequest, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { CheckCircle, XCircle, Clock } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { getLeaveTypeLabel } from '@/lib/attendance-utils';

interface Props {
  currentUser: User;
  leaveRequests: LeaveRequest[];
  onRefetch: () => void;
}

export default function LeaveApproval({ currentUser, leaveRequests, onRefetch }: Props) {
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const supabase = createBrowserClient();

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
        title: 'تمت الموافقة',
        description: 'تمت الموافقة على طلب الإجازة بنجاح',
      });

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
        })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: 'تم الرفض',
        description: 'تم رفض طلب الإجازة',
      });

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

  const pendingRequests = leaveRequests.filter(r => r.status === 'pending');
  const processedRequests = leaveRequests.filter(r => r.status !== 'pending');

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>طلبات الإجازة المعلقة</CardTitle>
          <CardDescription>مراجعة والموافقة على طلبات الإجازات</CardDescription>
        </CardHeader>
        <CardContent>
          {pendingRequests.length > 0 ? (
            <div className="space-y-3">
              {pendingRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div>
                    <p className="font-medium">{request.user?.name || 'موظف'}</p>
                    <p className="text-sm text-muted-foreground">
                      {getLeaveTypeLabel(request.type)} - {request.days_count || 0} أيام
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(request.start_date), 'dd MMM', { locale: ar })} - 
                      {format(new Date(request.end_date), 'dd MMM yyyy', { locale: ar })}
                    </p>
                    {request.reason && (
                      <p className="text-sm text-muted-foreground mt-1">
                        السبب: {request.reason}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-green-600 hover:bg-green-50"
                      onClick={() => handleApprove(request.id)}
                      disabled={isProcessing}
                    >
                      <CheckCircle className="h-4 w-4 ml-1" />
                      {isProcessing ? 'جاري المعالجة...' : 'موافقة'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => handleReject(request.id)}
                      disabled={isProcessing}
                    >
                      <XCircle className="h-4 w-4 ml-1" />
                      {isProcessing ? 'جاري المعالجة...' : 'رفض'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              لا توجد طلبات إجازة معلقة
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>الطلبات المعالجة</CardTitle>
          <CardDescription>سجل طلبات الإجازات السابقة</CardDescription>
        </CardHeader>
        <CardContent>
          {processedRequests.length > 0 ? (
            <div className="space-y-2">
              {processedRequests.slice(0, 10).map((request) => (
                <div
                  key={request.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="font-medium text-sm">{request.user?.name || 'موظف'}</p>
                    <p className="text-xs text-muted-foreground">
                      {getLeaveTypeLabel(request.type)} -
                      {format(new Date(request.start_date), 'dd MMM', { locale: ar })} -
                      {format(new Date(request.end_date), 'dd MMM', { locale: ar })}
                    </p>
                  </div>
                  <Badge
                    variant={request.status === 'approved' ? 'default' : 'destructive'}
                  >
                    {request.status === 'approved' ? 'موافق' : 'مرفوض'}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              لا توجد طلبات معالجة
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
