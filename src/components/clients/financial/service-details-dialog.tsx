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
import { ClientService, AVAILABLE_SERVICES } from '@/lib/types';
import {
  Calendar,
  DollarSign,
  Briefcase,
  Edit,
  Save,
  X,
  User,
  Building,
  Play,
  PauseCircle,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const updateServiceSchema = z.object({
  service_name: z.string().min(1, 'اسم الخدمة مطلوب'),
  service_category: z.string().min(1, 'التصنيف مطلوب'),
  description: z.string().optional(),
  price: z.number().min(0).optional(),
  duration: z.string().optional(),
  status: z.enum(['pending', 'active', 'paused', 'completed', 'cancelled']),
  department: z.string().optional(),
  notes: z.string().optional(),
});

type UpdateServiceFormValues = z.infer<typeof updateServiceSchema>;

interface ServiceDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  service: ClientService;
  onUpdate?: () => void;
}

export function ServiceDetailsDialog({
  open,
  onOpenChange,
  service,
  onUpdate
}: ServiceDetailsDialogProps) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const form = useForm<UpdateServiceFormValues>({
    resolver: zodResolver(updateServiceSchema),
    defaultValues: {
      service_name: service.service_name,
      service_category: service.service_category,
      description: service.description || '',
      price: service.price || 0,
      duration: service.duration || '',
      status: service.status,
      department: service.department || '',
      notes: service.notes || '',
    },
  });

  const handleUpdate = async (values: UpdateServiceFormValues) => {
    setIsUpdating(true);
    const supabase = createClient();

    try {
      const { error } = await supabase
        .from('client_services')
        .update({
          service_name: values.service_name,
          service_category: values.service_category,
          description: values.description,
          price: values.price,
          duration: values.duration,
          status: values.status,
          department: values.department,
          notes: values.notes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', service.id);

      if (error) throw error;

      toast({
        title: 'نجح!',
        description: 'تم تحديث الخدمة بنجاح',
      });

      setIsEditing(false);
      onUpdate?.();
    } catch (error: any) {
      console.error('Error updating service:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'فشل تحديث الخدمة',
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const getCategoryLabel = (category: string) => {
    const svc = AVAILABLE_SERVICES.find(s => s.category === category || s.id === category);
    return svc?.name || category;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>تفاصيل الخدمة</DialogTitle>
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
            {/* Service Header */}
            <div className="p-6 rounded-lg bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20">
              <div className="flex items-center gap-3 mb-3">
                <Briefcase className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-2xl font-bold">{service.service_name}</h2>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <ServiceStatusBadge status={service.status} />
                <Badge variant="outline" className="bg-white dark:bg-slate-800">
                  {getCategoryLabel(service.service_category)}
                </Badge>
              </div>
            </div>

            {/* Financial & Duration Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {service.price !== null && service.price > 0 && (
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <DollarSign className="h-4 w-4" />
                    <span className="text-sm">السعر</span>
                  </div>
                  <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                    ${service.price.toFixed(0)}
                  </div>
                  {service.duration && (
                    <div className="text-xs text-muted-foreground mt-1">
                      لكل {service.duration}
                    </div>
                  )}
                </div>
              )}

              {service.start_date && (
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <Calendar className="h-4 w-4" />
                    <span className="text-sm">تاريخ البدء</span>
                  </div>
                  <div className="text-sm font-semibold">
                    {format(new Date(service.start_date), 'dd MMMM yyyy', { locale: ar })}
                  </div>
                </div>
              )}

              {service.end_date && (
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <Calendar className="h-4 w-4" />
                    <span className="text-sm">تاريخ الانتهاء</span>
                  </div>
                  <div className="text-sm font-semibold">
                    {format(new Date(service.end_date), 'dd MMMM yyyy', { locale: ar })}
                  </div>
                </div>
              )}
            </div>

            <Separator />

            {/* Details */}
            <div className="space-y-4">
              {service.description && (
                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <Briefcase className="h-4 w-4" />
                    الوصف
                  </h3>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {service.description}
                  </p>
                </div>
              )}

              {service.department && (
                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    القسم المسؤول
                  </h3>
                  <p className="text-sm text-muted-foreground">{service.department}</p>
                </div>
              )}

              {service.assigned_to && (
                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <User className="h-4 w-4" />
                    الموظف المسؤول
                  </h3>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">موظف معين</Badge>
                  </div>
                </div>
              )}

              {service.notes && (
                <div>
                  <h3 className="font-semibold mb-2">ملاحظات</h3>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {service.notes}
                  </p>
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
                  <span>{format(new Date(service.created_at), 'dd/MM/yyyy HH:mm', { locale: ar })}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>آخر تحديث</span>
                  <span>{format(new Date(service.updated_at), 'dd/MM/yyyy HH:mm', { locale: ar })}</span>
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
                name="service_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>اسم الخدمة</FormLabel>
                    <FormControl>
                      <Input {...field} />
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
                      <FormLabel>التصنيف</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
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
                      <FormLabel>الحالة</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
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
                    <FormLabel>الوصف</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="duration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المدة</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="مثال: شهر، 3 أشهر" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>القسم المسؤول</FormLabel>
                    <FormControl>
                      <Input {...field} />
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
                    <FormLabel>ملاحظات</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} />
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
  );
}

// Helper Components
function ServiceStatusBadge({ status }: { status: string }) {
  const statusConfig: Record<string, { label: string; className: string; icon: any }> = {
    pending: {
      label: 'معلقة',
      className: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
      icon: Clock
    },
    active: {
      label: 'نشطة',
      className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
      icon: Play
    },
    paused: {
      label: 'متوقفة',
      className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
      icon: PauseCircle
    },
    completed: {
      label: 'مكتملة',
      className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      icon: CheckCircle2
    },
    cancelled: {
      label: 'ملغية',
      className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
      icon: XCircle
    },
  };

  const config = statusConfig[status] || statusConfig.pending;
  const StatusIcon = config.icon;

  return (
    <Badge className={config.className} variant="outline">
      <StatusIcon className="ml-1 h-3 w-3" />
      {config.label}
    </Badge>
  );
}
