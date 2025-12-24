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
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import {
  User,
  Mail,
  Phone,
  Lock,
  Upload,
  Save,
  Camera,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createBrowserClient } from '@/lib/supabase/client';
import { useFileUpload } from '@/hooks/supabase';

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState('general');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const { toast } = useToast();
  const supabase = createBrowserClient();

  const { upload, isUploading, progress } = useFileUpload({
    bucket: 'avatars',
    path: 'users',
    maxSize: 5 * 1024 * 1024,
    allowedTypes: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'],
    onSuccess: (url) => {
      setAvatarPreview(url);
      toast({
        title: 'تم رفع الصورة',
        description: 'تم تحديث صورتك الشخصية بنجاح',
      });
    },
  });

  useEffect(() => {
    const fetchCurrentUser = async () => {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      if (authUser) {
        const { data } = await supabase
          .from('users')
          .select('*')
          .eq('uid', authUser.id)
          .single();
        if (data) {
          setCurrentUser(data);
          setAvatarPreview(data.photo_url);
        }
      }
    };
    fetchCurrentUser();
  }, []);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await upload(file);
    }
  };

  const handleSave = () => {
    toast({
      title: 'تم الحفظ',
      description: 'تم حفظ التغييرات بنجاح',
    });
  };

  const handleChangePassword = () => {
    toast({
      title: 'تم إرسال رابط',
      description: 'تم إرسال رابط تغيير كلمة المرور إلى بريدك الإلكتروني',
    });
  };

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">جاري التحميل...</div>
      </div>
    );
  }

  const initials = currentUser.full_name
    ? currentUser.full_name
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="الملف الشخصي"
        description="إدارة معلوماتك الشخصية وإعداداتك"
      >
        <Button onClick={handleSave}>
          <Save className="ml-2 h-4 w-4" />
          حفظ التغييرات
        </Button>
      </PageHeader>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Profile Card */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>الصورة الشخصية</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-4">
            <div className="relative">
              <Avatar className="h-32 w-32">
                <AvatarImage src={avatarPreview || undefined} />
                <AvatarFallback className="text-3xl">{initials}</AvatarFallback>
              </Avatar>
              <label
                htmlFor="avatar-upload"
                className="absolute bottom-0 right-0 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90"
              >
                <Camera className="h-5 w-5" />
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                  disabled={isUploading}
                />
              </label>
            </div>

            {isUploading && (
              <div className="w-full space-y-2">
                <div className="text-sm text-center text-muted-foreground">
                  جاري الرفع... {progress}%
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="text-center">
              <h3 className="text-lg font-semibold">{currentUser.full_name}</h3>
              <p className="text-sm text-muted-foreground">{currentUser.email}</p>
              <p className="mt-2 text-sm">
                <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  {currentUser.role === 'admin' && 'مدير'}
                  {currentUser.role === 'pr' && 'علاقات عامة'}
                  {currentUser.role === 'market_research' && 'بحث تسويقي'}
                  {currentUser.role === 'creative' && 'كريتيف'}
                  {currentUser.role === 'content_creator' && 'صانع محتوى'}
                  {currentUser.role === 'media_buyer' && 'ميديا باير'}
                  {currentUser.role === 'accountant' && 'محاسب'}
                </span>
              </p>
            </div>

            <Separator />

            <div className="w-full space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">الحالة:</span>
                <span className="font-medium">
                  {currentUser.status === 'active' ? 'نشط' : 'معطل'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">تاريخ الانضمام:</span>
                <span className="font-medium">
                  {new Date(currentUser.created_at).toLocaleDateString('ar-EG')}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile Details */}
        <div className="md:col-span-2">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="general">
                <User className="ml-2 h-4 w-4" />
                معلومات عامة
              </TabsTrigger>
              <TabsTrigger value="security">
                <Lock className="ml-2 h-4 w-4" />
                الأمان
              </TabsTrigger>
            </TabsList>

            {/* General Info Tab */}
            <TabsContent value="general" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>المعلومات الشخصية</CardTitle>
                  <CardDescription>
                    قم بتحديث معلوماتك الشخصية
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="full_name">الاسم الكامل</Label>
                      <div className="relative">
                        <User className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="full_name"
                          defaultValue={currentUser.full_name}
                          className="pr-10"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">البريد الإلكتروني</Label>
                      <div className="relative">
                        <Mail className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="email"
                          type="email"
                          defaultValue={currentUser.email}
                          className="pr-10"
                          dir="ltr"
                          disabled
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        لا يمكن تغيير البريد الإلكتروني
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">رقم الجوال</Label>
                    <div className="relative">
                      <Phone className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="phone"
                        defaultValue={currentUser.phone}
                        className="pr-10"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label>الدور الوظيفي</Label>
                    <Input
                      value={
                        currentUser.role === 'admin'
                          ? 'مدير'
                          : currentUser.role === 'pr'
                          ? 'علاقات عامة'
                          : currentUser.role === 'market_research'
                          ? 'بحث تسويقي'
                          : currentUser.role === 'creative'
                          ? 'كريتيف'
                          : currentUser.role === 'content_creator'
                          ? 'صانع محتوى'
                          : currentUser.role === 'media_buyer'
                          ? 'ميديا باير'
                          : currentUser.role === 'accountant'
                          ? 'محاسب'
                          : currentUser.role
                      }
                      disabled
                    />
                    <p className="text-xs text-muted-foreground">
                      لا يمكن تغيير الدور الوظيفي
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>الأمان وكلمة المرور</CardTitle>
                  <CardDescription>
                    إدارة إعدادات الأمان الخاصة بك
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div>
                      <h4 className="mb-2 font-medium">تغيير كلمة المرور</h4>
                      <p className="text-sm text-muted-foreground mb-4">
                        سيتم إرسال رابط تغيير كلمة المرور إلى بريدك الإلكتروني
                      </p>
                      <Button onClick={handleChangePassword}>
                        <Lock className="ml-2 h-4 w-4" />
                        إرسال رابط تغيير كلمة المرور
                      </Button>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="mb-2 font-medium">الجلسات النشطة</h4>
                      <p className="text-sm text-muted-foreground mb-4">
                        عدد الأجهزة المتصلة بحسابك حالياً
                      </p>
                      <div className="rounded-lg border p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">هذا الجهاز</p>
                            <p className="text-sm text-muted-foreground">
                              آخر نشاط: الآن
                            </p>
                          </div>
                          <Button variant="outline" size="sm">
                            إنهاء الجلسة
                          </Button>
                        </div>
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="mb-2 font-medium text-red-600">
                        منطقة الخطر
                      </h4>
                      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                        <p className="text-sm text-red-900 mb-3">
                          حذف الحساب سيؤدي إلى فقدان دائم لجميع بياناتك
                        </p>
                        <Button variant="destructive" size="sm">
                          حذف الحساب
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
