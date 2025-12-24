'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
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
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Loader2, Sparkles, Download, ImageIcon, Upload, X, FileImage, FileVideo, File as FileIcon } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { Client, UserBasic } from '@/lib/types';
import type { User } from '@supabase/supabase-js';
import { createBrowserClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import Image from 'next/image';
import { useFileUpload } from '@/hooks/supabase/use-file-upload';

// Form Schema
const ideaFormSchema = z.object({
  // 1. التخطيط والمعلومات الأساسية
  clientId: z.string().min(1, 'يجب اختيار العميل'),
  date: z.date({ required_error: 'يجب تحديد التاريخ' }),
  title: z.string().min(1, 'العنوان مطلوب'),
  platform: z.string().min(1, 'يجب اختيار المنصة'),
  contentType: z.string().min(1, 'يجب اختيار نوع المحتوى'),
  postGoal: z.string().min(1, 'يجب اختيار هدف البوست'),
  contentPillar: z.string().min(1, 'يجب اختيار ركيزة المحتوى'),
  language: z.string().min(1, 'يجب اختيار اللغة'),
  campaign: z.string().optional(),
  targetAudience: z.string().optional(),

  // 2. تفاصيل الكرييتيف والنسخ
  caption: z.string().optional(),
  cta: z.string().optional(),
  hashtags: z.string().optional(),
  designNotes: z.string().optional(),
  referenceUrl: z.string().url('رابط غير صحيح').optional().or(z.literal('')),
  hasLogo: z.boolean().default(false),
  hasBrandGuide: z.boolean().default(false),
  hasRawImages: z.boolean().default(false),
  hasProductLibrary: z.boolean().default(false),

  // 3. المواصفات الفنية
  aspectRatio: z.string().optional(),
  videoDuration: z.string().optional(),
  exportSettings: z.string().optional(),
  hasSubtitles: z.boolean().default(false),

  // 4. سير العمل والتسليمات
  writerId: z.string().optional(),
  designerId: z.string().optional(),
  approvalStatus: z.string().default('draft'),

  // 5. النشر والترويج
  publishMethod: z.string().optional(),
  schedulingTool: z.string().optional(),
  postUrl: z.string().url('رابط غير صحيح').optional().or(z.literal('')),
  hasBoost: z.boolean().default(false),
  utmParameters: z.string().optional(),

  // 6. قياس الأداء
  reach: z.string().optional(),
  impressions: z.string().optional(),
  likes: z.string().optional(),
  comments: z.string().optional(),
  shares: z.string().optional(),
  saves: z.string().optional(),
  ctr: z.string().optional(),
  cpc: z.string().optional(),
  cpl: z.string().optional(),
  roas: z.string().optional(),
  performanceNotes: z.string().optional(),

  // 7. الملفات المرفوعة (صور/فيديوهات)
  uploadedFiles: z.array(z.object({
    url: z.string(),
    path: z.string(),
    type: z.string(),
    name: z.string(),
    size: z.number(),
    uploaded_at: z.string(),
  })).optional(),
});

type IdeaFormValues = z.infer<typeof ideaFormSchema>;

interface CalendarEntry {
  id: string;
  date: string;
  title: string;
  platform: string;
  status: string;
  clientId: string;
  clientName: string;
  [key: string]: any;
}

interface AddIdeaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate: Date | null;
  clients: Client[];
  users: UserBasic[];
  currentUser: User;
  editingEntry?: CalendarEntry | null;
  editingClient?: Client | null;
}

export function AddIdeaDialog({
  open,
  onOpenChange,
  selectedDate,
  clients,
  users,
  currentUser,
  editingEntry,
  editingClient
}: AddIdeaDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [promptProvider, setPromptProvider] = useState<'gemini-api' | 'gemini-backup' | 'openrouter-llama' | 'openrouter-deepseek' | 'openrouter-mistral' | 'openrouter-qwen'>('openrouter-llama');
  const [selectedModel, setSelectedModel] = useState<'gemini' | 'flux-dev' | 'flux-schnell' | 'sdxl' | 'sd-3' | 'qwen-image'>('flux-dev');
  const [generatedImages, setGeneratedImages] = useState<Array<{url: string; model: string; generated_at: string; prompt?: string; provider?: string}>>([]);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{url: string; path: string; type: string; name: string; size: number; uploaded_at: string}>>([]);
  const supabase = createBrowserClient();
  const router = useRouter();
  const isEditing = !!editingEntry;

  // Initialize file upload hook
  const fileUpload = useFileUpload({
    bucket: 'creative-assets',
    path: editingClient?.id ? `clients/${editingClient.id}/ideas` : undefined,
    allowedTypes: ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime'],
    maxSize: 100 * 1024 * 1024, // 100MB
  });

  const form = useForm<IdeaFormValues>({
    resolver: zodResolver(ideaFormSchema),
    defaultValues: {
      clientId: '',
      date: selectedDate || new Date(),
      title: '',
      platform: '',
      contentType: '',
      postGoal: '',
      contentPillar: '',
      language: '',
      campaign: '',
      targetAudience: '',
      caption: '',
      cta: '',
      hashtags: '',
      designNotes: '',
      referenceUrl: '',
      hasLogo: false,
      hasBrandGuide: false,
      hasRawImages: false,
      hasProductLibrary: false,
      aspectRatio: '',
      videoDuration: '',
      exportSettings: '',
      hasSubtitles: false,
      writerId: '',
      designerId: '',
      approvalStatus: 'draft',
      publishMethod: '',
      schedulingTool: '',
      postUrl: '',
      hasBoost: false,
      utmParameters: '',
      reach: '',
      impressions: '',
      likes: '',
      comments: '',
      shares: '',
      saves: '',
      ctr: '',
      cpc: '',
      cpl: '',
      roas: '',
      performanceNotes: '',
      uploadedFiles: [],
    },
  });

  // Load editing data when dialog opens
  useEffect(() => {
    if (open && editingEntry && editingClient) {
      // تحميل جميع بيانات الفكرة للتعديل
      // Convert from snake_case (database) to camelCase (form)
      form.reset({
        clientId: editingClient.id,
        date: new Date(editingEntry.date),
        title: editingEntry.title || '',
        platform: editingEntry.platform || '',
        contentType: editingEntry.content_type || editingEntry.contentType || '',
        postGoal: editingEntry.post_goal || editingEntry.postGoal || '',
        contentPillar: editingEntry.content_pillar || editingEntry.contentPillar || '',
        language: editingEntry.language || '',
        campaign: editingEntry.campaign || '',
        targetAudience: editingEntry.target_audience || editingEntry.targetAudience || '',
        caption: editingEntry.caption || '',
        cta: editingEntry.cta || '',
        hashtags: editingEntry.hashtags || '',
        designNotes: editingEntry.design_notes || editingEntry.designNotes || '',
        referenceUrl: editingEntry.reference_url || editingEntry.referenceUrl || '',
        hasLogo: editingEntry.has_logo || editingEntry.hasLogo || false,
        hasBrandGuide: editingEntry.has_brand_guide || editingEntry.hasBrandGuide || false,
        hasRawImages: editingEntry.has_raw_images || editingEntry.hasRawImages || false,
        hasProductLibrary: editingEntry.has_product_library || editingEntry.hasProductLibrary || false,
        aspectRatio: editingEntry.aspect_ratio || editingEntry.aspectRatio || '',
        videoDuration: editingEntry.video_duration || editingEntry.videoDuration || '',
        exportSettings: editingEntry.export_settings || editingEntry.exportSettings || '',
        hasSubtitles: editingEntry.has_subtitles || editingEntry.hasSubtitles || false,
        writerId: editingEntry.writer_id || editingEntry.writerId || '',
        designerId: editingEntry.designer_id || editingEntry.designerId || '',
        approvalStatus: editingEntry.approval_status || editingEntry.approvalStatus || 'draft',
        publishMethod: editingEntry.publish_method || editingEntry.publishMethod || '',
        schedulingTool: editingEntry.scheduling_tool || editingEntry.schedulingTool || '',
        postUrl: editingEntry.post_url || editingEntry.postUrl || '',
        hasBoost: editingEntry.has_boost || editingEntry.hasBoost || false,
        utmParameters: editingEntry.utm_parameters || editingEntry.utmParameters || '',
        reach: editingEntry.reach || '',
        impressions: editingEntry.impressions || '',
        likes: editingEntry.likes || '',
        comments: editingEntry.comments || '',
        shares: editingEntry.shares || '',
        saves: editingEntry.saves || '',
        ctr: editingEntry.ctr || '',
        cpc: editingEntry.cpc || '',
        cpl: editingEntry.cpl || '',
        roas: editingEntry.roas || '',
        performanceNotes: editingEntry.performance_notes || editingEntry.performanceNotes || '',
      });

      // تحميل الصور والبرومبتات المحفوظة
      if (editingEntry.generated_images && Array.isArray(editingEntry.generated_images)) {
        setGeneratedImages(editingEntry.generated_images);
        // تحميل آخر برومبت محفوظ
        const lastImageWithPrompt = [...editingEntry.generated_images].reverse().find((img: any) => img.prompt);
        if (lastImageWithPrompt) {
          setGeneratedPrompt(lastImageWithPrompt.prompt);
        }
      } else {
        setGeneratedImages([]);
        setGeneratedPrompt('');
      }

      // تحميل الملفات المرفوعة
      if (editingEntry.uploaded_files && Array.isArray(editingEntry.uploaded_files)) {
        setUploadedFiles(editingEntry.uploaded_files);
      } else {
        setUploadedFiles([]);
      }
    } else if (open && !editingEntry) {
      // إعادة تعيين النموذج لإضافة فكرة جديدة
      form.reset({
        clientId: '',
        date: selectedDate || new Date(),
        title: '',
        platform: '',
        contentType: '',
        postGoal: '',
        contentPillar: '',
        language: '',
        campaign: '',
        targetAudience: '',
        caption: '',
        cta: '',
        hashtags: '',
        designNotes: '',
        referenceUrl: '',
        hasLogo: false,
        hasBrandGuide: false,
        hasRawImages: false,
        hasProductLibrary: false,
        aspectRatio: '',
        videoDuration: '',
        exportSettings: '',
        hasSubtitles: false,
        writerId: '',
        designerId: '',
        approvalStatus: 'draft',
        publishMethod: '',
        schedulingTool: '',
        postUrl: '',
        hasBoost: false,
        utmParameters: '',
        reach: '',
        impressions: '',
        likes: '',
        comments: '',
        shares: '',
        saves: '',
        ctr: '',
        cpc: '',
        cpl: '',
        roas: '',
        performanceNotes: '',
      });
      setGeneratedImages([]);
      setGeneratedPrompt('');
      setUploadedFiles([]);
    }
  }, [open, editingEntry, editingClient, selectedDate, form]);

  // Generate AI prompt from form data
  const handleGeneratePrompt = async () => {
    try {
      setIsGeneratingPrompt(true);
      const values = form.getValues();

      const response = await fetch('/api/generate-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: values.title,
          caption: values.caption,
          designNotes: values.designNotes,
          platform: values.platform,
          contentType: values.contentType,
          postGoal: values.postGoal,
          contentPillar: values.contentPillar,
          language: values.language,
          targetAudience: values.targetAudience,
          aspectRatio: values.aspectRatio,
          provider: promptProvider,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setGeneratedPrompt(data.prompt);
        toast.success('تم توليد البرومبت بنجاح');
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      console.error('Error generating prompt:', error);
      toast.error(error.message || 'فشل في توليد البرومبت');
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  // Generate image using selected model
  const handleGenerateImage = async () => {
    if (!generatedPrompt) {
      toast.error('يجب توليد البرومبت أولاً');
      return;
    }

    try {
      setIsGeneratingImage(true);

      // Select appropriate endpoint based on model
      let endpoint = '/api/generate-image-hf'; // default

      if (selectedModel === 'gemini') {
        endpoint = '/api/generate-image-gemini';
      } else if (selectedModel === 'qwen-image') {
        endpoint = '/api/generate-image-qwen';
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: generatedPrompt,
          model: selectedModel,
          ideaId: editingEntry?.id,
        }),
      });

      const data = await response.json();

      if (data.success) {
        const newImage = {
          url: data.imageUrl,
          model: data.model,
          generated_at: new Date().toISOString(),
          prompt: generatedPrompt,
          provider: promptProvider,
        };
        setGeneratedImages(prev => [...prev, newImage]);
        toast.success('تم توليد الصورة بنجاح');
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      console.error('Error generating image:', error);
      toast.error(error.message || 'فشل في توليد الصورة');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Download image
  const handleDownloadImage = async (imageUrl: string, index: number) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `generated-image-${index + 1}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('تم تحميل الصورة');
    } catch (error) {
      console.error('Error downloading image:', error);
      toast.error('فشل في تحميل الصورة');
    }
  };

  // Handle file upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    if (!editingClient?.id && !form.getValues('clientId')) {
      toast.error('يجب اختيار العميل أولاً');
      return;
    }

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      const result = await fileUpload.upload(file);

      if (result) {
        const newFile = {
          url: result.url,
          path: result.path,
          type: file.type,
          name: file.name,
          size: file.size,
          uploaded_at: new Date().toISOString(),
        };

        setUploadedFiles(prev => [...prev, newFile]);
        toast.success(`تم رفع ${file.name} بنجاح`);
      }
    }

    // Reset input
    event.target.value = '';
  };

  // Handle file removal
  const handleRemoveFile = async (fileIndex: number) => {
    const file = uploadedFiles[fileIndex];

    try {
      await fileUpload.remove(file.path);
      setUploadedFiles(prev => prev.filter((_, index) => index !== fileIndex));
      toast.success('تم حذف الملف بنجاح');
    } catch (error) {
      console.error('Error removing file:', error);
      toast.error('فشل في حذف الملف');
    }
  };

  // Get file icon based on type
  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <FileImage className="h-4 w-4" />;
    if (type.startsWith('video/')) return <FileVideo className="h-4 w-4" />;
    return <FileIcon className="h-4 w-4" />;
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const onSubmit = async (values: IdeaFormValues) => {
    try {
      setIsSubmitting(true);

      // Get the actual user ID from users table based on auth UID
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('id')
        .eq('uid', currentUser.id)
        .single();

      if (userError || !userData) {
        toast.error('خطأ في تحديد المستخدم');
        return;
      }

      const actualUserId = userData.id;

      // Prepare entry data with snake_case for database
      // Fix timezone issue - use local date parts
      const localDate = new Date(values.date);
      const year = localDate.getFullYear();
      const month = String(localDate.getMonth() + 1).padStart(2, '0');
      const day = String(localDate.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;

      const entryData = {
        client_id: values.clientId,
        date: dateString,
        title: values.title,
        platform: values.platform,
        content_type: values.contentType,
        post_goal: values.postGoal,
        content_pillar: values.contentPillar,
        language: values.language,
        campaign: values.campaign || null,
        target_audience: values.targetAudience || null,
        caption: values.caption || null,
        cta: values.cta || null,
        hashtags: values.hashtags || null,
        design_notes: values.designNotes || null,
        reference_url: values.referenceUrl || null,
        has_logo: values.hasLogo,
        has_brand_guide: values.hasBrandGuide,
        has_raw_images: values.hasRawImages,
        has_product_library: values.hasProductLibrary,
        aspect_ratio: values.aspectRatio || null,
        video_duration: values.videoDuration || null,
        export_settings: values.exportSettings || null,
        has_subtitles: values.hasSubtitles,
        writer_id: values.writerId || null,
        designer_id: values.designerId || null,
        approval_status: values.approvalStatus,
        publish_method: values.publishMethod || null,
        scheduling_tool: values.schedulingTool || null,
        post_url: values.postUrl || null,
        has_boost: values.hasBoost,
        utm_parameters: values.utmParameters || null,
        reach: values.reach || null,
        impressions: values.impressions || null,
        likes: values.likes || null,
        comments: values.comments || null,
        shares: values.shares || null,
        saves: values.saves || null,
        ctr: values.ctr || null,
        cpc: values.cpc || null,
        cpl: values.cpl || null,
        roas: values.roas || null,
        performance_notes: values.performanceNotes || null,
        generated_images: generatedImages.length > 0 ? generatedImages : null,
        uploaded_files: uploadedFiles.length > 0 ? uploadedFiles : null,
        updated_by: actualUserId,
      };

      if (isEditing && editingEntry) {
        // Update existing idea
        const { error } = await supabase
          .from('creative_ideas')
          .update(entryData)
          .eq('id', editingEntry.id);

        if (error) throw error;
      } else {
        // Insert new idea
        const { error } = await supabase
          .from('creative_ideas')
          .insert({
            ...entryData,
            created_by: actualUserId,
          });

        if (error) throw error;
      }

      toast.success(isEditing ? 'تم تحديث الفكرة بنجاح' : 'تم إضافة الفكرة بنجاح');

      // Close dialog and refresh
      onOpenChange(false);

      // Refresh router to get updated data
      router.refresh();

    } catch (error: any) {
      console.error('Error adding idea:', error);
      toast.error(error.message || 'حدث خطأ أثناء إضافة الفكرة');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter users by role
  const writers = users.filter(u => ['content', 'creative'].includes(u.role));
  const designers = users.filter(u => ['designer', 'creative'].includes(u.role));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'تعديل الفكرة' : 'إضافة فكرة جديدة'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'قم بتعديل تفاصيل الفكرة الإبداعية.'
              : 'أدخل تفاصيل الفكرة الإبداعية الجديدة لتقويم المحتوى.'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Tabs defaultValue="planning" className="w-full">
              <TabsList className="grid w-full grid-cols-7">
                <TabsTrigger value="planning">التخطيط</TabsTrigger>
                <TabsTrigger value="creative">الإبداع</TabsTrigger>
                <TabsTrigger value="technical">التقني</TabsTrigger>
                <TabsTrigger value="workflow">العمل</TabsTrigger>
                <TabsTrigger value="publishing">النشر</TabsTrigger>
                <TabsTrigger value="performance">الأداء</TabsTrigger>
                <TabsTrigger value="ai-image">
                  <Sparkles className="ml-1 h-4 w-4" />
                  اصنع صورة
                </TabsTrigger>
              </TabsList>

              {/* Tab 1: التخطيط والمعلومات الأساسية */}
              <TabsContent value="planning" className="space-y-4">
                <h3 className="text-lg font-semibold">1. التخطيط والمعلومات الأساسية</h3>

                <FormField
                  control={form.control}
                  name="clientId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>العميل *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر العميل..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {clients.map(client => (
                            <SelectItem key={client.id} value={client.id}>
                              {client.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>التاريخ *</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                'w-full pl-3 text-right font-normal',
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
                            disabled={(date) => date < new Date('1900-01-01')}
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
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>العنوان/الفكرة الأساسية *</FormLabel>
                      <FormControl>
                        <Input placeholder="مثال: عرض خاص على منتجات الصيف" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="platform"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>المنصّة *</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر المنصة..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="facebook">Facebook</SelectItem>
                            <SelectItem value="instagram">Instagram</SelectItem>
                            <SelectItem value="twitter">Twitter/X</SelectItem>
                            <SelectItem value="linkedin">LinkedIn</SelectItem>
                            <SelectItem value="tiktok">TikTok</SelectItem>
                            <SelectItem value="snapchat">Snapchat</SelectItem>
                            <SelectItem value="youtube">YouTube</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="contentType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>نوع المحتوى *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر النوع..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="image">صورة</SelectItem>
                            <SelectItem value="carousel">كاروسيل</SelectItem>
                            <SelectItem value="video">فيديو</SelectItem>
                            <SelectItem value="reel">ريل</SelectItem>
                            <SelectItem value="story">ستوري</SelectItem>
                            <SelectItem value="article">مقال</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="postGoal"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>هدف البوست *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر الهدف..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="awareness">وعي بالعلامة</SelectItem>
                            <SelectItem value="engagement">تفاعل</SelectItem>
                            <SelectItem value="traffic">زيارات</SelectItem>
                            <SelectItem value="leads">عملاء محتملون</SelectItem>
                            <SelectItem value="sales">مبيعات</SelectItem>
                            <SelectItem value="education">تثقيف</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="contentPillar"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>ركيزة المحتوى *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر الركيزة..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="product">منتج</SelectItem>
                            <SelectItem value="service">خدمة</SelectItem>
                            <SelectItem value="tips">نصائح</SelectItem>
                            <SelectItem value="story">قصة</SelectItem>
                            <SelectItem value="testimonial">شهادة عميل</SelectItem>
                            <SelectItem value="behind-scenes">خلف الكواليس</SelectItem>
                            <SelectItem value="promotion">عرض</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="language"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>اللغة *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر اللغة..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="ar">العربية</SelectItem>
                            <SelectItem value="en">English</SelectItem>
                            <SelectItem value="ar-en">ثنائي اللغة</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="campaign"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>الحملة/الكامبين</FormLabel>
                        <FormControl>
                          <Input placeholder="اسم الحملة التابع لها البوست..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="targetAudience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الجمهور المستهدف</FormLabel>
                      <FormControl>
                        <Input placeholder="مثال: سيدات 18-24، مهتمون بالجمال..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>

              {/* Tab 2: تفاصيل الكرييتيف والنسخ */}
              <TabsContent value="creative" className="space-y-4">
                <h3 className="text-lg font-semibold">2. تفاصيل الكرييتيف والنسخ</h3>

                <FormField
                  control={form.control}
                  name="caption"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>النص/الكابتشن</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="اكتب النص الكامل للمنشور..."
                          className="min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="cta"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>CTA</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر CTA..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="shop-now">تسوق الآن</SelectItem>
                          <SelectItem value="learn-more">اعرف المزيد</SelectItem>
                          <SelectItem value="sign-up">سجل الآن</SelectItem>
                          <SelectItem value="contact-us">تواصل معنا</SelectItem>
                          <SelectItem value="download">حمّل الآن</SelectItem>
                          <SelectItem value="watch-now">شاهد الآن</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="hashtags"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الهاشتاجات</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="#هاشتاج1 #هاشتاج2 #هاشتاج3"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="designNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ملاحظات التصميم</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="أي ملاحظات أو تعليمات للمصمم..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="referenceUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المراجع/الريفرنس (URL)</FormLabel>
                      <FormControl>
                        <Input
                          type="url"
                          placeholder="https://example.com/reference"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-2">
                  <FormLabel>الأصول المتاحة</FormLabel>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="hasLogo"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-x-reverse">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="!mt-0 cursor-pointer">لوجو</FormLabel>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="hasBrandGuide"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-x-reverse">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="!mt-0 cursor-pointer">دليل هوية</FormLabel>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="hasRawImages"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-x-reverse">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="!mt-0 cursor-pointer">صور خام</FormLabel>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="hasProductLibrary"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-x-reverse">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="!mt-0 cursor-pointer">مكتبة منتجات</FormLabel>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* قسم رفع الصور والفيديوهات */}
                <div className="space-y-3 mt-6 pt-6 border-t">
                  <div className="flex items-center justify-between">
                    <FormLabel className="text-base">رفع الصور والفيديوهات</FormLabel>
                    <div className="relative">
                      <input
                        id="creative-file-upload"
                        type="file"
                        multiple
                        accept="image/*,video/*"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        onChange={handleFileUpload}
                        disabled={fileUpload.isUploading || (!editingClient?.id && !form.watch('clientId'))}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={fileUpload.isUploading || (!editingClient?.id && !form.watch('clientId'))}
                      >
                        <Upload className="ml-2 h-4 w-4" />
                        {fileUpload.isUploading ? 'جاري الرفع...' : 'رفع ملفات'}
                      </Button>
                    </div>
                  </div>

                  {fileUpload.isUploading && (
                    <div className="rounded-lg border p-3 bg-blue-50">
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span className="text-sm">جاري رفع الملفات... {fileUpload.progress}%</span>
                      </div>
                    </div>
                  )}

                  {uploadedFiles.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground">الملفات المرفوعة ({uploadedFiles.length})</p>
                      <div className="grid gap-2">
                        {uploadedFiles.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                          >
                            <div className="flex-shrink-0">
                              {getFileIcon(file.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{file.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatFileSize(file.size)} • {file.type.split('/')[0] === 'image' ? 'صورة' : 'فيديو'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => window.open(file.url, '_blank')}
                                className="h-8 px-2"
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveFile(index)}
                                className="h-8 px-2 text-destructive hover:text-destructive"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {uploadedFiles.length === 0 && !fileUpload.isUploading && (
                    <div className="text-center p-6 rounded-lg border border-dashed">
                      <Upload className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm text-muted-foreground">
                        {!editingClient?.id && !form.watch('clientId')
                          ? 'يجب اختيار العميل أولاً لرفع الملفات'
                          : 'اضغط على "رفع ملفات" لإضافة صور أو فيديوهات'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        الحد الأقصى: 100 ميجابايت لكل ملف
                      </p>
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* Tab 3: المواصفات الفنية */}
              <TabsContent value="technical" className="space-y-4">
                <h3 className="text-lg font-semibold">3. المواصفات الفنية</h3>

                <FormField
                  control={form.control}
                  name="aspectRatio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المقاس/النسبة</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر المقاس..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="1:1">1:1 (مربع)</SelectItem>
                          <SelectItem value="4:5">4:5 (عمودي)</SelectItem>
                          <SelectItem value="9:16">9:16 (ستوري/ريل)</SelectItem>
                          <SelectItem value="16:9">16:9 (أفقي)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="videoDuration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>مدة الفيديو (ثوانٍ)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="30" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="exportSettings"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>إعداد التصدير</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر الإعداد..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="hd-1080p">HD 1080p</SelectItem>
                          <SelectItem value="hd-720p">HD 720p</SelectItem>
                          <SelectItem value="4k">4K</SelectItem>
                          <SelectItem value="optimized">محسّن للويب</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="hasSubtitles"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2 space-x-reverse">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="!mt-0 cursor-pointer">الترجمة/Subtitles</FormLabel>
                    </FormItem>
                  )}
                />
              </TabsContent>

              {/* Tab 4: سير العمل والتسليمات */}
              <TabsContent value="workflow" className="space-y-4">
                <h3 className="text-lg font-semibold">4. سير العمل والتسليمات</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="writerId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>المسؤول عن الكتابة</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر مستخدم..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {writers.map(user => (
                              <SelectItem key={user.id} value={user.id}>
                                {user.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="designerId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>المسؤول عن التصميم</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر مستخدم..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {designers.map(user => (
                              <SelectItem key={user.id} value={user.id}>
                                {user.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="approvalStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>حالة الموافقة</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="draft">مسودة (Draft)</SelectItem>
                          <SelectItem value="pending">قيد المراجعة</SelectItem>
                          <SelectItem value="approved">معتمد</SelectItem>
                          <SelectItem value="rejected">مرفوض</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>

              {/* Tab 5: النشر والترويج */}
              <TabsContent value="publishing" className="space-y-4">
                <h3 className="text-lg font-semibold">5. النشر والترويج</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="publishMethod"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>طريقة النشر</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر الطريقة..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="manual">يدوي</SelectItem>
                            <SelectItem value="scheduled">مجدول</SelectItem>
                            <SelectItem value="automated">تلقائي</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="schedulingTool"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>أداة الجدولة</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر الأداة..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="meta-business">Meta Business Suite</SelectItem>
                            <SelectItem value="hootsuite">Hootsuite</SelectItem>
                            <SelectItem value="buffer">Buffer</SelectItem>
                            <SelectItem value="later">Later</SelectItem>
                            <SelectItem value="sprout">Sprout Social</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="postUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>رابط المنشور بعد النشر</FormLabel>
                      <FormControl>
                        <Input
                          type="url"
                          placeholder="https://..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="hasBoost"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2 space-x-reverse">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="!mt-0 cursor-pointer">Boost/Ads</FormLabel>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="utmParameters"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>UTM Parameters</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="utm_source=..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>

              {/* Tab 6: قياس الأداء */}
              <TabsContent value="performance" className="space-y-4">
                <h3 className="text-lg font-semibold">6. قياس الأداء</h3>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="reach"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reach</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="impressions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Impressions</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="likes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Likes</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="comments"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Comments</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="shares"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Shares</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="saves"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Saves</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="ctr"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>CTR (%)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="cpc"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>CPC</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="cpl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>CPL</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="roas"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>ROAS</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="performanceNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ملاحظات الأداء</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="أي ملاحظات حول أداء المنشور..."
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </TabsContent>

              {/* Tab 7: AI Image Generation - اصنع صورة */}
              <TabsContent value="ai-image" className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Sparkles className="h-5 w-5" />
                  توليد صورة بالذكاء الاصطناعي
                </h3>

                {/* Step 1: Show current content */}
                <div className="rounded-lg border p-4 bg-muted/50 space-y-3">
                  <h4 className="font-semibold text-sm">محتوى الفكرة الحالي:</h4>
                  <div className="space-y-2 text-sm">
                    {form.watch('title') && (
                      <p><span className="font-medium">العنوان:</span> {form.watch('title')}</p>
                    )}
                    {form.watch('caption') && (
                      <p><span className="font-medium">الكابشن:</span> {form.watch('caption')}</p>
                    )}
                    {form.watch('designNotes') && (
                      <p><span className="font-medium">ملاحظات التصميم:</span> {form.watch('designNotes')}</p>
                    )}
                    {form.watch('platform') && (
                      <p><span className="font-medium">المنصة:</span> {form.watch('platform')}</p>
                    )}
                    {form.watch('contentType') && (
                      <p><span className="font-medium">نوع المحتوى:</span> {form.watch('contentType')}</p>
                    )}
                  </div>
                </div>

                {/* Step 2: Generate Prompt */}
                <div className="space-y-3">
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 mb-3">
                    <p className="text-xs text-blue-800 leading-relaxed">
                      💡 <strong>ملاحظة مهمة:</strong> يتم توليد البرومبت (النص الوصفي) باستخدام نماذج الذكاء الاصطناعي المجانية:
                      <br />
                      • <strong>OpenRouter ⭐ (موصى به)</strong>: نماذج مجانية <strong>غير محدودة</strong> (Llama, DeepSeek, Mistral, Qwen)
                      <br />
                      • <strong>Gemini ⚠️</strong>: نموذج Google (حصة محدودة يومياً - قد تنفد)
                      <br />
                      ثم يتم توليد الصورة باستخدام <strong>FLUX Models</strong> ⚡ (Hugging Face - مجانية وسريعة).
                      <br />
                      <strong className="text-amber-700">⚠️ إذا نفدت حصة Gemini، استخدم OpenRouter!</strong>
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="text-sm font-medium mb-2 block">اختر مزود البرومبت:</label>
                      <Select
                        value={promptProvider}
                        onValueChange={(value: any) => setPromptProvider(value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="openrouter-llama">OpenRouter (Llama 3.3 8B - موصى به)</SelectItem>
                          <SelectItem value="openrouter-deepseek">OpenRouter (DeepSeek R1 - قوي)</SelectItem>
                          <SelectItem value="openrouter-mistral">OpenRouter (Mistral Small 3 - سريع)</SelectItem>
                          <SelectItem value="openrouter-qwen">OpenRouter (Qwen 2.5 32B - متعدد)</SelectItem>
                          <SelectItem value="gemini-api">Gemini API (مباشر)</SelectItem>
                          <SelectItem value="gemini-backup">Gemini Backup (احتياطي)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-end">
                      <Button
                        type="button"
                        onClick={handleGeneratePrompt}
                        disabled={isGeneratingPrompt || !form.watch('title')}
                        className="w-full"
                        variant="outline"
                      >
                        {isGeneratingPrompt && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                        {isGeneratingPrompt ? 'جاري توليد البرومبت...' : '1. أنشئ برومبت من المحتوى'}
                      </Button>
                    </div>
                  </div>

                  {generatedPrompt && (
                    <div className="rounded-lg border p-4 bg-primary/5 space-y-2">
                      <h4 className="font-semibold text-sm">البرومبت المُولَّد:</h4>
                      <p className="text-sm leading-relaxed">{generatedPrompt}</p>
                    </div>
                  )}
                </div>

                {/* Step 3: Select Model and Generate Image */}
                {generatedPrompt && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium mb-2 block">اختر نموذج توليد الصورة:</label>
                      <Select
                        value={selectedModel}
                        onValueChange={(value: any) => setSelectedModel(value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="qwen-image">FLUX Schnell Fast ⚡ (Hugging Face - سريع جداً)</SelectItem>
                          <SelectItem value="flux-dev">FLUX.1-dev (Hugging Face - موصى به)</SelectItem>
                          <SelectItem value="flux-schnell">FLUX.1-schnell (Hugging Face - أسرع)</SelectItem>
                          <SelectItem value="sdxl">Stable Diffusion XL (Hugging Face)</SelectItem>
                          <SelectItem value="sd-3">Stable Diffusion 3 (Hugging Face)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      type="button"
                      onClick={handleGenerateImage}
                      disabled={isGeneratingImage}
                      className="w-full"
                    >
                      {isGeneratingImage && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                      {isGeneratingImage ? 'جاري توليد الصورة...' : '2. ولِّد الصورة'}
                    </Button>
                  </div>
                )}

                {/* Step 4: Display Generated Images */}
                {generatedImages.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm">الصور المولدة ({generatedImages.length}):</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {generatedImages.map((image, index) => (
                        <div key={index} className="rounded-lg border overflow-hidden">
                          <div className="relative aspect-square bg-muted">
                            <Image
                              src={image.url}
                              alt={`Generated image ${index + 1}`}
                              fill
                              className="object-contain"
                            />
                          </div>
                          <div className="p-3 space-y-2">
                            <p className="text-xs text-muted-foreground">
                              <span className="font-medium">النموذج:</span> {image.model}
                            </p>
                            {image.provider && (
                              <p className="text-xs text-muted-foreground">
                                <span className="font-medium">مزود البرومبت:</span> {image.provider}
                              </p>
                            )}
                            {image.prompt && (
                              <div className="rounded bg-muted/50 p-2">
                                <p className="text-xs text-muted-foreground">
                                  <span className="font-medium">البرومبت:</span>
                                </p>
                                <p className="text-xs mt-1 leading-relaxed">{image.prompt}</p>
                              </div>
                            )}
                            <p className="text-xs text-muted-foreground">
                              <span className="font-medium">التاريخ:</span>{' '}
                              {new Date(image.generated_at).toLocaleString('ar-EG')}
                            </p>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-full"
                              onClick={() => handleDownloadImage(image.url, index)}
                            >
                              <Download className="ml-2 h-4 w-4" />
                              تحميل الصورة
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {generatedImages.length === 0 && !generatedPrompt && (
                  <div className="text-center p-8 text-muted-foreground">
                    <ImageIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p className="text-sm">
                      قم بملء معلومات الفكرة (العنوان، الكابشن، ملاحظات التصميم) ثم اضغط على "أنشئ برومبت"
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>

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
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditing ? 'تحديث الفكرة' : 'إضافة الفكرة'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
