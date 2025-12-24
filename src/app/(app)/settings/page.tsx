'use client';

import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Settings as SettingsIcon,
  Bell,
  Shield,
  Palette,
  Globe,
  Save,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createBrowserClient } from '@/lib/supabase/client';
import { NotificationPreferencesForm } from '@/components/notifications/notification-preferences-form';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('general');
  const [userId, setUserId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const getUserId = async () => {
      const supabase = createBrowserClient();
      const { data: { user: authUser } } = await supabase.auth.getUser();

      if (authUser) {
        const { data: user } = await supabase
          .from('users')
          .select('id')
          .eq('uid', authUser.id)
          .single();

        if (user) {
          setUserId(user.id);
        }
      }
    };

    getUserId();
  }, []);

  const handleSave = () => {
    toast({
      title: 'تم الحفظ',
      description: 'تم حفظ الإعدادات بنجاح',
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="الإعدادات"
        description="إدارة إعدادات النظام والتفضيلات"
      >
        <Button onClick={handleSave}>
          <Save className="ml-2 h-4 w-4" />
          حفظ التغييرات
        </Button>
      </PageHeader>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general">
            <SettingsIcon className="ml-2 h-4 w-4" />
            عام
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="ml-2 h-4 w-4" />
            الإشعارات
          </TabsTrigger>
          <TabsTrigger value="appearance">
            <Palette className="ml-2 h-4 w-4" />
            المظهر
          </TabsTrigger>
          <TabsTrigger value="security">
            <Shield className="ml-2 h-4 w-4" />
            الأمان
          </TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>معلومات الشركة</CardTitle>
              <CardDescription>
                معلومات أساسية عن الشركة
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="company-name">اسم الشركة</Label>
                <Input
                  id="company-name"
                  defaultValue="XFuse Marketing"
                  placeholder="اسم الشركة"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-email">البريد الإلكتروني</Label>
                <Input
                  id="company-email"
                  type="email"
                  defaultValue="info@xfuse.com"
                  placeholder="البريد الإلكتروني"
                  dir="ltr"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-phone">رقم الهاتف</Label>
                <Input
                  id="company-phone"
                  defaultValue="+966 50 000 0000"
                  placeholder="رقم الهاتف"
                  dir="ltr"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-address">العنوان</Label>
                <Input
                  id="company-address"
                  defaultValue="الرياض، المملكة العربية السعودية"
                  placeholder="العنوان"
                />
              </div>

              <Separator className="my-4" />

              <div className="space-y-2">
                <Label htmlFor="timezone">المنطقة الزمنية</Label>
                <Select defaultValue="asia-riyadh">
                  <SelectTrigger id="timezone">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="asia-riyadh">
                      (GMT+3) الرياض
                    </SelectItem>
                    <SelectItem value="asia-dubai">
                      (GMT+4) دبي
                    </SelectItem>
                    <SelectItem value="asia-cairo">
                      (GMT+2) القاهرة
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency">العملة</Label>
                <Select defaultValue="sar">
                  <SelectTrigger id="currency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sar">ريال سعودي (SAR)</SelectItem>
                    <SelectItem value="aed">درهم إماراتي (AED)</SelectItem>
                    <SelectItem value="egp">جنيه مصري (EGP)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Settings */}
        <TabsContent value="notifications" className="space-y-4">
          {userId ? (
            <NotificationPreferencesForm userId={userId} />
          ) : (
            <Card>
              <CardContent className="flex items-center justify-center py-12">
                <p className="text-muted-foreground">جاري التحميل...</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Appearance Settings */}
        <TabsContent value="appearance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>المظهر والثيم</CardTitle>
              <CardDescription>
                تخصيص شكل ومظهر النظام
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>السمة (Theme)</Label>
                <Select defaultValue="light">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">فاتح</SelectItem>
                    <SelectItem value="dark">داكن</SelectItem>
                    <SelectItem value="system">تلقائي (حسب النظام)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>اللغة</Label>
                <Select defaultValue="ar">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ar">
                      <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4" />
                        العربية
                      </div>
                    </SelectItem>
                    <SelectItem value="en">
                      <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4" />
                        English
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>وضع الكثافة العالية</Label>
                  <p className="text-sm text-muted-foreground">
                    عرض المزيد من المحتوى في الشاشة
                  </p>
                </div>
                <Switch />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>الرسوم المتحركة</Label>
                  <p className="text-sm text-muted-foreground">
                    تفعيل الحركات والانتقالات
                  </p>
                </div>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Settings */}
        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>الأمان والخصوصية</CardTitle>
              <CardDescription>
                إعدادات الأمان وحماية البيانات
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>المصادقة الثنائية (2FA)</Label>
                  <p className="text-sm text-muted-foreground">
                    طبقة أمان إضافية لحسابك
                  </p>
                </div>
                <Switch />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>تسجيل النشاطات</Label>
                  <p className="text-sm text-muted-foreground">
                    تتبع جميع الأنشطة في النظام
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>مدة الجلسة</Label>
                <Select defaultValue="30">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 دقيقة</SelectItem>
                    <SelectItem value="30">30 دقيقة</SelectItem>
                    <SelectItem value="60">ساعة واحدة</SelectItem>
                    <SelectItem value="1440">24 ساعة</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  مدة بقاء الجلسة نشطة
                </p>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>تشفير البيانات</Label>
                  <p className="text-sm text-muted-foreground">
                    تشفير البيانات الحساسة
                  </p>
                </div>
                <Switch defaultChecked disabled />
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-red-600">منطقة الخطر</Label>
                <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                  <p className="text-sm text-red-900 mb-3">
                    حذف جميع البيانات سيؤدي إلى فقدان دائم لجميع المعلومات
                  </p>
                  <Button variant="destructive" size="sm">
                    حذف جميع البيانات
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
