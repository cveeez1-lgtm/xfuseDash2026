'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ClientInvoice } from '@/lib/types';
import {
  DollarSign,
  TrendingUp,
  Calendar,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { ar } from 'date-fns/locale';

interface FinancialOverviewCardProps {
  clientId?: string;
  invoices: ClientInvoice[];
  totalContractValue?: number;
  currency?: string;
}

export function FinancialOverviewCard({
  clientId,
  invoices,
  totalContractValue,
  currency = 'USD'
}: FinancialOverviewCardProps) {
  // حساب الإحصائيات
  const stats = calculateFinancialStats(invoices, totalContractValue);

  // الحصول على تاريخ الاستحقاق القادم
  const nextDueInvoice = invoices
    ?.filter(inv => inv.status !== 'paid' && inv.status !== 'cancelled')
    .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())[0];

  const daysUntilDue = nextDueInvoice
    ? differenceInDays(new Date(nextDueInvoice.due_date), new Date())
    : null;

  return (
    <Card className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 border-indigo-200 dark:border-slate-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-indigo-900 dark:text-indigo-100">
          <DollarSign className="h-5 w-5" />
          النظرة المالية الشاملة
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* إجمالي قيمة العقد */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">إجمالي قيمة العقد</span>
            <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {formatCurrency(stats.totalValue, currency)}
            </span>
          </div>
        </div>

        {/* Progress Bar للمبلغ المدفوع */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">التقدم في الدفع</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {stats.paymentPercentage}%
            </span>
          </div>
          <Progress value={stats.paymentPercentage} className="h-3" />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>تم الدفع: {formatCurrency(stats.paidAmount, currency)}</span>
            <span>المتبقي: {formatCurrency(stats.remainingAmount, currency)}</span>
          </div>
        </div>

        {/* Grid للإحصائيات */}
        <div className="grid grid-cols-2 gap-4">
          {/* المبلغ المدفوع */}
          <div className="space-y-1 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs text-muted-foreground">المبلغ المدفوع</span>
            </div>
            <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(stats.paidAmount, currency)}
            </div>
          </div>

          {/* المبلغ المتبقي */}
          <div className="space-y-1 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="text-xs text-muted-foreground">المبلغ المتبقي</span>
            </div>
            <div className="text-lg font-bold text-amber-600 dark:text-amber-400">
              {formatCurrency(stats.remainingAmount, currency)}
            </div>
          </div>
        </div>

        {/* تاريخ الاستحقاق القادم */}
        {nextDueInvoice && (
          <div className={`p-4 rounded-lg border ${
            daysUntilDue !== null && daysUntilDue < 0
              ? 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'
              : daysUntilDue !== null && daysUntilDue <= 7
              ? 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800'
              : 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800'
          }`}>
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {daysUntilDue !== null && daysUntilDue < 0 ? (
                    <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                  ) : (
                    <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  )}
                  <span className="text-sm font-medium">
                    {daysUntilDue !== null && daysUntilDue < 0
                      ? 'دفعة متأخرة'
                      : 'الاستحقاق القادم'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(nextDueInvoice.due_date), 'dd MMMM yyyy', { locale: ar })}
                  </span>
                </div>
              </div>
              <div className="text-left">
                <div className="text-lg font-bold">
                  {formatCurrency(nextDueInvoice.remaining_amount, currency)}
                </div>
                {daysUntilDue !== null && (
                  <Badge
                    variant={daysUntilDue < 0 ? 'destructive' : daysUntilDue <= 7 ? 'default' : 'secondary'}
                    className="mt-1"
                  >
                    {daysUntilDue < 0
                      ? `متأخر ${Math.abs(daysUntilDue)} يوم`
                      : daysUntilDue === 0
                      ? 'اليوم'
                      : daysUntilDue === 1
                      ? 'غداً'
                      : `بعد ${daysUntilDue} يوم`}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        )}

        {/* حالة الفواتير */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
            <div className="font-bold text-slate-900 dark:text-slate-100">{stats.totalInvoices}</div>
            <div className="text-muted-foreground">إجمالي الفواتير</div>
          </div>
          <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
            <div className="font-bold text-emerald-600 dark:text-emerald-400">{stats.paidInvoices}</div>
            <div className="text-muted-foreground">مدفوعة</div>
          </div>
          <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
            <div className="font-bold text-amber-600 dark:text-amber-400">{stats.pendingInvoices}</div>
            <div className="text-muted-foreground">معلقة</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Helper functions
function calculateFinancialStats(invoices: ClientInvoice[], totalContractValue?: number) {
  const totalValue = totalContractValue || invoices.reduce((sum, inv) => sum + inv.total_amount, 0);
  const paidAmount = invoices.reduce((sum, inv) => sum + inv.paid_amount, 0);
  const remainingAmount = totalValue - paidAmount;
  const paymentPercentage = totalValue > 0 ? Math.round((paidAmount / totalValue) * 100) : 0;

  const totalInvoices = invoices.length;
  const paidInvoices = invoices.filter(inv => inv.status === 'paid').length;
  const pendingInvoices = invoices.filter(inv =>
    inv.status === 'pending' || inv.status === 'partial' || inv.status === 'overdue'
  ).length;

  return {
    totalValue,
    paidAmount,
    remainingAmount,
    paymentPercentage,
    totalInvoices,
    paidInvoices,
    pendingInvoices
  };
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
}
