'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { useNotificationPreferences } from '@/hooks/use-notification-preferences';

interface NotificationPreferencesFormProps {
  userId: string;
}

export function NotificationPreferencesForm({ userId }: NotificationPreferencesFormProps) {
  const { preferences, isLoading, updatePreferences } = useNotificationPreferences(userId);

  if (isLoading || !preferences) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const handleToggle = (field: string, value: boolean) => {
    updatePreferences({ [field]: value } as any);
  };

  const handleSelectChange = (field: string, value: string) => {
    updatePreferences({ [field]: value } as any);
  };

  return (
    <div className="space-y-4">
      {/* Channels */}
      <Card>
        <CardHeader>
          <CardTitle>قنوات الإشعارات</CardTitle>
          <CardDescription>اختر القنوات التي تريد استقبال الإشعارات عليها</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>إشعارات داخل التطبيق</Label>
              <p className="text-sm text-muted-foreground">
                استقبال الإشعارات داخل النظام
              </p>
            </div>
            <Switch
              checked={preferences.in_app_enabled}
              onCheckedChange={(checked) => handleToggle('in_app_enabled', checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>إشعارات البريد الإلكتروني</Label>
              <p className="text-sm text-muted-foreground">
                استقبال الإشعارات عبر البريد الإلكتروني
              </p>
            </div>
            <Switch
              checked={preferences.email_enabled}
              onCheckedChange={(checked) => handleToggle('email_enabled', checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>إشعارات الدفع</Label>
              <p className="text-sm text-muted-foreground">
                استقبال إشعارات الدفع على المتصفح
              </p>
            </div>
            <Switch
              checked={preferences.push_enabled}
              onCheckedChange={(checked) => handleToggle('push_enabled', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Notification Types */}
      <Card>
        <CardHeader>
          <CardTitle>أنواع الإشعارات</CardTitle>
          <CardDescription>اختر أنواع الإشعارات التي تريد استقبالها</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>إشعارات العملاء الجدد</Label>
              <p className="text-sm text-muted-foreground">
                إشعار عند إضافة عميل جديد أو تعيينه لك
              </p>
            </div>
            <Switch
              checked={preferences.new_client_enabled}
              onCheckedChange={(checked) => handleToggle('new_client_enabled', checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>إشعارات المهام</Label>
              <p className="text-sm text-muted-foreground">
                إشعار عند تعيين مهمة جديدة لك
              </p>
            </div>
            <Switch
              checked={preferences.task_assigned_enabled}
              onCheckedChange={(checked) => handleToggle('task_assigned_enabled', checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>إشعارات تحديث الحالة</Label>
              <p className="text-sm text-muted-foreground">
                إشعار عند تغيير حالة عميل أو مهمة
              </p>
            </div>
            <Switch
              checked={preferences.status_update_enabled}
              onCheckedChange={(checked) => handleToggle('status_update_enabled', checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>إشعارات الرسائل</Label>
              <p className="text-sm text-muted-foreground">
                إشعار عند استقبال رسالة جديدة
              </p>
            </div>
            <Switch
              checked={preferences.message_enabled}
              onCheckedChange={(checked) => handleToggle('message_enabled', checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>التذكيرات</Label>
              <p className="text-sm text-muted-foreground">
                إشعارات التذكير بالمواعيد والمهام
              </p>
            </div>
            <Switch
              checked={preferences.reminder_enabled}
              onCheckedChange={(checked) => handleToggle('reminder_enabled', checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>إشعارات النظام</Label>
              <p className="text-sm text-muted-foreground">
                الإشعارات الهامة من النظام
              </p>
            </div>
            <Switch
              checked={preferences.system_enabled}
              onCheckedChange={(checked) => handleToggle('system_enabled', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Digest Settings */}
      <Card>
        <CardHeader>
          <CardTitle>ملخص الإشعارات</CardTitle>
          <CardDescription>
            استقبال ملخص دوري بدلاً من الإشعارات الفردية
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2">
            <Label>تكرار الملخص</Label>
            <Select
              value={preferences.digest_frequency || 'none'}
              onValueChange={(value) => handleSelectChange('digest_frequency', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">بدون ملخص</SelectItem>
                <SelectItem value="daily">يومياً</SelectItem>
                <SelectItem value="weekly">أسبوعياً</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              عند التفعيل، سيتم إرسال ملخص واحد بدلاً من إشعارات فردية
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Quiet Hours */}
      <Card>
        <CardHeader>
          <CardTitle>ساعات الهدوء</CardTitle>
          <CardDescription>
            لن تتلقى إشعارات خلال هذه الساعات (قريباً)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 opacity-50">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label>من الساعة</Label>
              <Select disabled>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الوقت" />
                </SelectTrigger>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>إلى الساعة</Label>
              <Select disabled>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الوقت" />
                </SelectTrigger>
              </Select>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            هذه الميزة غير متاحة حالياً
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
