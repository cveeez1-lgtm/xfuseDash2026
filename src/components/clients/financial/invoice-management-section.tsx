'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ClientInvoice, InvoiceStatus } from '@/lib/types';
import {
  FileText,
  Plus,
  Eye,
  Download,
  Calendar,
  DollarSign,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { CreateInvoiceDialog } from './create-invoice-dialog';
import { InvoiceDetailsDialog } from './invoice-details-dialog';
import { generateInvoicePDF } from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';

interface InvoiceManagementSectionProps {
  clientId: string;
  invoices: ClientInvoice[];
  onInvoiceCreated?: () => void;
  onInvoiceUpdated?: () => void;
  onRefresh?: () => void;
  currentUser?: any;
}

export function InvoiceManagementSection({
  clientId,
  invoices,
  onInvoiceCreated,
  onInvoiceUpdated,
  onRefresh,
  currentUser
}: InvoiceManagementSectionProps) {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<ClientInvoice | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const { toast } = useToast();

  const handleViewInvoice = (invoice: ClientInvoice) => {
    setSelectedInvoice(invoice);
    setDetailsDialogOpen(true);
  };

  const handleDownloadInvoice = async (invoice: ClientInvoice) => {
    try {
      await generateInvoicePDF(invoice);
      toast({
        title: 'تم التحميل',
        description: 'تم تحميل الفاتورة بنجاح',
      });
    } catch (error) {
      console.error('Error downloading invoice:', error);
      toast({
        title: 'خطأ',
        description: 'فشل تحميل الفاتورة',
        variant: 'destructive',
      });
    }
  };

  return (
    <>
      <Card className="bg-white dark:bg-slate-900">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              إدارة الفواتير
            </CardTitle>
            <Button
              onClick={() => setCreateDialogOpen(true)}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
            >
              <Plus className="ml-2 h-4 w-4" />
              فاتورة جديدة
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">لا توجد فواتير بعد</h3>
              <p className="text-sm text-muted-foreground mb-4">
                ابدأ بإنشاء فاتورة جديدة لهذا العميل
              </p>
              <Button
                onClick={() => setCreateDialogOpen(true)}
                variant="outline"
              >
                <Plus className="ml-2 h-4 w-4" />
                إنشاء أول فاتورة
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <SummaryCard
                  title="إجمالي الفواتير"
                  value={invoices.length}
                  icon={<FileText className="h-4 w-4" />}
                  color="blue"
                />
                <SummaryCard
                  title="مدفوعة"
                  value={invoices.filter(inv => inv.status === 'paid').length}
                  icon={<CheckCircle className="h-4 w-4" />}
                  color="green"
                />
                <SummaryCard
                  title="معلقة"
                  value={invoices.filter(inv => ['pending', 'partial'].includes(inv.status)).length}
                  icon={<Clock className="h-4 w-4" />}
                  color="amber"
                />
                <SummaryCard
                  title="متأخرة"
                  value={invoices.filter(inv => inv.status === 'overdue').length}
                  icon={<AlertCircle className="h-4 w-4" />}
                  color="red"
                />
              </div>

              {/* Invoices Table */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50 dark:bg-slate-800">
                      <TableHead>رقم الفاتورة</TableHead>
                      <TableHead>التاريخ</TableHead>
                      <TableHead>الاستحقاق</TableHead>
                      <TableHead>المبلغ الإجمالي</TableHead>
                      <TableHead>المدفوع</TableHead>
                      <TableHead>المتبقي</TableHead>
                      <TableHead>الموافقة</TableHead>
                      <TableHead>حالة الدفع</TableHead>
                      <TableHead>الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map((invoice) => (
                      <TableRow key={invoice.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                        <TableCell className="font-medium">
                          {invoice.invoice_number}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            {format(new Date(invoice.invoice_date), 'dd/MM/yyyy')}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            {format(new Date(invoice.due_date), 'dd/MM/yyyy')}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 font-semibold">
                            <DollarSign className="h-3 w-3" />
                            {formatCurrency(invoice.total_amount, invoice.currency)}
                          </div>
                        </TableCell>
                        <TableCell className="text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(invoice.paid_amount, invoice.currency)}
                        </TableCell>
                        <TableCell className="text-amber-600 dark:text-amber-400">
                          {formatCurrency(invoice.remaining_amount, invoice.currency)}
                        </TableCell>
                        <TableCell>
                          <ApprovalStatusBadge status={invoice.approval_status || 'pending_approval'} />
                        </TableCell>
                        <TableCell>
                          <InvoiceStatusBadge status={invoice.status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewInvoice(invoice)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownloadInvoice(invoice)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      <CreateInvoiceDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        clientId={clientId}
        onSuccess={() => {
          setCreateDialogOpen(false);
          onInvoiceCreated?.();
          onRefresh?.();
        }}
      />

      {selectedInvoice && (
        <InvoiceDetailsDialog
          open={detailsDialogOpen}
          onOpenChange={setDetailsDialogOpen}
          invoice={selectedInvoice}
          onUpdate={() => {
            setDetailsDialogOpen(false);
            onInvoiceUpdated?.();
            onRefresh?.();
          }}
        />
      )}
    </>
  );
}

// Helper Components
function SummaryCard({ title, value, icon, color }: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'amber' | 'red';
}) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800 text-blue-600 dark:text-blue-400',
    green: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400',
    amber: 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800 text-amber-600 dark:text-amber-400',
    red: 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800 text-red-600 dark:text-red-400',
  };

  return (
    <div className={`p-4 rounded-lg border ${colorClasses[color]}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-muted-foreground">{title}</span>
        {icon}
      </div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}

function ApprovalStatusBadge({ status }: { status: string }) {
  const statusConfig: Record<string, { label: string; className: string }> = {
    pending_approval: {
      label: 'معلقة',
      className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
    },
    approved: {
      label: 'موافق عليها',
      className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
    },
    rejected: {
      label: 'مرفوضة',
      className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    },
  };

  const config = statusConfig[status] || statusConfig['pending_approval'];

  return (
    <Badge className={config.className} variant="outline">
      {config.label}
    </Badge>
  );
}

function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const statusConfig: Record<InvoiceStatus, { label: string; className: string }> = {
    pending: {
      label: 'غير مدفوعة',
      className: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
    },
    partial: {
      label: 'دفعة جزئية',
      className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    },
    paid: {
      label: 'مدفوعة',
      className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
    },
    overdue: {
      label: 'متأخرة',
      className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    },
    cancelled: {
      label: 'ملغية',
      className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
    },
  };

  const config = statusConfig[status];

  return (
    <Badge className={config.className} variant="outline">
      {config.label}
    </Badge>
  );
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
}
