'use client';

import { useState, useEffect } from 'react';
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
  FormDescription,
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
import { CalendarIcon } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AVAILABLE_SERVICES, type UserBasic } from '@/lib/types';
import { cn } from '@/lib/utils';

const serviceSchema = z.object({
  service_name: z.string().min(1, 'اسم الخدمة مطلوب'),
  service_category: z.string().min(1, 'التصنيف مطلوب'),
  description: z.string().optional(),
  price: z.number().min(0, 'السعر يجب أن يكون أكبر من أو يساوي 0').optional(),
  duration: z.string().optional(),
  status: z.enum(['pending', 'active', 'paused', 'completed', 'cancelled']).default('pending'),
  start_date: z.date().optional(),
  end_date: z.date().optional(),
  assigned_to: z.string().optional(),
  department: z.string().optional(),
  notes: z.string().optional(),
});

type ServiceFormValues = z.infer<typeof serviceSchema>;

interface CreateServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  onSuccess?: () => void;
}

export function CreateServiceDialog({
  open,
  onOpenChange,
  clientId,
  onSuccess
}: CreateServiceDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [users, setUsers] = useState<UserBasic[]>([]);

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      service_name: '',
      service_category: '',
      status: 'pending',
      price: 0,
      assigned_to: '',
    },
  });

  const selectedCategory = form.watch('service_category');

  // Fetch active users
  useEffect(() => {
    const fetchUsers = async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('users')
        .select('id, name, email, role')
        .eq('active', true)
        .order('name');

      if (!error && data) {
        setUsers(data);
      }
    };

    if (open) {
      fetchUsers();
    }
  }, [open]);

  const onSubmit = async (values: ServiceFormValues) => {
    setIsSubmitting(true);
    const supabase = createClient();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('يجب تسجيل الدخول');

      const { error } = await supabase
        .from('client_services')
        .insert({
          client_id: clientId,
          service_name: values.service_name,
          service_category: values.service_category,
          description: values.description,
          price: values.price || 0,
          duration: values.duration,
          status: values.status,
          start_date: values.start_date?.toISOString().split('T')[0],
          end_date: values.end_date?.toISOString().split('T')[0],
          assigned_to: values.assigned_to || null,
          department: values.department,
          notes: values.notes,
          created_by: user.id,
        });

      if (error) throw error;

      toast({
        title: 'نجح!',
        description: 'تم إضافة الخدمة بنجاح',
      });

      form.reset();
      onSuccess?.();
    } catch (error: any) {
      console.error('Error creating service:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'فشل إضافة الخدمة',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleServiceSelect = (serviceId: string) => {
    const service = AVAILABLE_SERVICES.find(s => s.id === serviceId);
    if (service) {
      form.setValue('service_name', service.name);
      form.setValue('service_category', service.category);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>إضافة خدمة جديدة</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Quick Service Selection */}
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-3">
              <label className="text-sm font-medium">اختيار سريع من الخدمات المتاحة</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {AVAILABLE_SERVICES.map(service => (
                  <Button
                    key={service.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    className={cn(
                      "text-xs justify-start",
                      selectedCategory === service.category && "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20"
                    )}
                    onClick={() => handleServiceSelect(service.id)}
                  >
                    {service.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* Basic Info */}
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="service_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>اسم الخدمة *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="مثال: إدارة سوشيال ميديا" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="service_category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>التصنيف *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر التصنيف" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="market_research">بحث سوقي</SelectItem>
                          <SelectItem value="branding">هوية بصرية</SelectItem>
                          <SelectItem value="social_media">سوشيال ميديا</SelectItem>
                          <SelectItem value="paid_ads">إعلانات ممولة</SelectItem>
                          <SelectItem value="content_creation">محتوى إبداعي</SelectItem>
                          <SelectItem value="video_production">إنتاج فيديو</SelectItem>
                          <SelectItem value="funnel_automation">فنل واتوميشن</SelectItem>
                          <SelectItem value="consulting">استشارات</SelectItem>
                          <SelectItem value="other">أخرى</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الحالة *</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="pending">معلقة</SelectItem>
                          <SelectItem value="active">نشطة</SelectItem>
                          <SelectItem value="paused">متوقفة</SelectItem>
                          <SelectItem value="completed">مكتملة</SelectItem>
                          <SelectItem value="cancelled">ملغية</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>وصف الخدمة (اختياري)</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} placeholder="وصف تفصيلي للخدمة المقدمة..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Pricing & Duration */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>السعر (USD)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormDescription>القيمة الشهرية أو الإجمالية حسب المدة</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="duration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المدة (اختياري)</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="مثال: شهر، 3 أشهر، سنة" />
                      </FormControl>
                      <FormDescription>المدة الزمنية للخدمة</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="start_date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>تاريخ البدء (اختياري)</FormLabel>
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
                  name="end_date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>تاريخ الانتهاء (اختياري)</FormLabel>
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
            </div>

            {/* Additional Info */}
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="assigned_to"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>الشخص المسؤول عن إتمام الخدمة (اختياري)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر الشخص المسؤول" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.name} ({user.role})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>اختر المسؤول عن تنفيذ وإتمام هذه الخدمة</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>القسم المسؤول (اختياري)</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="مثال: التسويق، التصميم، المحتوى" />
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
                      <Textarea {...field} rows={3} placeholder="أي ملاحظات إضافية..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
                {isSubmitting ? 'جاري الإضافة...' : 'إضافة الخدمة'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
