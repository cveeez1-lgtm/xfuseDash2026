'use client';

import { useState } from 'react';
import { User } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { PageHeader } from '@/components/layout/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { createBrowserClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import {
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  TrendingUp,
  FileText,
  User as UserIcon,
  Calendar,
  DollarSign,
  Eye,
  Loader2,
  Image as ImageIcon,
  Download
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { ar } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';

interface Invoice {
  id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  total_amount: number;
  currency: string;
  approval_status: string;
  status: string;
  notes?: string;
  created_at: string;
  payment_screenshot_url?: string;
  payment_screenshot_uploaded_at?: string;
  payment_screenshot_uploaded_by?: string;
  approved_by?: string;
  approved_at?: string;
  rejected_by?: string;
  rejected_at?: string;
  rejection_reason?: string;
  clients: {
    id: string;
    name: string;
    business_name?: string;
    email?: string;
    phone?: string;
  };
  users: {
    id: string;
    full_name: string;
    email: string;
    role: string;
  };
  approver?: {
    uid: string;
    full_name: string;
    email: string;
    role: string;
  } | null;
  rejecter?: {
    uid: string;
    full_name: string;
    email: string;
    role: string;
  } | null;
}

interface FinancialApprovalsPageProps {
  currentUser: User;
  allInvoices: Invoice[];
  stats: {
    pending: number;
    approved: number;
    rejected: number;
    total: number;
  };
}

export function FinancialApprovalsPage({
  currentUser,
  allInvoices: initialAllInvoices,
  stats: initialStats
}: FinancialApprovalsPageProps) {
  const [allInvoices, setAllInvoices] = useState(initialAllInvoices);
  const [stats, setStats] = useState(initialStats);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [viewDetailsInvoice, setViewDetailsInvoice] = useState<Invoice | null>(null);
  const [activeTab, setActiveTab] = useState('pending');

  // Filter invoices by status
  const pendingInvoices = allInvoices.filter(inv => inv.approval_status === 'pending_approval');
  const approvedInvoices = allInvoices.filter(inv => inv.approval_status === 'approved');
  const rejectedInvoices = allInvoices.filter(inv => inv.approval_status === 'rejected');

  const router = useRouter();
  const { toast } = useToast();
  const supabase = createBrowserClient();

  const handleApprove = async () => {
    if (!selectedInvoice) return;

    setLoading(true);
    try {
      // استدعاء Function للموافقة
      const { data, error } = await supabase.rpc('approve_invoice', {
        p_invoice_id: selectedInvoice.id,
        p_approved_by: currentUser.uid
      });

      if (error) throw error;

      // تحديث الحالة المحلية
      setAllInvoices(prev => prev.map(inv =>
        inv.id === selectedInvoice.id
          ? { ...inv, approval_status: 'approved', approved_by: currentUser.uid, approved_at: new Date().toISOString() }
          : inv
      ));
      setStats(prev => ({
        ...prev,
        pending: prev.pending - 1,
        approved: prev.approved + 1
      }));

      toast({
        title: 'تمت الموافقة بنجاح! ✅',
        description: `تم الموافقة على الفاتورة ${selectedInvoice.invoice_number}`,
      });

      setShowApproveDialog(false);
      setSelectedInvoice(null);
      router.refresh();
    } catch (error: any) {
      console.error('Error approving invoice:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'فشلت الموافقة على الفاتورة',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedInvoice || !rejectionReason.trim()) {
      toast({
        title: 'تحذير',
        description: 'يجب إدخال سبب الرفض',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      // استدعاء Function للرفض
      const { data, error } = await supabase.rpc('reject_invoice', {
        p_invoice_id: selectedInvoice.id,
        p_rejected_by: currentUser.uid,
        p_rejection_reason: rejectionReason
      });

      if (error) throw error;

      // تحديث الحالة المحلية
      setAllInvoices(prev => prev.map(inv =>
        inv.id === selectedInvoice.id
          ? {
              ...inv,
              approval_status: 'rejected',
              rejected_by: currentUser.uid,
              rejected_at: new Date().toISOString(),
              rejection_reason: rejectionReason
            }
          : inv
      ));
      setStats(prev => ({
        ...prev,
        pending: prev.pending - 1,
        rejected: prev.rejected + 1
      }));

      toast({
        title: 'تم الرفض بنجاح',
        description: `تم رفض الفاتورة ${selectedInvoice.invoice_number}`,
      });

      setShowRejectDialog(false);
      setSelectedInvoice(null);
      setRejectionReason('');
      router.refresh();
    } catch (error: any) {
      console.error('Error rejecting invoice:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'فشل رفض الفاتورة',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('ar-EG', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(amount);
  };

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="الموافقة على الفواتير"
        description="مراجعة والموافقة على الفواتير المعلقة"
      />

      <div className="flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20 border-amber-200 dark:border-amber-800">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-amber-900 dark:text-amber-100">
                بانتظار الموافقة
              </CardTitle>
              <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-700 dark:text-amber-300">
                {stats.pending}
              </div>
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                فاتورة معلقة
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20 border-emerald-200 dark:border-emerald-800">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-emerald-900 dark:text-emerald-100">
                تمت الموافقة
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-emerald-700 dark:text-emerald-300">
                {stats.approved}
              </div>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                فاتورة موافق عليها
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 border-red-200 dark:border-red-800">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-red-900 dark:text-red-100">
                مرفوضة
              </CardTitle>
              <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-700 dark:text-red-300">
                {stats.rejected}
              </div>
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                فاتورة مرفوضة
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-900/20 dark:to-indigo-800/20 border-indigo-200 dark:border-indigo-800">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-indigo-900 dark:text-indigo-100">
                إجمالي الفواتير
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-indigo-700 dark:text-indigo-300">
                {stats.total}
              </div>
              <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1">
                جميع الفواتير
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Invoices Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="pending" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              معلقة ({pendingInvoices.length})
            </TabsTrigger>
            <TabsTrigger value="approved" className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              موافق عليها ({approvedInvoices.length})
            </TabsTrigger>
            <TabsTrigger value="rejected" className="flex items-center gap-2">
              <XCircle className="h-4 w-4" />
              مرفوضة ({rejectedInvoices.length})
            </TabsTrigger>
          </TabsList>

          {/* Pending Tab */}
          <TabsContent value="pending">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  الفواتير المعلقة
                </CardTitle>
                <CardDescription>
                  الفواتير التي تحتاج إلى مراجعتك والموافقة عليها
                </CardDescription>
              </CardHeader>
              <CardContent>
                {pendingInvoices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle className="h-16 w-16 text-emerald-500 mb-4" />
                <h3 className="text-lg font-semibold mb-2">لا توجد فواتير معلقة!</h3>
                <p className="text-sm text-muted-foreground">
                  جميع الفواتير تمت مراجعتها والموافقة عليها
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingInvoices.map((invoice) => {
                  const daysWaiting = differenceInDays(new Date(), new Date(invoice.created_at));
                  const isUrgent = daysWaiting >= 3;

                  return (
                    <Card
                      key={invoice.id}
                      className={`transition-all hover:shadow-md ${
                        isUrgent ? 'border-red-300 dark:border-red-700' : ''
                      }`}
                    >
                      <CardContent className="p-6">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                          {/* Invoice Info */}
                          <div className="flex-1 space-y-3">
                            <div className="flex items-start gap-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="text-lg font-semibold">
                                    {invoice.invoice_number}
                                  </h4>
                                  {isUrgent && (
                                    <Badge variant="destructive" className="animate-pulse">
                                      <AlertCircle className="h-3 w-3 mr-1" />
                                      عاجل
                                    </Badge>
                                  )}
                                  <Badge variant="outline">
                                    <Clock className="h-3 w-3 mr-1" />
                                    منذ {daysWaiting} يوم
                                  </Badge>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                                  <div className="flex items-center gap-2 text-muted-foreground">
                                    <UserIcon className="h-4 w-4" />
                                    <span>العميل: {invoice.clients.name}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-muted-foreground">
                                    <UserIcon className="h-4 w-4" />
                                    <span>من: {invoice.users.full_name}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-muted-foreground">
                                    <Calendar className="h-4 w-4" />
                                    <span>
                                      {format(new Date(invoice.invoice_date), 'dd MMMM yyyy', { locale: ar })}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 font-semibold text-lg">
                                    <DollarSign className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                    <span className="text-emerald-600 dark:text-emerald-400">
                                      {formatCurrency(invoice.total_amount, invoice.currency)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setViewDetailsInvoice(invoice)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              التفاصيل
                            </Button>
                            <Button
                              variant="default"
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700"
                              onClick={() => {
                                setSelectedInvoice(invoice);
                                setShowApproveDialog(true);
                              }}
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              موافقة
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => {
                                setSelectedInvoice(invoice);
                                setShowRejectDialog(true);
                              }}
                            >
                              <XCircle className="h-4 w-4 mr-2" />
                              رفض
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Approved Tab */}
      <TabsContent value="approved">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-600" />
              الفواتير الموافق عليها
            </CardTitle>
            <CardDescription>
              الفواتير التي تمت الموافقة عليها
            </CardDescription>
          </CardHeader>
          <CardContent>
            {approvedInvoices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <AlertCircle className="h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">لا توجد فواتير موافق عليها</h3>
                <p className="text-sm text-muted-foreground">
                  لم يتم الموافقة على أي فواتير بعد
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {approvedInvoices.map((invoice) => (
                  <Card key={invoice.id} className="border-emerald-200 dark:border-emerald-800">
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div className="flex-1 space-y-3">
                          <div className="flex items-start gap-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="text-lg font-semibold">{invoice.invoice_number}</h4>
                                <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  موافق عليها
                                </Badge>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <UserIcon className="h-4 w-4" />
                                  <span>العميل: {invoice.clients.name}</span>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <UserIcon className="h-4 w-4" />
                                  <span>من: {invoice.users.full_name}</span>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <Calendar className="h-4 w-4" />
                                  <span>
                                    {format(new Date(invoice.invoice_date), 'dd MMMM yyyy', { locale: ar })}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 font-semibold text-lg">
                                  <DollarSign className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                  <span className="text-emerald-600 dark:text-emerald-400">
                                    {formatCurrency(invoice.total_amount, invoice.currency)}
                                  </span>
                                </div>
                                {invoice.approved_at && (
                                  <div className="col-span-2 flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                                    <CheckCircle className="h-3 w-3" />
                                    <span>
                                      تمت الموافقة في: {format(new Date(invoice.approved_at), 'dd/MM/yyyy HH:mm', { locale: ar })}
                                      {invoice.approver && ` بواسطة: ${invoice.approver.full_name}`}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setViewDetailsInvoice(invoice)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            التفاصيل
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Rejected Tab */}
      <TabsContent value="rejected">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-600" />
              الفواتير المرفوضة
            </CardTitle>
            <CardDescription>
              الفواتير التي تم رفضها
            </CardDescription>
          </CardHeader>
          <CardContent>
            {rejectedInvoices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <AlertCircle className="h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">لا توجد فواتير مرفوضة</h3>
                <p className="text-sm text-muted-foreground">
                  لم يتم رفض أي فواتير
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {rejectedInvoices.map((invoice) => (
                  <Card key={invoice.id} className="border-red-200 dark:border-red-800">
                    <CardContent className="p-6">
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                          <div className="flex-1 space-y-3">
                            <div className="flex items-start gap-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="text-lg font-semibold">{invoice.invoice_number}</h4>
                                  <Badge variant="destructive">
                                    <XCircle className="h-3 w-3 mr-1" />
                                    مرفوضة
                                  </Badge>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                                  <div className="flex items-center gap-2 text-muted-foreground">
                                    <UserIcon className="h-4 w-4" />
                                    <span>العميل: {invoice.clients.name}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-muted-foreground">
                                    <UserIcon className="h-4 w-4" />
                                    <span>من: {invoice.users.full_name}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-muted-foreground">
                                    <Calendar className="h-4 w-4" />
                                    <span>
                                      {format(new Date(invoice.invoice_date), 'dd MMMM yyyy', { locale: ar })}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 font-semibold text-lg">
                                    <DollarSign className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                    <span className="text-emerald-600 dark:text-emerald-400">
                                      {formatCurrency(invoice.total_amount, invoice.currency)}
                                    </span>
                                  </div>
                                  {invoice.rejected_at && (
                                    <div className="col-span-2 flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
                                      <XCircle className="h-3 w-3" />
                                      <span>
                                        تم الرفض في: {format(new Date(invoice.rejected_at), 'dd/MM/yyyy HH:mm', { locale: ar })}
                                        {invoice.rejecter && ` بواسطة: ${invoice.rejecter.full_name}`}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setViewDetailsInvoice(invoice)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              التفاصيل
                            </Button>
                          </div>
                        </div>

                        {/* Rejection Reason */}
                        {invoice.rejection_reason && (
                          <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                            <p className="text-sm font-semibold text-red-700 dark:text-red-400 mb-1">
                              سبب الرفض:
                            </p>
                            <p className="text-sm text-red-600 dark:text-red-300">
                              {invoice.rejection_reason}
                            </p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  </div>

      {/* Approve Dialog */}
      <Dialog open={showApproveDialog} onOpenChange={setShowApproveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle className="h-5 w-5" />
              الموافقة على الفاتورة
            </DialogTitle>
            <DialogDescription>
              هل أنت متأكد من الموافقة على هذه الفاتورة؟
            </DialogDescription>
          </DialogHeader>

          {selectedInvoice && (
            <div className="space-y-3 py-4">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">رقم الفاتورة:</span>
                <span className="font-semibold">{selectedInvoice.invoice_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">العميل:</span>
                <span className="font-semibold">{selectedInvoice.clients.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">المبلغ:</span>
                <span className="font-semibold text-emerald-600">
                  {formatCurrency(selectedInvoice.total_amount, selectedInvoice.currency)}
                </span>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowApproveDialog(false)}
              disabled={loading}
            >
              إلغاء
            </Button>
            <Button
              onClick={handleApprove}
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  جاري الموافقة...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  تأكيد الموافقة
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <XCircle className="h-5 w-5" />
              رفض الفاتورة
            </DialogTitle>
            <DialogDescription>
              يرجى إدخال سبب رفض الفاتورة (إجباري)
            </DialogDescription>
          </DialogHeader>

          {selectedInvoice && (
            <div className="space-y-3 py-4">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">رقم الفاتورة:</span>
                <span className="font-semibold">{selectedInvoice.invoice_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">العميل:</span>
                <span className="font-semibold">{selectedInvoice.clients.name}</span>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">سبب الرفض *</label>
                <Textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="مثال: المبلغ غير صحيح - يجب مراجعة البنود..."
                  rows={4}
                  className="resize-none"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowRejectDialog(false);
                setRejectionReason('');
              }}
              disabled={loading}
            >
              إلغاء
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={loading || !rejectionReason.trim()}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  جاري الرفض...
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 mr-2" />
                  تأكيد الرفض
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Details Dialog */}
      <Dialog open={!!viewDetailsInvoice} onOpenChange={(open) => !open && setViewDetailsInvoice(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>تفاصيل الفاتورة</DialogTitle>
          </DialogHeader>

          {viewDetailsInvoice && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm text-muted-foreground">رقم الفاتورة</span>
                  <p className="font-semibold">{viewDetailsInvoice.invoice_number}</p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">المبلغ الإجمالي</span>
                  <p className="font-semibold text-emerald-600">
                    {formatCurrency(viewDetailsInvoice.total_amount, viewDetailsInvoice.currency)}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">العميل</span>
                  <p className="font-semibold">{viewDetailsInvoice.clients.name}</p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">تاريخ الفاتورة</span>
                  <p className="font-semibold">
                    {format(new Date(viewDetailsInvoice.invoice_date), 'dd MMMM yyyy', { locale: ar })}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">تاريخ الاستحقاق</span>
                  <p className="font-semibold">
                    {format(new Date(viewDetailsInvoice.due_date), 'dd MMMM yyyy', { locale: ar })}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">أنشأها</span>
                  <p className="font-semibold">{viewDetailsInvoice.users.full_name}</p>
                </div>
              </div>

              {viewDetailsInvoice.notes && (
                <div>
                  <span className="text-sm text-muted-foreground">ملاحظات</span>
                  <p className="mt-1 p-3 bg-muted rounded-lg">{viewDetailsInvoice.notes}</p>
                </div>
              )}

              {/* Payment Screenshot Section */}
              {viewDetailsInvoice.payment_screenshot_url ? (
                <div className="border-t pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                      <ImageIcon className="h-4 w-4" />
                      صورة إثبات الدفع
                    </span>
                    {viewDetailsInvoice.payment_screenshot_uploaded_at && (
                      <span className="text-xs text-muted-foreground">
                        رُفعت في: {format(new Date(viewDetailsInvoice.payment_screenshot_uploaded_at), 'dd/MM/yyyy HH:mm', { locale: ar })}
                      </span>
                    )}
                  </div>
                  <div className="relative group">
                    <img
                      src={viewDetailsInvoice.payment_screenshot_url}
                      alt="صورة إثبات الدفع"
                      className="w-full h-auto rounded-lg border-2 border-emerald-200 dark:border-emerald-800 shadow-lg"
                    />
                    <a
                      href={viewDetailsInvoice.payment_screenshot_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute top-2 right-2 bg-white dark:bg-slate-800 p-2 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Download className="h-4 w-4 text-emerald-600" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="border-t pt-4">
                  <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg">
                    <AlertCircle className="h-4 w-4" />
                    <span className="text-sm">لم يتم رفع صورة إثبات الدفع</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
