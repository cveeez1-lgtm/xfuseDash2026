'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { createClient } from '@/lib/supabase/client';
import { ClientDeal, PipelineStage } from '@/lib/types';
import { Calendar, DollarSign, TrendingUp, Edit, Save, X, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const updateDealSchema = z.object({
  deal_name: z.string().min(1, 'اسم الصفقة مطلوب'),
  pipeline_stage: z.string(),
  expected_value: z.number().min(0),
  currency: z.string(),
  probability: z.number().min(0).max(100).optional(),
  notes: z.string().optional(),
});

type UpdateDealFormValues = z.infer<typeof updateDealSchema>;

interface DealDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deal: ClientDeal;
  onUpdate?: () => void;
}

export function DealDetailsDialog({
  open,
  onOpenChange,
  deal,
  onUpdate
}: DealDetailsDialogProps) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const form = useForm<UpdateDealFormValues>({
    resolver: zodResolver(updateDealSchema),
    defaultValues: {
      deal_name: deal.deal_name,
      pipeline_stage: deal.pipeline_stage,
      expected_value: deal.expected_value,
      currency: deal.currency,
      probability: deal.probability || 0,
      notes: deal.notes || '',
    },
  });

  const handleUpdate = async (values: UpdateDealFormValues) => {
    // إذا تم تغيير الحالة إلى ملغي، يجب إدخال السبب
    if (values.pipeline_stage === 'cancelled' && deal.pipeline_stage !== 'cancelled') {
      setShowCancelDialog(true);
      return;
    }

    await performUpdate(values);
  };

  const performUpdate = async (values: UpdateDealFormValues, rejection_reason?: string) => {
    setIsUpdating(true);
    const supabase = createClient();

    try {
      const updateData: any = {
        deal_name: values.deal_name,
        pipeline_stage: values.pipeline_stage,
        expected_value: values.expected_value,
        currency: values.currency,
        probability: values.probability,
        notes: values.notes,
        updated_at: new Date().toISOString(),
      };

      // إضافة سبب الإلغاء إذا كان موجوداً
      if (rejection_reason) {
        updateData.rejection_reason = rejection_reason;
      }

      const { error } = await supabase
        .from('client_deals')
        .update(updateData)
        .eq('id', deal.id);

      if (error) throw error;

      toast({
        title: 'نجح!',
        description: 'تم تحديث الصفقة بنجاح',
      });

      setIsEditing(false);
      setShowCancelDialog(false);
      setCancelReason('');
      onUpdate?.();
    } catch (error: any) {
      console.error('Error updating deal:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'فشل تحديث الصفقة',
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancelDeal = async () => {
    if (!cancelReason.trim()) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال سبب الإلغاء',
        variant: 'destructive',
      });
      return;
    }

    const values = form.getValues();
    await performUpdate(values, cancelReason);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle>تفاصيل الصفقة</DialogTitle>
              <div className="flex items-center gap-2">
                {!isEditing ? (
                  <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                    <Edit className="ml-2 h-4 w-4" />
                    تعديل
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                    <X className="ml-2 h-4 w-4" />
                    إلغاء التعديل
                  </Button>
                )}
              </div>
            </div>
          </DialogHeader>

          {!isEditing ? (
            /* View Mode */
            <div className="space-y-6">
              {/* Deal Header */}
              <div className="p-6 rounded-lg bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20">
                <h2 className="text-2xl font-bold mb-4">{deal.deal_name}</h2>
                <div className="flex items-center gap-3 flex-wrap">
                  <PipelineStageBadge stage={deal.pipeline_stage} />
                  {deal.deal_stage && <DealStageBadge stage={deal.deal_stage} />}
                </div>
              </div>

              {/* Financial Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <DollarSign className="h-4 w-4" />
                    <span className="text-sm">القيمة المتوقعة</span>
                  </div>
                  <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                    {formatCurrency(deal.expected_value, deal.currency)}
                  </div>
                </div>

                {deal.probability !== null && (
                  <div className="p-4 rounded-lg border">
                    <div className="flex items-center gap-2 text-muted-foreground mb-2">
                      <TrendingUp className="h-4 w-4" />
                      <span className="text-sm">احتمال الفوز</span>
                    </div>
                    <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                      {deal.probability}%
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-lg border">
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <Calendar className="h-4 w-4" />
                    <span className="text-sm">تاريخ الإنشاء</span>
                  </div>
                  <div className="text-sm font-semibold">
                    {format(new Date(deal.created_at), 'dd MMMM yyyy', { locale: ar })}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Details */}
              <div className="space-y-4">
                {deal.description && (
                  <div>
                    <h3 className="font-semibold mb-2">الوصف</h3>
                    <p className="text-sm text-muted-foreground">{deal.description}</p>
                  </div>
                )}

                {deal.expected_close_date && (
                  <div>
                    <h3 className="font-semibold mb-2">تاريخ الإغلاق المتوقع</h3>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        {format(new Date(deal.expected_close_date), 'dd MMMM yyyy', { locale: ar })}
                      </span>
                    </div>
                  </div>
                )}

                {deal.notes && (
                  <div>
                    <h3 className="font-semibold mb-2">ملاحظات</h3>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{deal.notes}</p>
                  </div>
                )}

                {deal.rejection_reason && (
                  <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
                      <h3 className="font-semibold text-red-900 dark:text-red-100">سبب الإلغاء</h3>
                    </div>
                    <p className="text-sm text-red-700 dark:text-red-300">{deal.rejection_reason}</p>
                  </div>
                )}
              </div>

              {/* Timeline */}
              <Separator />
              <div className="space-y-2">
                <h3 className="font-semibold">السجل الزمني</h3>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span>تاريخ الإنشاء</span>
                    <span>{format(new Date(deal.created_at), 'dd/MM/yyyy HH:mm', { locale: ar })}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>آخر تحديث</span>
                    <span>{format(new Date(deal.updated_at), 'dd/MM/yyyy HH:mm', { locale: ar })}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Edit Mode */
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleUpdate)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="deal_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>اسم الصفقة</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="pipeline_stage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>مرحلة Pipeline</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="new">عميل جديد</SelectItem>
                          <SelectItem value="contacted">تم التواصل</SelectItem>
                          <SelectItem value="gathering_info">جمع المعلومات</SelectItem>
                          <SelectItem value="awaiting_info">بانتظار المعلومات</SelectItem>
                          <SelectItem value="proposal_sent">تم إرسال العرض</SelectItem>
                          <SelectItem value="negotiation">مفاوضات</SelectItem>
                          <SelectItem value="deal_agreed">تم الاتفاق</SelectItem>
                          <SelectItem value="active_client">عميل نشط</SelectItem>
                          <SelectItem value="completed">مكتمل</SelectItem>
                          <SelectItem value="cancelled">ملغي</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="expected_value"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>القيمة المتوقعة</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            {...field}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="currency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>العملة</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="USD">دولار أمريكي (USD)</SelectItem>
                            <SelectItem value="EUR">يورو (EUR)</SelectItem>
                            <SelectItem value="EGP">جنيه مصري (EGP)</SelectItem>
                            <SelectItem value="SAR">ريال سعودي (SAR)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="probability"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>احتمال الفوز %</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            {...field}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ملاحظات</FormLabel>
                      <FormControl>
                        <Textarea {...field} rows={4} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditing(false)}
                    disabled={isUpdating}
                  >
                    إلغاء
                  </Button>
                  <Button type="submit" disabled={isUpdating}>
                    <Save className="ml-2 h-4 w-4" />
                    {isUpdating ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>

      {/* Cancel Reason Dialog */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              سبب إلغاء الصفقة
            </AlertDialogTitle>
            <AlertDialogDescription>
              يرجى إدخال سبب إلغاء هذه الصفقة. هذا المعلومة مطلوبة لأغراض التوثيق والتحليل.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="مثال: العميل اختار منافس آخر، الميزانية غير كافية، عدم توافق في الأهداف..."
            rows={4}
          />
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setShowCancelDialog(false);
              setCancelReason('');
            }}>
              إلغاء
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelDeal}
              className="bg-red-600 hover:bg-red-700"
            >
              تأكيد الإلغاء
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// Helper Components & Functions
function PipelineStageBadge({ stage }: { stage: PipelineStage }) {
  const stageConfig: Record<PipelineStage, { label: string; className: string }> = {
    new: { label: 'عميل جديد', className: 'bg-slate-100 text-slate-700' },
    contacted: { label: 'تم التواصل', className: 'bg-blue-100 text-blue-700' },
    gathering_info: { label: 'جمع المعلومات', className: 'bg-cyan-100 text-cyan-700' },
    awaiting_info: { label: 'بانتظار المعلومات', className: 'bg-amber-100 text-amber-700' },
    proposal_sent: { label: 'تم إرسال العرض', className: 'bg-purple-100 text-purple-700' },
    negotiation: { label: 'مفاوضات', className: 'bg-orange-100 text-orange-700' },
    deal_agreed: { label: 'تم الاتفاق', className: 'bg-emerald-100 text-emerald-700' },
    active_client: { label: 'عميل نشط', className: 'bg-green-100 text-green-700' },
    completed: { label: 'مكتمل', className: 'bg-teal-100 text-teal-700' },
    cancelled: { label: 'ملغي', className: 'bg-red-100 text-red-700' },
  };

  const config = stageConfig[stage];
  return <Badge className={config.className} variant="outline">{config.label}</Badge>;
}

function DealStageBadge({ stage }: { stage: string }) {
  const stageConfig: Record<string, { label: string; className: string }> = {
    lead: { label: 'عميل محتمل', className: 'bg-gray-100 text-gray-700' },
    qualified: { label: 'مؤهل', className: 'bg-blue-100 text-blue-700' },
    proposal: { label: 'عرض سعر', className: 'bg-purple-100 text-purple-700' },
    negotiation: { label: 'مفاوضات', className: 'bg-orange-100 text-orange-700' },
    won: { label: 'تم الفوز', className: 'bg-emerald-100 text-emerald-700' },
    lost: { label: 'خسارة', className: 'bg-red-100 text-red-700' },
  };

  const config = stageConfig[stage] || stageConfig.lead;
  return <Badge className={config.className} variant="outline">{config.label}</Badge>;
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
}
