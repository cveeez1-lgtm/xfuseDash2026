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
import { useToast } from '@/hooks/use-toast';
import { createClient } from '@/lib/supabase/client';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { CalendarIcon, Plus, Trash2, Upload, X, Image as ImageIcon } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ServiceCategory } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useFileUpload } from '@/hooks/supabase/use-file-upload';

const invoiceSchema = z.object({
  invoice_number: z.string().min(1, 'رقم الفاتورة مطلوب'),
  invoice_date: z.date(),
  due_date: z.date(),
  payment_terms: z.string().optional(),
  notes: z.string().optional(),
  currency: z.string().default('USD'),
});

const itemSchema = z.object({
  description: z.string().min(1, 'الوصف مطلوب'),
  category: z.string(),
  quantity: z.number().min(0.01),
  unit_price: z.number().min(0),
});

type InvoiceFormValues = z.infer<typeof invoiceSchema>;
type ItemFormValues = z.infer<typeof itemSchema>;

interface CreateInvoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  onSuccess?: () => void;
}

export function CreateInvoiceDialog({
  open,
  onOpenChange,
  clientId,
  onSuccess
}: CreateInvoiceDialogProps) {
  const { toast } = useToast();
  const [items, setItems] = useState<ItemFormValues[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentScreenshot, setPaymentScreenshot] = useState<{
    url: string;
    path: string;
  } | null>(null);

  const { upload, isUploading, remove } = useFileUpload({
    bucket: 'invoices',
    path: 'payment-screenshots',
    allowedTypes: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'],
    maxSize: 5 * 1024 * 1024, // 5MB
  });

  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      invoice_number: `INV-${Date.now()}`,
      invoice_date: new Date(),
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      currency: 'USD',
    },
  });

  const addItem = () => {
    setItems([...items, {
      description: '',
      category: 'other',
      quantity: 1,
      unit_price: 0,
    }]);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof ItemFormValues, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  };

  const handleScreenshotUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const result = await upload(file);
    if (result) {
      setPaymentScreenshot(result);
    }
  };

  const handleRemoveScreenshot = async () => {
    if (paymentScreenshot) {
      try {
        await remove(paymentScreenshot.path);
        setPaymentScreenshot(null);
      } catch (error) {
        console.error('Error removing screenshot:', error);
      }
    }
  };

  const onSubmit = async (values: InvoiceFormValues) => {
    if (items.length === 0) {
      toast({
        title: 'خطأ',
        description: 'يجب إضافة بند واحد على الأقل',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    const supabase = createClient();

    try {
      const totalAmount = calculateTotal();

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();

      // Create invoice
      const { data: invoice, error: invoiceError } = await supabase
        .from('client_invoices')
        .insert({
          client_id: clientId,
          invoice_number: values.invoice_number,
          invoice_date: values.invoice_date.toISOString().split('T')[0],
          due_date: values.due_date.toISOString().split('T')[0],
          total_amount: totalAmount,
          paid_amount: 0,
          payment_terms: values.payment_terms,
          notes: values.notes,
          currency: values.currency,
          status: 'pending',
          payment_screenshot_url: paymentScreenshot?.url || null,
          payment_screenshot_uploaded_at: paymentScreenshot ? new Date().toISOString() : null,
          payment_screenshot_uploaded_by: paymentScreenshot && user ? user.id : null,
        })
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      // Create invoice items
      const itemsData = items.map(item => ({
        invoice_id: invoice.id,
        description: item.description,
        category: item.category as ServiceCategory,
        quantity: item.quantity,
        unit_price: item.unit_price,
      }));

      const { error: itemsError } = await supabase
        .from('invoice_items')
        .insert(itemsData);

      if (itemsError) throw itemsError;

      toast({
        title: 'نجح!',
        description: 'تم إنشاء الفاتورة بنجاح',
      });

      form.reset();
      setItems([]);
      setPaymentScreenshot(null);
      onSuccess?.();
    } catch (error: any) {
      console.error('Error creating invoice:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'فشل إنشاء الفاتورة',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>إنشاء فاتورة جديدة</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Invoice Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="invoice_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>رقم الفاتورة</FormLabel>
                    <FormControl>
                      <Input {...field} />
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
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                name="invoice_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>تاريخ الفاتورة</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              'w-full pl-3 text-left font-normal',
                              !field.value && 'text-muted-foreground'
                            )}
                          >
                            {field.value ? (
                              format(field.value, 'PPP', { locale: ar })
                            ) : (
                              <span>اختر التاريخ</span>
                            )}
                            <CalendarIcon className="mr-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="due_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>تاريخ الاستحقاق</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              'w-full pl-3 text-left font-normal',
                              !field.value && 'text-muted-foreground'
                            )}
                          >
                            {field.value ? (
                              format(field.value, 'PPP', { locale: ar })
                            ) : (
                              <span>اختر التاريخ</span>
                            )}
                            <CalendarIcon className="mr-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Invoice Items */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">بنود الفاتورة</h3>
                <Button type="button" onClick={addItem} variant="outline" size="sm">
                  <Plus className="ml-2 h-4 w-4" />
                  إضافة بند
                </Button>
              </div>

              {items.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 p-4 rounded-lg border">
                  <div className="col-span-4">
                    <Input
                      placeholder="الوصف"
                      value={item.description}
                      onChange={(e) => updateItem(index, 'description', e.target.value)}
                    />
                  </div>
                  <div className="col-span-2">
                    <Select
                      value={item.category}
                      onValueChange={(value) => updateItem(index, 'category', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ads">إعلانات</SelectItem>
                        <SelectItem value="content">محتوى</SelectItem>
                        <SelectItem value="design">تصميم</SelectItem>
                        <SelectItem value="social_media">سوشيال ميديا</SelectItem>
                        <SelectItem value="strategy">استراتيجية</SelectItem>
                        <SelectItem value="video">فيديو</SelectItem>
                        <SelectItem value="other">أخرى</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      placeholder="الكمية"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      placeholder="السعر"
                      value={item.unit_price}
                      onChange={(e) => updateItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div className="col-span-1 flex items-center">
                    <span className="text-sm font-semibold">
                      {(item.quantity * item.unit_price).toFixed(2)}
                    </span>
                  </div>
                  <div className="col-span-1 flex items-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeItem(index)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}

              {items.length > 0 && (
                <div className="flex justify-end p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <div className="text-lg font-bold">
                    الإجمالي: {calculateTotal().toFixed(2)} {form.watch('currency')}
                  </div>
                </div>
              )}
            </div>

            {/* Additional Fields */}
            <FormField
              control={form.control}
              name="payment_terms"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>شروط الدفع (اختياري)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="مثال: الدفع خلال 30 يوم" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ملاحظات (اختياري)</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Payment Screenshot Upload */}
            <div className="space-y-2">
              <FormLabel>رفع صورة إثبات الدفع (اختياري)</FormLabel>
              <div className="flex flex-col gap-3">
                {!paymentScreenshot ? (
                  <div className="flex items-center gap-2">
                    <Input
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/webp"
                      onChange={handleScreenshotUpload}
                      disabled={isUploading || isSubmitting}
                      className="hidden"
                      id="payment-screenshot-upload"
                    />
                    <label htmlFor="payment-screenshot-upload">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isUploading || isSubmitting}
                        asChild
                      >
                        <span className="flex items-center cursor-pointer">
                          {isUploading ? (
                            <>
                              <span className="animate-spin mr-2">⏳</span>
                              جاري الرفع...
                            </>
                          ) : (
                            <>
                              <Upload className="ml-2 h-4 w-4" />
                              رفع صورة الدفع
                            </>
                          )}
                        </span>
                      </Button>
                    </label>
                    <span className="text-sm text-muted-foreground">
                      PNG, JPG أو WEBP (بحد أقصى 5MB)
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-3 border rounded-lg bg-slate-50 dark:bg-slate-800">
                    <ImageIcon className="h-8 w-8 text-emerald-600" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                        ✓ تم رفع صورة الدفع بنجاح
                      </p>
                      <p className="text-xs text-muted-foreground">
                        سيتم حفظها مع الفاتورة
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveScreenshot}
                      disabled={isSubmitting}
                    >
                      <X className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                إلغاء
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'جاري الإنشاء...' : 'إنشاء الفاتورة'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
