'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useSupabaseMutation, useFileUpload } from '@/hooks/supabase';
import { User } from '@/lib/types';
import { Loader2, Upload } from 'lucide-react';
import { createServerClient } from '@/lib/supabase/server';

// Create dynamic schema based on editing mode
const createFormSchema = (isEditing: boolean) =>
  z.object({
    email: z.string().email('البريد الإلكتروني غير صحيح'),
    full_name: z.string().min(2, 'الاسم يجب أن يكون حرفين على الأقل'),
    phone: z.string().optional().or(z.literal('')),
    role: z.enum([
      'admin',
      'moderator',
      'pr',
      'market_researcher',
      'creative',
      'content',
      'designer',
      'media_buyer',
      'team_leader',
    ]),
    password: isEditing
      ? z.string().optional().or(z.literal(''))
      : z.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'),
  });

interface UserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: User | null;
  onSuccess?: () => void;
}

export function UserDialog({
  open,
  onOpenChange,
  user,
  onSuccess,
}: UserDialogProps) {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    user?.photo_url || null
  );
  const isEditing = !!user;

  const form = useForm<z.infer<ReturnType<typeof createFormSchema>>>({
    resolver: zodResolver(createFormSchema(isEditing)),
    defaultValues: {
      email: user?.email || '',
      full_name: user?.name || '',
      phone: user?.phone || '',
      role: user?.role || 'pr',
      password: '',
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        email: user.email,
        full_name: user.name || '',
        phone: user.phone || '',
        role: user.role,
        password: '',
      });
      setAvatarUrl(user.photo_url ?? null);
    } else {
      form.reset({
        email: '',
        full_name: '',
        phone: '',
        role: 'pr',
        password: '',
      });
      setAvatarUrl(null);
    }
  }, [user, form]);

  const { update, isLoading: isUpdating } = useSupabaseMutation({
    table: 'users',
    successMessage: isEditing ? 'تم تحديث المستخدم بنجاح' : 'تم إضافة المستخدم بنجاح',
    onSuccess: () => {
      onOpenChange(false);
      form.reset();
      setAvatarUrl(null);
      onSuccess?.();
    },
  });

  const { upload, isUploading, progress } = useFileUpload({
    bucket: 'avatars',
    path: 'users',
    maxSize: 5 * 1024 * 1024,
    allowedTypes: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'],
    onSuccess: (url) => setAvatarUrl(url),
  });

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await upload(file);
    }
  };

  async function onSubmit(values: z.infer<ReturnType<typeof createFormSchema>>) {
    try {
      console.log('onSubmit called with values:', values);
      console.log('isEditing:', isEditing, 'user:', user);
      console.log('avatarUrl:', avatarUrl);

      if (isEditing && user) {
        // Update existing user
        const updateData: any = {
          name: values.full_name,
          phone: values.phone,
          role: values.role,
          photo_url: avatarUrl,
        };

        console.log('Updating user with data:', updateData);
        const result = await update(user.id, updateData);
        console.log('Update result:', result);
      } else {
        // Create new user - call server action
        console.log('Creating new user...');
        const response = await fetch('/api/users/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: values.email,
            password: values.password,
            full_name: values.full_name,
            phone: values.phone,
            role: values.role,
            avatar_url: avatarUrl,
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'فشل إنشاء المستخدم');
        }

        onOpenChange(false);
        form.reset();
        setAvatarUrl(null);
        onSuccess?.();
      }
    } catch (error: any) {
      console.error('Error in onSubmit:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
  }

  const isSubmitting = isUpdating || isUploading;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'تعديل مستخدم' : 'إضافة مستخدم جديد'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'قم بتعديل بيانات المستخدم'
              : 'أدخل بيانات المستخدم الجديد'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(
              onSubmit,
              (errors) => {
                console.error('Form validation errors:', errors);
              }
            )}
            className="space-y-4"
          >
            {/* Avatar Upload */}
            <div className="flex items-center gap-4">
              <Avatar className="h-20 w-20">
                <AvatarImage src={avatarUrl || undefined} />
                <AvatarFallback>
                  {form.watch('full_name')
                    ? form
                        .watch('full_name')
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase()
                    : 'US'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <label htmlFor="avatar" className="cursor-pointer">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                    <Upload className="h-4 w-4" />
                    {isUploading
                      ? `جاري الرفع... ${progress}%`
                      : 'رفع صورة'}
                  </div>
                  <input
                    id="avatar"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarChange}
                    disabled={isUploading}
                  />
                </label>
              </div>
            </div>

            <FormField
              control={form.control}
              name="full_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>الاسم الكامل</FormLabel>
                  <FormControl>
                    <Input placeholder="أحمد محمد" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>البريد الإلكتروني</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="user@xfuse.com"
                      {...field}
                      disabled={isEditing}
                      dir="ltr"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!isEditing && (
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>كلمة المرور</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        {...field}
                        dir="ltr"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>رقم الجوال (اختياري)</FormLabel>
                  <FormControl>
                    <Input placeholder="966500000000" {...field} dir="ltr" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>الدور الوظيفي</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="اختر الدور" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="admin">مدير</SelectItem>
                      <SelectItem value="moderator">مشرف</SelectItem>
                      <SelectItem value="pr">علاقات عامة</SelectItem>
                      <SelectItem value="market_researcher">
                        باحث تسويقي
                      </SelectItem>
                      <SelectItem value="creative">كريتيف</SelectItem>
                      <SelectItem value="content">صانع محتوى</SelectItem>
                      <SelectItem value="designer">مصمم</SelectItem>
                      <SelectItem value="media_buyer">ميديا باير</SelectItem>
                      <SelectItem value="team_leader">قائد فريق</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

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
                {isSubmitting ? (
                  <>
                    <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                    جاري الحفظ...
                  </>
                ) : isEditing ? (
                  'حفظ التغييرات'
                ) : (
                  'إضافة مستخدم'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
