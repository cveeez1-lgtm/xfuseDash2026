'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ClientInvoice } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Download, Printer, Plus, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

interface InvoiceDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: ClientInvoice;
  onUpdate?: () => void;
}

export function InvoiceDetailsDialog({
  open,
  onOpenChange,
  invoice,
  onUpdate
}: InvoiceDetailsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>تفاصيل الفاتورة: {invoice.invoice_number}</DialogTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Printer className="ml-2 h-4 w-4" />
                طباعة
              </Button>
              <Button variant="outline" size="sm">
                <Download className="ml-2 h-4 w-4" />
                تحميل PDF
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Invoice Header */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-muted-foreground">رقم الفاتورة</div>
              <div className="font-semibold">{invoice.invoice_number}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">الحالة</div>
              <InvoiceStatusBadge status={invoice.status} />
            </div>
            <div>
              <div className="text-sm text-muted-foreground">تاريخ الفاتورة</div>
              <div>{format(new Date(invoice.invoice_date), 'dd MMMM yyyy', { locale: ar })}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">تاريخ الاستحقاق</div>
              <div>{format(new Date(invoice.due_date), 'dd MMMM yyyy', { locale: ar })}</div>
            </div>
          </div>

          <Separator />

          {/* Financial Summary */}
          <div className="space-y-3">
            <h3 className="font-semibold">الملخص المالي</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800">
                <div className="text-sm text-muted-foreground">المبلغ الإجمالي</div>
                <div className="text-xl font-bold">
                  {formatCurrency(invoice.total_amount, invoice.currency)}
                </div>
              </div>
              <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-900/20">
                <div className="text-sm text-muted-foreground">المبلغ المدفوع</div>
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(invoice.paid_amount, invoice.currency)}
                </div>
              </div>
              <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20">
                <div className="text-sm text-muted-foreground">المبلغ المتبقي</div>
                <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
                  {formatCurrency(invoice.remaining_amount, invoice.currency)}
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Invoice Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">بنود الفاتورة</h3>
            </div>
            <div className="rounded-lg border">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800">
                  <tr>
                    <th className="p-3 text-right text-sm font-medium">الوصف</th>
                    <th className="p-3 text-right text-sm font-medium">التصنيف</th>
                    <th className="p-3 text-right text-sm font-medium">الكمية</th>
                    <th className="p-3 text-right text-sm font-medium">السعر</th>
                    <th className="p-3 text-right text-sm font-medium">الإجمالي</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items && invoice.items.length > 0 ? (
                    invoice.items.map((item, index) => (
                      <tr key={index} className="border-t">
                        <td className="p-3">{item.description}</td>
                        <td className="p-3">
                          <Badge variant="outline">{getCategoryLabel(item.category)}</Badge>
                        </td>
                        <td className="p-3">{item.quantity}</td>
                        <td className="p-3">{formatCurrency(item.unit_price, invoice.currency)}</td>
                        <td className="p-3 font-semibold">{formatCurrency(item.total_price, invoice.currency)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-muted-foreground">
                        لا توجد بنود
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <Separator />

          {/* Payments */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">سجل الدفعات</h3>
              <Button size="sm" variant="outline">
                <Plus className="ml-2 h-4 w-4" />
                إضافة دفعة
              </Button>
            </div>
            {invoice.payments && invoice.payments.length > 0 ? (
              <div className="space-y-2">
                {invoice.payments.map((payment, index) => (
                  <div key={index} className="p-4 rounded-lg border flex items-center justify-between">
                    <div>
                      <div className="font-semibold">{formatCurrency(payment.amount, invoice.currency)}</div>
                      <div className="text-sm text-muted-foreground">
                        {format(new Date(payment.payment_date), 'dd MMMM yyyy', { locale: ar })}
                      </div>
                    </div>
                    <Badge>{getPaymentMethodLabel(payment.payment_method)}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-muted-foreground border rounded-lg">
                لا توجد دفعات بعد
              </div>
            )}
          </div>

          {/* Notes */}
          {invoice.notes && (
            <>
              <Separator />
              <div className="space-y-2">
                <h3 className="font-semibold">ملاحظات</h3>
                <p className="text-sm text-muted-foreground">{invoice.notes}</p>
              </div>
            </>
          )}

          {/* Payment Screenshot */}
          <Separator />
          <div className="space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <ImageIcon className="h-5 w-5" />
              صورة إثبات الدفع
            </h3>
            {invoice.payment_screenshot_url ? (
              <div className="space-y-2">
                {invoice.payment_screenshot_uploaded_at && (
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <span>رُفعت في:</span>
                    <span className="font-medium">
                      {format(new Date(invoice.payment_screenshot_uploaded_at), 'dd/MM/yyyy HH:mm', { locale: ar })}
                    </span>
                  </div>
                )}
                <div className="relative group">
                  <img
                    src={invoice.payment_screenshot_url}
                    alt="صورة إثبات الدفع"
                    className="w-full h-auto rounded-lg border-2 border-emerald-200 dark:border-emerald-800 shadow-lg"
                  />
                  <a
                    href={invoice.payment_screenshot_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute top-2 right-2 bg-white dark:bg-slate-800 p-2 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:scale-105"
                  >
                    <Download className="h-4 w-4 text-emerald-600" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">لم يتم رفع صورة إثبات الدفع لهذه الفاتورة</span>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InvoiceStatusBadge({ status }: { status: string }) {
  const statusConfig: Record<string, { label: string; className: string }> = {
    pending: { label: 'معلقة', className: 'bg-slate-100 text-slate-700' },
    partial: { label: 'دفعة جزئية', className: 'bg-blue-100 text-blue-700' },
    paid: { label: 'مدفوعة', className: 'bg-emerald-100 text-emerald-700' },
    overdue: { label: 'متأخرة', className: 'bg-red-100 text-red-700' },
    cancelled: { label: 'ملغية', className: 'bg-gray-100 text-gray-700' },
  };

  const config = statusConfig[status] || statusConfig.pending;
  return <Badge className={config.className} variant="outline">{config.label}</Badge>;
}

function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    ads: 'إعلانات',
    content: 'محتوى',
    design: 'تصميم',
    social_media: 'سوشيال ميديا',
    strategy: 'استراتيجية',
    video: 'فيديو',
    seo: 'SEO',
    email_marketing: 'إيميل',
    consulting: 'استشارات',
    other: 'أخرى',
  };
  return labels[category] || category;
}

function getPaymentMethodLabel(method: string): string {
  const labels: Record<string, string> = {
    cash: 'نقدي',
    bank_transfer: 'تحويل بنكي',
    check: 'شيك',
    credit_card: 'بطاقة ائتمان',
    paypal: 'PayPal',
    other: 'أخرى',
  };
  return labels[method] || method;
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
}
