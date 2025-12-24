'use client';

import { useState, useEffect } from 'react';
import { User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Settings, Clock, Calendar, Save, RotateCcw } from 'lucide-react';

interface AttendanceSettings {
  id: string;
  check_in_start_time: string;
  check_in_end_time: string;
  shift_start_time: string;
  shift_end_time: string;
  late_threshold_minutes: number;
  early_checkout_threshold_minutes: number;
  overtime_start_minutes: number;
  work_days: number[];
  auto_checkout_enabled: boolean;
  auto_checkout_time: string;
}

interface Props {
  currentUser: User;
}

const DAYS = [
  { value: 0, label: 'الأحد' },
  { value: 1, label: 'الإثنين' },
  { value: 2, label: 'الثلاثاء' },
  { value: 3, label: 'الأربعاء' },
  { value: 4, label: 'الخميس' },
  { value: 5, label: 'الجمعة' },
  { value: 6, label: 'السبت' },
];

export default function AttendanceSettingsComponent({ currentUser }: Props) {
  const [settings, setSettings] = useState<AttendanceSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const supabase = createBrowserClient();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('attendance_settings')
        .select('*')
        .limit(1)
        .single();

      if (error) throw error;

      if (data) {
        setSettings({
          ...data,
          work_days: Array.isArray(data.work_days) ? data.work_days : JSON.parse(data.work_days),
        });
      }
    } catch (error: any) {
      console.error('Error loading settings:', error);
      toast({
        title: 'خطأ',
        description: 'فشل تحميل الإعدادات',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!settings) return;

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('attendance_settings')
        .update({
          check_in_start_time: settings.check_in_start_time,
          check_in_end_time: settings.check_in_end_time,
          shift_start_time: settings.shift_start_time,
          shift_end_time: settings.shift_end_time,
          late_threshold_minutes: settings.late_threshold_minutes,
          early_checkout_threshold_minutes: settings.early_checkout_threshold_minutes,
          overtime_start_minutes: settings.overtime_start_minutes,
          work_days: settings.work_days,
          auto_checkout_enabled: settings.auto_checkout_enabled,
          auto_checkout_time: settings.auto_checkout_time,
          updated_by: currentUser.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', settings.id);

      if (error) throw error;

      toast({
        title: 'تم الحفظ',
        description: 'تم حفظ إعدادات الحضور بنجاح',
      });

      // Reload settings to get updated data
      await loadSettings();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل حفظ الإعدادات',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    loadSettings();
    toast({
      title: 'تم الإلغاء',
      description: 'تم إلغاء التغييرات',
    });
  };

  const toggleWorkDay = (dayValue: number) => {
    if (!settings) return;

    const newWorkDays = settings.work_days.includes(dayValue)
      ? settings.work_days.filter(d => d !== dayValue)
      : [...settings.work_days, dayValue].sort();

    setSettings({ ...settings, work_days: newWorkDays });
  };

  if (currentUser.role !== 'admin') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>إعدادات الحضور</CardTitle>
          <CardDescription>عرض إعدادات نظام الحضور</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="py-8 text-center text-muted-foreground">
            فقط المدراء يمكنهم تعديل إعدادات الحضور
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading || !settings) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>إعدادات الحضور</CardTitle>
          <CardDescription>جاري التحميل...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="py-8 text-center text-muted-foreground">
            جاري تحميل الإعدادات...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                إعدادات نظام الحضور
              </CardTitle>
              <CardDescription>
                تخصيص أوقات الحضور والانصراف وأيام العمل
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleReset} disabled={isSaving}>
                <RotateCcw className="ml-2 h-4 w-4" />
                إلغاء
              </Button>
              <Button onClick={handleSave} disabled={isSaving}>
                <Save className="ml-2 h-4 w-4" />
                {isSaving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Check-in Times */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-semibold">أوقات تسجيل الحضور</h3>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="check-in-start">بداية وقت الحضور</Label>
                <Input
                  id="check-in-start"
                  type="time"
                  value={settings.check_in_start_time}
                  onChange={(e) => setSettings({ ...settings, check_in_start_time: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  أول وقت يمكن للموظف تسجيل الحضور فيه
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="check-in-end">نهاية وقت الحضور</Label>
                <Input
                  id="check-in-end"
                  type="time"
                  value={settings.check_in_end_time}
                  onChange={(e) => setSettings({ ...settings, check_in_end_time: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  آخر وقت لتسجيل الحضور بدون تأخير
                </p>
              </div>
            </div>
          </div>

          {/* Shift Times */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-semibold">أوقات الدوام الرسمي</h3>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="shift-start">بداية الدوام</Label>
                <Input
                  id="shift-start"
                  type="time"
                  value={settings.shift_start_time}
                  onChange={(e) => setSettings({ ...settings, shift_start_time: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  وقت بداية الدوام الرسمي
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="shift-end">نهاية الدوام</Label>
                <Input
                  id="shift-end"
                  type="time"
                  value={settings.shift_end_time}
                  onChange={(e) => setSettings({ ...settings, shift_end_time: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  وقت نهاية الدوام الرسمي
                </p>
              </div>
            </div>
          </div>

          {/* Thresholds */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">إعدادات التأخير والوقت الإضافي</h3>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="late-threshold">حد التأخير (بالدقائق)</Label>
                <Input
                  id="late-threshold"
                  type="number"
                  min="0"
                  value={settings.late_threshold_minutes}
                  onChange={(e) => setSettings({ ...settings, late_threshold_minutes: parseInt(e.target.value) || 0 })}
                />
                <p className="text-xs text-muted-foreground">
                  التأخير المسموح قبل احتسابه كتأخير رسمي
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="early-checkout">الانصراف المبكر (بالدقائق)</Label>
                <Input
                  id="early-checkout"
                  type="number"
                  min="0"
                  value={settings.early_checkout_threshold_minutes}
                  onChange={(e) => setSettings({ ...settings, early_checkout_threshold_minutes: parseInt(e.target.value) || 0 })}
                />
                <p className="text-xs text-muted-foreground">
                  الحد الأدنى للانصراف المبكر
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="overtime-start">بداية الوقت الإضافي (بالدقائق)</Label>
                <Input
                  id="overtime-start"
                  type="number"
                  min="0"
                  value={settings.overtime_start_minutes}
                  onChange={(e) => setSettings({ ...settings, overtime_start_minutes: parseInt(e.target.value) || 0 })}
                />
                <p className="text-xs text-muted-foreground">
                  الوقت بعد نهاية الدوام لبداية احتساب الوقت الإضافي
                </p>
              </div>
            </div>
          </div>

          {/* Work Days */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-semibold">أيام العمل</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              {DAYS.map((day) => (
                <div
                  key={day.value}
                  onClick={() => toggleWorkDay(day.value)}
                  className={`
                    flex items-center justify-center p-3 rounded-lg border-2 cursor-pointer transition-all
                    ${settings.work_days.includes(day.value)
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-gray-200 hover:border-gray-300'
                    }
                  `}
                >
                  {day.label}
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              اضغط على اليوم لتفعيله أو إلغاء تفعيله كيوم عمل
            </p>
          </div>

          {/* Auto Checkout */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">الانصراف التلقائي</h3>
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <Label htmlFor="auto-checkout">تفعيل الانصراف التلقائي</Label>
                <p className="text-sm text-muted-foreground">
                  تسجيل انصراف تلقائي للموظفين الذين لم يسجلوا انصرافهم
                </p>
              </div>
              <Switch
                id="auto-checkout"
                checked={settings.auto_checkout_enabled}
                onCheckedChange={(checked) => setSettings({ ...settings, auto_checkout_enabled: checked })}
              />
            </div>
            {settings.auto_checkout_enabled && (
              <div className="space-y-2">
                <Label htmlFor="auto-checkout-time">وقت الانصراف التلقائي</Label>
                <Input
                  id="auto-checkout-time"
                  type="time"
                  value={settings.auto_checkout_time}
                  onChange={(e) => setSettings({ ...settings, auto_checkout_time: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  الوقت الذي سيتم فيه تسجيل الانصراف تلقائياً
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Preview Card */}
      <Card className="border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-lg">معاينة الإعدادات</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="grid gap-2 md:grid-cols-2">
            <div>
              <span className="font-medium">وقت تسجيل الحضور:</span>
              <span className="mr-2">{settings.check_in_start_time} - {settings.check_in_end_time}</span>
            </div>
            <div>
              <span className="font-medium">وقت الدوام:</span>
              <span className="mr-2">{settings.shift_start_time} - {settings.shift_end_time}</span>
            </div>
            <div>
              <span className="font-medium">أيام العمل:</span>
              <span className="mr-2">
                {settings.work_days.map(d => DAYS.find(day => day.value === d)?.label).join(', ')}
              </span>
            </div>
            <div>
              <span className="font-medium">حد التأخير:</span>
              <span className="mr-2">{settings.late_threshold_minutes} دقيقة</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
