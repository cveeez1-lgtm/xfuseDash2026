'use client';

import { useState, useMemo } from 'react';
import { Holiday, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { format, isAfter, isBefore, isToday, addDays, differenceInDays, startOfYear, endOfYear, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import { CalendarIcon, PlusCircle, Trash2, Edit, Calendar as CalendarDays, Clock, Gift, Star, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface Props {
  currentUser: User;
  holidays: Holiday[];
  onRefetch: () => void;
}

// أنواع العطلات
const holidayTypes = [
  { value: 'religious', label: 'عطلة دينية', icon: Star, color: 'bg-purple-100 text-purple-700' },
  { value: 'national', label: 'عطلة وطنية', icon: Gift, color: 'bg-green-100 text-green-700' },
  { value: 'company', label: 'عطلة شركة', icon: CalendarDays, color: 'bg-blue-100 text-blue-700' },
  { value: 'other', label: 'أخرى', icon: CalendarIcon, color: 'bg-gray-100 text-gray-700' },
];

export default function HolidayManagement({ currentUser, holidays, onRefetch }: Props) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<Holiday | null>(null);
  const [holidayName, setHolidayName] = useState('');
  const [holidayDate, setHolidayDate] = useState<Date>();
  const [holidayEndDate, setHolidayEndDate] = useState<Date>();
  const [holidayDescription, setHolidayDescription] = useState('');
  const [holidayType, setHolidayType] = useState('national');
  const [isRecurring, setIsRecurring] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [viewYear, setViewYear] = useState(new Date().getFullYear());
  const { toast } = useToast();
  const supabase = createBrowserClient();

  // تصفية العطلات حسب السنة
  const filteredHolidays = useMemo(() => {
    return holidays.filter(h => {
      const date = new Date(h.date);
      return date.getFullYear() === viewYear;
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [holidays, viewYear]);

  // إحصائيات
  const stats = useMemo(() => {
    const now = new Date();
    const upcoming = filteredHolidays.filter(h => isAfter(new Date(h.date), now));
    const passed = filteredHolidays.filter(h => isBefore(new Date(h.date), now));
    const todayHoliday = filteredHolidays.find(h => isToday(new Date(h.date)));
    const nextHoliday = upcoming[0];
    const daysToNext = nextHoliday ? differenceInDays(new Date(nextHoliday.date), now) : null;

    // حساب إجمالي أيام العطل
    let totalDays = 0;
    filteredHolidays.forEach(h => {
      if (h.end_date) {
        totalDays += differenceInDays(new Date(h.end_date), new Date(h.date)) + 1;
      } else {
        totalDays += 1;
      }
    });

    return { upcoming: upcoming.length, passed: passed.length, todayHoliday, nextHoliday, daysToNext, totalDays };
  }, [filteredHolidays]);

  const resetForm = () => {
    setHolidayName('');
    setHolidayDate(undefined);
    setHolidayEndDate(undefined);
    setHolidayDescription('');
    setHolidayType('national');
    setIsRecurring(false);
    setEditingHoliday(null);
  };

  const handleOpenDialog = (holiday?: Holiday) => {
    if (holiday) {
      setEditingHoliday(holiday);
      setHolidayName(holiday.name);
      setHolidayDate(new Date(holiday.date));
      setHolidayEndDate(holiday.end_date ? new Date(holiday.end_date) : undefined);
      setHolidayDescription(holiday.description || '');
      setHolidayType(holiday.type || 'national');
      setIsRecurring(holiday.is_recurring || false);
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };

  const handleSaveHoliday = async () => {
    if (!holidayName || !holidayDate) {
      toast({
        title: 'خطأ',
        description: 'يرجى ملء جميع الحقول المطلوبة',
        variant: 'destructive',
      });
      return;
    }

    // التحقق من تداخل التواريخ
    if (holidayEndDate && isBefore(holidayEndDate, holidayDate)) {
      toast({
        title: 'خطأ',
        description: 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      const holidayData = {
        name: holidayName,
        date: format(holidayDate, 'yyyy-MM-dd'),
        end_date: holidayEndDate ? format(holidayEndDate, 'yyyy-MM-dd') : null,
        description: holidayDescription || null,
        type: holidayType,
        is_recurring: isRecurring,
        created_by: currentUser.id,
      };

      if (editingHoliday) {
        const { error } = await supabase
          .from('holidays')
          .update(holidayData)
          .eq('id', editingHoliday.id);

        if (error) throw error;
        toast({ title: 'تم التحديث', description: 'تم تحديث العطلة بنجاح' });
      } else {
        const { error } = await supabase
          .from('holidays')
          .insert(holidayData);

        if (error) throw error;
        toast({ title: 'تم الحفظ', description: 'تم إضافة العطلة بنجاح' });
      }

      onRefetch();
      setDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل حفظ العطلة',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه العطلة؟')) return;

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('holidays')
        .delete()
        .eq('id', id);

      if (error) throw error;

      onRefetch();
      toast({ title: 'تم الحذف', description: 'تم حذف العطلة بنجاح' });
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل حذف العطلة',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getHolidayType = (type?: string) => {
    return holidayTypes.find(t => t.value === type) || holidayTypes[3];
  };

  return (
    <div className="space-y-6">
      {/* بطاقات الإحصائيات */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-blue-100">
                <CalendarDays className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">إجمالي العطلات</p>
                <p className="text-2xl font-bold">{filteredHolidays.length}</p>
                <p className="text-xs text-muted-foreground">{stats.totalDays} يوم</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-green-100">
                <Clock className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">عطلات قادمة</p>
                <p className="text-2xl font-bold">{stats.upcoming}</p>
                {stats.daysToNext !== null && (
                  <p className="text-xs text-muted-foreground">
                    التالية بعد {stats.daysToNext} يوم
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-gray-100">
                <CalendarIcon className="h-6 w-6 text-gray-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">عطلات منقضية</p>
                <p className="text-2xl font-bold">{stats.passed}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={stats.todayHoliday ? 'border-primary' : ''}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className={cn(
                "p-3 rounded-full",
                stats.todayHoliday ? "bg-primary/20" : "bg-orange-100"
              )}>
                <Gift className={cn(
                  "h-6 w-6",
                  stats.todayHoliday ? "text-primary" : "text-orange-600"
                )} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">اليوم</p>
                {stats.todayHoliday ? (
                  <p className="text-lg font-bold text-primary">{stats.todayHoliday.name}</p>
                ) : (
                  <p className="text-sm text-muted-foreground">لا توجد عطلة</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* القائمة الرئيسية */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>إدارة العطلات الرسمية</CardTitle>
              <CardDescription>إضافة وإدارة أيام العطل الرسمية</CardDescription>
            </div>
            <div className="flex items-center gap-4">
              {/* تنقل السنة */}
              <div className="flex items-center gap-2 border rounded-lg px-2">
                <Button variant="ghost" size="icon" onClick={() => setViewYear(y => y - 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <span className="font-semibold px-2">{viewYear}</span>
                <Button variant="ghost" size="icon" onClick={() => setViewYear(y => y + 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </div>

              <Button onClick={() => handleOpenDialog()} disabled={isLoading}>
                <PlusCircle className="h-4 w-4 ml-2" />
                إضافة عطلة
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredHolidays.length > 0 ? (
            <div className="space-y-3">
              {filteredHolidays.map((holiday) => {
                const typeInfo = getHolidayType(holiday.type);
                const TypeIcon = typeInfo.icon;
                const isPast = isBefore(new Date(holiday.date), new Date()) && !isToday(new Date(holiday.date));
                const isHolidayToday = isToday(new Date(holiday.date));
                const daysCount = holiday.end_date 
                  ? differenceInDays(new Date(holiday.end_date), new Date(holiday.date)) + 1 
                  : 1;

                return (
                  <div
                    key={holiday.id}
                    className={cn(
                      "flex items-center justify-between rounded-lg border p-4 transition-colors",
                      isHolidayToday && "border-primary bg-primary/5",
                      isPast && "opacity-60"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn("p-3 rounded-full", typeInfo.color.split(' ')[0])}>
                        <TypeIcon className={cn("h-5 w-5", typeInfo.color.split(' ')[1])} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{holiday.name}</p>
                          <Badge variant="outline" className={typeInfo.color}>
                            {typeInfo.label}
                          </Badge>
                          {holiday.is_recurring && (
                            <Badge variant="secondary">سنوية</Badge>
                          )}
                          {isHolidayToday && (
                            <Badge className="bg-primary">اليوم</Badge>
                          )}
                          {daysCount > 1 && (
                            <Badge variant="outline">{daysCount} أيام</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          <CalendarIcon className="inline h-3 w-3 ml-1" />
                          {format(new Date(holiday.date), 'EEEE، dd MMMM yyyy', { locale: ar })}
                          {holiday.end_date && (
                            <span> - {format(new Date(holiday.end_date), 'dd MMMM yyyy', { locale: ar })}</span>
                          )}
                        </p>
                        {holiday.description && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {holiday.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenDialog(holiday)}
                        disabled={isLoading}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => handleDelete(holiday.id)}
                        disabled={isLoading}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              <CalendarDays className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium">لا توجد عطلات في {viewYear}</p>
              <p className="text-sm">أضف عطلة جديدة للبدء</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog إضافة/تعديل */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingHoliday ? 'تعديل العطلة' : 'إضافة عطلة رسمية'}
            </DialogTitle>
            <DialogDescription>
              {editingHoliday ? 'قم بتعديل بيانات العطلة' : 'أدخل بيانات العطلة الجديدة'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="holiday-name">اسم العطلة *</Label>
              <Input
                id="holiday-name"
                value={holidayName}
                onChange={(e) => setHolidayName(e.target.value)}
                placeholder="مثال: عيد الفطر"
              />
            </div>

            <div className="space-y-2">
              <Label>نوع العطلة</Label>
              <Select value={holidayType} onValueChange={setHolidayType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {holidayTypes.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center gap-2">
                        <type.icon className="h-4 w-4" />
                        {type.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>تاريخ البداية *</Label>
                <Calendar
                  mode="single"
                  selected={holidayDate}
                  onSelect={setHolidayDate}
                  locale={ar}
                  className="rounded-md border"
                />
              </div>
              <div className="space-y-2">
                <Label>تاريخ النهاية (للعطلات الممتدة)</Label>
                <Calendar
                  mode="single"
                  selected={holidayEndDate}
                  onSelect={setHolidayEndDate}
                  locale={ar}
                  disabled={(date) => holidayDate ? isBefore(date, holidayDate) : false}
                  className="rounded-md border"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <Label>عطلة سنوية متكررة</Label>
                <p className="text-sm text-muted-foreground">
                  تتكرر تلقائياً كل سنة في نفس التاريخ
                </p>
              </div>
              <Switch
                checked={isRecurring}
                onCheckedChange={setIsRecurring}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="holiday-description">الوصف (اختياري)</Label>
              <Textarea
                id="holiday-description"
                value={holidayDescription}
                onChange={(e) => setHolidayDescription(e.target.value)}
                placeholder="وصف العطلة..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={isLoading}>إلغاء</Button>
            </DialogClose>
            <Button onClick={handleSaveHoliday} disabled={isLoading}>
              {isLoading ? 'جاري الحفظ...' : (editingHoliday ? 'تحديث' : 'حفظ')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
