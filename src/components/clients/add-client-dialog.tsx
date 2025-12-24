
'use client';

import { useState } from 'react';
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
import { Plus, Loader2, Sparkles } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { createClientFromText } from '@/ai/flows/create-client-from-text';

const clientSchema = z.object({
  name: z.string().min(2, 'الاسم يجب أن يكون حرفين على الأقل'),
  phone: z.string().min(10, 'رقم الهاتف غير صحيح'),
  business_name: z.string().optional(),
  business_field: z.string().optional(),
});

export function AddClientDialog() {
  const { toast } = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [aiText, setAiText] = useState('');
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [activeTab, setActiveTab] = useState('manual');

  const form = useForm<z.infer<typeof clientSchema>>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: '',
      phone: '',
      business_name: '',
      business_field: '',
    },
  });

  const onSubmit = async (values: z.infer<typeof clientSchema>) => {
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
        registered_by: user.id,
        registered_at: new Date().toISOString(),
        status: 'pending',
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
      description: 'تم إضافة العميل بنجاح',
    });

    setOpen(false);
    form.reset();
    setActiveTab('manual');
    router.refresh();

    if (client) {
      router.push(`/clients/${client.id}`);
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

    setIsProcessingAI(true);

    try {
      // استخدام AI API لاستخراج بيانات العميل
      const result = await createClientFromText({ text: aiText });
      
      if (result) {
        if (result.name) form.setValue('name', result.name);
        if (result.phone) form.setValue('phone', result.phone);
        if (result.businessName) form.setValue('business_name', result.businessName);
        if (result.businessField) form.setValue('business_field', result.businessField);
        
        toast({
          title: 'نجح',
          description: 'تم استخراج البيانات بالذكاء الاصطناعي بنجاح، يرجى مراجعتها.',
        });
      }
    } catch (error) {
      // Fallback to basic extraction if AI fails
      console.error('AI extraction failed, using fallback:', error);
      
      const lines = aiText.split('\n');
      let name = '';
      let phone = '';
      let businessName = '';
      let businessField = '';

      lines.forEach((line) => {
        const lower = line.toLowerCase();
        if (lower.includes('اسم') || lower.includes('name')) {
          name = line.split(':')[1]?.trim() || line.trim();
        } else if (lower.includes('تليفون') || lower.includes('هاتف') || lower.includes('phone')) {
          const match = line.match(/\d{10,}/);
          if (match) phone = match[0];
        } else if (lower.includes('نشاط') || lower.includes('business')) {
          businessName = line.split(':')[1]?.trim() || '';
        } else if (lower.includes('مجال') || lower.includes('field')) {
          businessField = line.split(':')[1]?.trim() || '';
        }
      });

      if (!phone) {
        const phoneMatch = aiText.match(/\d{10,}/);
        if (phoneMatch) phone = phoneMatch[0];
      }

      if (name) form.setValue('name', name);
      if (phone) form.setValue('phone', phone);
      if (businessName) form.setValue('business_name', businessName);
      if (businessField) form.setValue('business_field', businessField);

      toast({
        title: 'نجح',
        description: 'تم استخراج البيانات بنجاح، يرجى مراجعتها.',
      });
    } finally {
      setIsProcessingAI(false);
    }
  };
  
  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      form.reset();
      setAiText('');
      setActiveTab('manual');
    }
  };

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
          <DialogTitle>إضافة عميل جديد</DialogTitle>
          <DialogDescription>أضف عميل جديد يدوياً أو باستخدام الذكاء الاصطناعي</DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="manual">إدخال يدوي</TabsTrigger>
            <TabsTrigger value="ai">
              <Sparkles className="ml-2 h-4 w-4 text-purple-500" />
              إضافة بالذكاء الاصطناعي
            </TabsTrigger>
          </TabsList>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
              <TabsContent value="manual" className="m-0 space-y-4">
                <FormField
                  control={form.control}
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
                  control={form.control}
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
                    control={form.control}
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
                    control={form.control}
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
              </TabsContent>

              <TabsContent value="ai" className="m-0 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="ai-text">نص معلومات العميل</Label>
                  <Textarea
                    id="ai-text"
                    placeholder="الصق نص يحتوي على معلومات العميل هنا. يمكن أن يكون رسالة واتساب، بريد إلكتروني، أو أي نص آخر. مثال:&#10;الاسم: أحمد محمد&#10;الهاتف: 01012345678&#10;النشاط: متجر ملابس رجالي"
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
                  <h3 className="text-sm font-medium text-muted-foreground">البيانات المستخرجة (راجعها قبل الحفظ)</h3>
                   <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>الاسم الكامل *</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                      </FormItem>
                    )}
                  />
                   <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>رقم الهاتف *</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField
                      control={form.control}
                      name="business_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>اسم النشاط</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="business_field"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>مجال النشاط</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

              </TabsContent>
              
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                  إلغاء
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                  {activeTab === 'ai' ? 'حفظ العميل المستخرج' : 'إضافة العميل'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
