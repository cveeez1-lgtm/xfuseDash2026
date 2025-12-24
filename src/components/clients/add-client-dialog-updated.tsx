'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Plus, Loader2, Sparkles, Zap, Star, Brain } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { ImportantClientForm } from './important-client-form';
import { NextStepsModal } from './next-steps-modal';
import type { Client, UserBasic } from '@/lib/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Schema for quick client
const quickClientSchema = z.object({
  name: z.string().min(2, 'الاسم يجب أن يكون حرفين على الأقل'),
  phone: z.string().min(10, 'رقم الهاتف غير صحيح'),
  business_name: z.string().optional(),
  business_field: z.string().optional(),
  moderator_id: z.string().optional(),
  follow_up_owner_id: z.string().optional(),
});

// Schema for important client
const importantClientSchema = z.object({
  name: z.string().min(2, 'الاسم يجب أن يكون حرفين على الأقل'),
  phone: z.string().min(10, 'رقم الهاتف غير صحيح'),
  business_name: z.string().min(2, 'اسم الشركة مطلوب'),
  business_field: z.string().min(2, 'مجال النشاط مطلوب'),
  moderator_id: z.string().optional(),
  follow_up_owner_id: z.string().optional(),
  important_data: z.object({
    client_type_category: z.string().optional(),
    brand_name: z.string().optional(),
    contact_position: z.string().optional(),
    email: z.string().optional(),
    preferred_channel: z.string().optional(),
    preferred_language: z.string().optional(),
    how_heard: z.string().optional(),
    country: z.string().optional(),
    city: z.string().optional(),
    business_model: z.string().optional(),
    project_stage: z.string().optional(),
    business_description: z.string().optional(),
    top_products: z.string().optional(),
    average_price: z.string().optional(),
    marketing_goal: z.string().optional(),
    success_metric: z.string().optional(),
    expected_timeline: z.string().optional(),
    marketing_challenge: z.string().optional(),
    customer_types: z.string().optional(),
    age_range: z.string().optional(),
    gender: z.string().optional(),
    geographic_target: z.string().optional(),
    income_level: z.string().optional(),
    buyer_persona: z.string().optional(),
    has_website: z.string().optional(),
    website_url: z.string().optional(),
    has_ecommerce: z.string().optional(),
    social_accounts: z.string().optional(),
    social_links: z.string().optional(),
    monthly_ad_budget: z.string().optional(),
    previous_agency: z.string().optional(),
    previous_agency_feedback: z.string().optional(),
    has_logo: z.string().optional(),
    has_brand_guide: z.string().optional(),
    brand_tone: z.string().optional(),
    brand_examples: z.string().optional(),
    top_competitors: z.string().optional(),
    competitor_links: z.string().optional(),
    usp: z.string().optional(),
    price_comparison: z.string().optional(),
    branch_address: z.string().optional(),
    working_hours: z.string().optional(),
    has_delivery: z.string().optional(),
    delivery_areas: z.string().optional(),
    peak_seasons: z.string().optional(),
    report_delivery_method: z.string().optional(),
    best_contact_time: z.string().optional(),
    data_consent: z.boolean().optional(),
    additional_notes: z.string().optional(),
  }).optional(),
});

export function AddClientDialog() {
  const { toast } = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [clientType, setClientType] = useState<'quick' | 'important' | 'ai' | null>(null);
  const [aiText, setAiText] = useState('');
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [activeTab, setActiveTab] = useState('manual');
  const [aiClientType, setAiClientType] = useState<'quick' | 'important' | null>(null);

  // Next Steps Modal
  const [showNextSteps, setShowNextSteps] = useState(false);
  const [createdClient, setCreatedClient] = useState<Client | null>(null);

  // Moderators list
  const [moderators, setModerators] = useState<UserBasic[]>([]);

  // Follow-up users list (all active users)
  const [followUpUsers, setFollowUpUsers] = useState<UserBasic[]>([]);

  const quickForm = useForm<z.infer<typeof quickClientSchema>>({
    resolver: zodResolver(quickClientSchema),
    defaultValues: {
      name: '',
      phone: '',
      business_name: '',
      business_field: '',
      moderator_id: '',
      follow_up_owner_id: '',
    },
  });

  const importantForm = useForm<z.infer<typeof importantClientSchema>>({
    resolver: zodResolver(importantClientSchema),
    defaultValues: {
      name: '',
      phone: '',
      business_name: '',
      business_field: '',
      moderator_id: '',
      follow_up_owner_id: '',
      important_data: {
        client_type_category: '',
        brand_name: '',
        contact_position: '',
        email: '',
        preferred_channel: '',
        preferred_language: '',
        how_heard: '',
        country: '',
        city: '',
        business_model: '',
        project_stage: '',
        business_description: '',
        top_products: '',
        average_price: '',
        marketing_goal: '',
        success_metric: '',
        expected_timeline: '',
        marketing_challenge: '',
        customer_types: '',
        age_range: '',
        gender: '',
        geographic_target: '',
        income_level: '',
        buyer_persona: '',
        has_website: '',
        website_url: '',
        has_ecommerce: '',
        social_accounts: '',
        social_links: '',
        monthly_ad_budget: '',
        previous_agency: '',
        previous_agency_feedback: '',
        has_logo: '',
        has_brand_guide: '',
        brand_tone: '',
        brand_examples: '',
        top_competitors: '',
        competitor_links: '',
        usp: '',
        price_comparison: '',
        branch_address: '',
        working_hours: '',
        has_delivery: '',
        delivery_areas: '',
        peak_seasons: '',
        report_delivery_method: '',
        best_contact_time: '',
        data_consent: false,
        additional_notes: '',
      },
    },
  });

  // Fetch moderators and follow-up users when dialog opens
  useEffect(() => {
    const fetchUsers = async () => {
      const supabase = createBrowserClient();

      // Fetch moderators
      const { data: moderatorsData, error: moderatorsError } = await supabase
        .from('users')
        .select('id, name, email, role')
        .eq('role', 'moderator')
        .eq('active', true)
        .order('name');

      if (!moderatorsError && moderatorsData) {
        setModerators(moderatorsData);
      }

      // Fetch all active users for follow-up
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('id, name, email, role')
        .eq('active', true)
        .order('name');

      if (!usersError && usersData) {
        setFollowUpUsers(usersData);
      }
    };

    if (open) {
      fetchUsers();
    }
  }, [open]);

  const onSubmitQuick = async (values: z.infer<typeof quickClientSchema>) => {
    setIsLoading(true);
    const supabase = createBrowserClient();

    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      toast({
        title: 'خطأ',
        description: 'يجب تسجيل الدخول أولاً',
        variant: 'destructive',
      });
      setIsLoading(false);
      return;
    }

    const { data: user } = await supabase
      .from('users')
      .select('*')
      .eq('uid', authUser.id)
      .single();

    if (!user) {
      toast({
        title: 'خطأ',
        description: 'لم يتم العثور على بيانات المستخدم',
        variant: 'destructive',
      });
      setIsLoading(false);
      return;
    }

    const { data: client, error } = await supabase
      .from('clients')
      .insert({
        name: values.name,
        phone: values.phone,
        business_name: values.business_name || null,
        business_field: values.business_field || null,
        moderator_id: values.moderator_id || null,
        follow_up_owner_id: values.follow_up_owner_id || null,
        registered_by: user.id,
        registered_at: new Date().toISOString(),
        status: 'pending',
        client_type: 'quick',
        service_requests: {
          marketResearch: false,
          content: false,
          creative: false,
        },
      })
      .select()
      .single();

    setIsLoading(false);

    if (error) {
      toast({
        title: 'خطأ',
        description: 'فشل إضافة العميل',
        variant: 'destructive',
      });
      return;
    }

    toast({
      title: 'نجح',
      description: 'تم إضافة العميل السريع بنجاح',
    });

    handleClose();

    if (client) {
      setCreatedClient(client);
      setShowNextSteps(true);
    }
  };

  const onSubmitImportant = async (values: z.infer<typeof importantClientSchema>) => {
    setIsLoading(true);
    const supabase = createBrowserClient();

    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      toast({
        title: 'خطأ',
        description: 'يجب تسجيل الدخول أولاً',
        variant: 'destructive',
      });
      setIsLoading(false);
      return;
    }

    const { data: user } = await supabase
      .from('users')
      .select('*')
      .eq('uid', authUser.id)
      .single();

    if (!user) {
      toast({
        title: 'خطأ',
        description: 'لم يتم العثور على بيانات المستخدم',
        variant: 'destructive',
      });
      setIsLoading(false);
      return;
    }

    const { data: client, error } = await supabase
      .from('clients')
      .insert({
        name: values.name,
        phone: values.phone,
        business_name: values.business_name,
        business_field: values.business_field,
        moderator_id: values.moderator_id || null,
        follow_up_owner_id: values.follow_up_owner_id || null,
        registered_by: user.id,
        registered_at: new Date().toISOString(),
        status: 'pending',
        client_type: 'important',
        important_data: values.important_data || {},
        service_requests: {
          marketResearch: true,
          content: false,
          creative: false,
        },
      })
      .select()
      .single();

    setIsLoading(false);

    if (error) {
      console.error('Error adding important client:', error);
      toast({
        title: 'خطأ',
        description: 'فشل إضافة العميل المهم',
        variant: 'destructive',
      });
      return;
    }

    toast({
      title: 'نجح',
      description: 'تم إضافة العميل المهم بنجاح',
    });

    handleClose();

    if (client) {
      setCreatedClient(client);
      setShowNextSteps(true);
    }
  };

  const handleAIExtract = async () => {
    if (!aiText.trim()) {
      toast({
        title: 'خطأ',
        description: 'الرجاء إدخال نص لتحليله',
        variant: 'destructive',
      });
      return;
    }

    // For AI mode, check if client type is selected
    if (clientType === 'ai' && !aiClientType) {
      toast({
        title: 'خطأ',
        description: 'الرجاء اختيار نوع العميل أولاً',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessingAI(true);

    try {
      const typeToUse = clientType === 'ai' ? aiClientType : clientType;

      const response = await fetch('/api/extract-client-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: aiText,
          clientType: typeToUse,
        }),
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'فشل في استخراج البيانات');
      }

      const extractedData = result.data;

      // Fill the appropriate form
      if (typeToUse === 'quick') {
        quickForm.setValue('name', extractedData.name || '');
        quickForm.setValue('phone', extractedData.phone || '');
        quickForm.setValue('business_name', extractedData.business_name || '');
        quickForm.setValue('business_field', extractedData.business_field || '');
      } else {
        importantForm.setValue('name', extractedData.name || '');
        importantForm.setValue('phone', extractedData.phone || '');
        importantForm.setValue('business_name', extractedData.business_name || '');
        importantForm.setValue('business_field', extractedData.business_field || '');
        if (extractedData.important_data) {
          importantForm.setValue('important_data', extractedData.important_data);
        }
      }

      toast({
        title: 'نجح',
        description: 'تم استخراج البيانات بنجاح، يرجى مراجعتها.',
      });
    } catch (error: any) {
      console.error('Error extracting data:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'فشل استخراج البيانات',
        variant: 'destructive',
      });
    } finally {
      setIsProcessingAI(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setClientType(null);
    setAiClientType(null);
    quickForm.reset();
    importantForm.reset();
    setAiText('');
    setActiveTab('manual');
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      handleClose();
    } else {
      setOpen(isOpen);
    }
  };

  // Client Type Selection Screen
  if (!clientType && open) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button>
            <Plus className="ml-2 h-4 w-4" />
            إضافة عميل
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>اختر نوع العميل</DialogTitle>
            <DialogDescription>
              اختر نوع العميل لتحديد البيانات المطلوبة
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4">
            {/* Quick Client Card */}
            <Card
              className="cursor-pointer hover:border-primary hover:shadow-lg transition-all"
              onClick={() => setClientType('quick')}
            >
              <CardContent className="p-6 text-center space-y-4">
                <div className="flex justify-center">
                  <div className="p-4 bg-blue-100 rounded-full">
                    <Zap className="h-8 w-8 text-blue-600" />
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2">عميل سريع</h3>
                  <p className="text-sm text-muted-foreground">
                    إدخال سريع للبيانات الأساسية فقط
                  </p>
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>✓ الاسم</p>
                  <p>✓ رقم الهاتف</p>
                  <p>✓ النشاط التجاري</p>
                  <p>✓ مجال النشاط</p>
                </div>
                <Button className="w-full" variant="outline">
                  اختيار
                </Button>
              </CardContent>
            </Card>

            {/* Important Client Card */}
            <Card
              className="cursor-pointer hover:border-primary hover:shadow-lg transition-all"
              onClick={() => setClientType('important')}
            >
              <CardContent className="p-6 text-center space-y-4">
                <div className="flex justify-center">
                  <div className="p-4 bg-purple-100 rounded-full">
                    <Star className="h-8 w-8 text-purple-600" />
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2">عميل مهم</h3>
                  <p className="text-sm text-muted-foreground">
                    بيانات تفصيلية كاملة للعملاء المهمين
                  </p>
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>✓ جميع البيانات الأساسية</p>
                  <p>✓ الأهداف التسويقية</p>
                  <p>✓ الجمهور المستهدف</p>
                  <p>✓ تحليل المنافسين</p>
                  <p className="text-purple-600 font-semibold">+ المزيد...</p>
                </div>
                <Button className="w-full">
                  اختيار
                </Button>
              </CardContent>
            </Card>

            {/* AI Client Card */}
            <Card
              className="cursor-pointer hover:border-primary hover:shadow-lg transition-all border-2 border-green-200"
              onClick={() => setClientType('ai')}
            >
              <CardContent className="p-6 text-center space-y-4">
                <div className="flex justify-center">
                  <div className="p-4 bg-green-100 rounded-full">
                    <Brain className="h-8 w-8 text-green-600" />
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-2">إضافة بالذكاء الاصطناعي</h3>
                  <p className="text-sm text-muted-foreground">
                    استخراج البيانات تلقائياً من النص
                  </p>
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>✓ الصق النص</p>
                  <p>✓ استخراج تلقائي</p>
                  <p>✓ عميل سريع أو مهم</p>
                  <p className="text-green-600 font-semibold">⚡ سرعة فائقة</p>
                </div>
                <Button className="w-full bg-green-600 hover:bg-green-700">
                  اختيار
                </Button>
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Quick Client Form
  if (clientType === 'quick') {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button>
            <Plus className="ml-2 h-4 w-4" />
            إضافة عميل
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>إضافة عميل سريع</DialogTitle>
            <DialogDescription>
              <Button
                variant="link"
                size="sm"
                onClick={() => setClientType(null)}
                className="p-0 h-auto"
              >
                ← تغيير نوع العميل
              </Button>
            </DialogDescription>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="manual">إدخال يدوي</TabsTrigger>
              <TabsTrigger value="ai">
                <Sparkles className="ml-2 h-4 w-4 text-purple-500" />
                إضافة بالذكاء الاصطناعي
              </TabsTrigger>
            </TabsList>
            <Form {...quickForm}>
              <form onSubmit={quickForm.handleSubmit(onSubmitQuick)} className="space-y-6 pt-4">
                <TabsContent value="manual" className="m-0 space-y-4">
                  <FormField
                    control={quickForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>الاسم الكامل *</FormLabel>
                        <FormControl>
                          <Input placeholder="مثال: أحمد محمد" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={quickForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>رقم الهاتف *</FormLabel>
                        <FormControl>
                          <Input placeholder="مثال: 01012345678" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={quickForm.control}
                      name="business_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>اسم النشاط (اختياري)</FormLabel>
                          <FormControl>
                            <Input placeholder="مثال: شركة الأمل" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={quickForm.control}
                      name="business_field"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>مجال النشاط (اختياري)</FormLabel>
                          <FormControl>
                            <Input placeholder="مثال: تجارة إلكترونية" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={quickForm.control}
                    name="moderator_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>المودريتور المسؤول (اختياري)</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر المودريتور المسؤول" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {moderators.map((moderator) => (
                              <SelectItem key={moderator.id} value={moderator.id}>
                                {moderator.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={quickForm.control}
                    name="follow_up_owner_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>شخص المتابعة (اختياري)</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر الشخص المسؤول عن المتابعة" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {followUpUsers.map((user) => (
                              <SelectItem key={user.id} value={user.id}>
                                {user.name} ({user.role})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </TabsContent>

                <TabsContent value="ai" className="m-0 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="ai-text">نص معلومات العميل</Label>
                    <Textarea
                      id="ai-text"
                      placeholder="الصق نص يحتوي على معلومات العميل هنا..."
                      value={aiText}
                      onChange={(e) => setAiText(e.target.value)}
                      rows={6}
                    />
                  </div>

                  <Button
                    type="button"
                    onClick={handleAIExtract}
                    disabled={isProcessingAI}
                    className="w-full"
                  >
                    {isProcessingAI ? (
                      <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="ml-2 h-4 w-4" />
                    )}
                    استخراج البيانات
                  </Button>

                  <div className="space-y-4 pt-4 border-t">
                    <h3 className="text-sm font-medium text-muted-foreground">
                      البيانات المستخرجة (راجعها قبل الحفظ)
                    </h3>
                    <FormField
                      control={quickForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>الاسم الكامل *</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={quickForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>رقم الهاتف *</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={quickForm.control}
                        name="business_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>اسم النشاط</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={quickForm.control}
                        name="business_field"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>مجال النشاط</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </TabsContent>

                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={handleClose}>
                    إلغاء
                  </Button>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                    إضافة العميل السريع
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </Tabs>
        </DialogContent>
      </Dialog>
    );
  }

  // Important Client Form
  if (clientType === 'important') {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button>
            <Plus className="ml-2 h-4 w-4" />
            إضافة عميل
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0">
          <DialogHeader className="px-6 pt-6">
            <DialogTitle>إضافة عميل مهم</DialogTitle>
            <DialogDescription>
              <Button
                variant="link"
                size="sm"
                onClick={() => setClientType(null)}
                className="p-0 h-auto"
              >
                ← تغيير نوع العميل
              </Button>
            </DialogDescription>
          </DialogHeader>

          <Form {...importantForm}>
            <form onSubmit={importantForm.handleSubmit(onSubmitImportant)} className="flex flex-col flex-1 overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-4">
                <ImportantClientForm form={importantForm} moderators={moderators} followUpUsers={followUpUsers} />
              </div>

              <DialogFooter className="pt-4 pb-6 px-6 border-t bg-background">
                <Button type="button" variant="outline" onClick={handleClose}>
                  إلغاء
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                  إضافة العميل المهم
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    );
  }

  // AI Mode - Choose client type then extract
  if (clientType === 'ai') {
    if (!aiClientType) {
      // Step 1: Choose client type for AI extraction
      return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="ml-2 h-4 w-4" />
              إضافة عميل
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>إضافة عميل بالذكاء الاصطناعي</DialogTitle>
              <DialogDescription>
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => setClientType(null)}
                  className="p-0 h-auto"
                >
                  ← تغيير طريقة الإضافة
                </Button>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <p className="text-sm text-muted-foreground text-center">
                اختر نوع العميل الذي تريد إضافته
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Quick Client for AI */}
                <Card
                  className="cursor-pointer hover:border-primary hover:shadow-lg transition-all"
                  onClick={() => setAiClientType('quick')}
                >
                  <CardContent className="p-6 text-center space-y-4">
                    <div className="flex justify-center">
                      <div className="p-4 bg-blue-100 rounded-full">
                        <Zap className="h-8 w-8 text-blue-600" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold mb-2">عميل سريع</h3>
                      <p className="text-xs text-muted-foreground">
                        استخراج البيانات الأساسية فقط
                      </p>
                    </div>
                    <Button className="w-full" variant="outline">
                      اختيار
                    </Button>
                  </CardContent>
                </Card>

                {/* Important Client for AI */}
                <Card
                  className="cursor-pointer hover:border-primary hover:shadow-lg transition-all"
                  onClick={() => setAiClientType('important')}
                >
                  <CardContent className="p-6 text-center space-y-4">
                    <div className="flex justify-center">
                      <div className="p-4 bg-purple-100 rounded-full">
                        <Star className="h-8 w-8 text-purple-600" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold mb-2">عميل مهم</h3>
                      <p className="text-xs text-muted-foreground">
                        استخراج كل البيانات التفصيلية
                      </p>
                    </div>
                    <Button className="w-full">
                      اختيار
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      );
    }

    // Step 2: Extract data with AI
    const formToUse = aiClientType === 'quick' ? quickForm : importantForm;
    const onSubmitToUse = aiClientType === 'quick' ? onSubmitQuick : onSubmitImportant;

    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button>
            <Plus className="ml-2 h-4 w-4" />
            إضافة عميل
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              إضافة {aiClientType === 'quick' ? 'عميل سريع' : 'عميل مهم'} بالذكاء الاصطناعي
            </DialogTitle>
            <DialogDescription>
              <Button
                variant="link"
                size="sm"
                onClick={() => setAiClientType(null)}
                className="p-0 h-auto"
              >
                ← تغيير نوع العميل
              </Button>
            </DialogDescription>
          </DialogHeader>

          <Form {...(formToUse as any)}>
            <form onSubmit={formToUse.handleSubmit(onSubmitToUse as any)} className="space-y-6">
              {/* AI Text Input */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="ai-extract-text">
                    الصق نص يحتوي على معلومات العميل
                  </Label>
                  <Textarea
                    id="ai-extract-text"
                    placeholder="مثال:&#10;اسم العميل: أحمد محمد&#10;رقم الهاتف: 01012345678&#10;النشاط: مطعم برجر&#10;المجال: مطاعم وكافيهات&#10;..."
                    value={aiText}
                    onChange={(e) => setAiText(e.target.value)}
                    rows={8}
                    className="font-arabic"
                  />
                </div>

                <Button
                  type="button"
                  onClick={handleAIExtract}
                  disabled={isProcessingAI || !aiText.trim()}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  {isProcessingAI ? (
                    <>
                      <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                      جاري الاستخراج...
                    </>
                  ) : (
                    <>
                      <Brain className="ml-2 h-4 w-4" />
                      استخراج البيانات بالذكاء الاصطناعي
                    </>
                  )}
                </Button>
              </div>

              {/* Extracted Data Preview */}
              {aiClientType === 'quick' ? (
                <div className="space-y-4 pt-4 border-t">
                  <h3 className="text-sm font-semibold">البيانات المستخرجة (راجعها وعدّلها)</h3>

                  <FormField
                    control={quickForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>الاسم الكامل *</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={quickForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>رقم الهاتف *</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={quickForm.control}
                      name="business_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>اسم النشاط</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={quickForm.control}
                      name="business_field"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>مجال النشاط</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              ) : (
                <div className="border-t pt-4">
                  <h3 className="text-sm font-semibold mb-4">البيانات المستخرجة (راجعها وعدّلها)</h3>
                  <ImportantClientForm form={importantForm} moderators={moderators} followUpUsers={followUpUsers} />
                </div>
              )}

              <DialogFooter className="pt-4 border-t sticky bottom-0 bg-background">
                <Button type="button" variant="outline" onClick={handleClose}>
                  إلغاء
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                  إضافة العميل
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button>
            <Plus className="ml-2 h-4 w-4" />
            إضافة عميل
          </Button>
        </DialogTrigger>
      </Dialog>

      {createdClient && (
        <NextStepsModal
          open={showNextSteps}
          onOpenChange={setShowNextSteps}
          client={createdClient}
        />
      )}
    </>
  );
}
