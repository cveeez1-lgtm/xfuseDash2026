'use client';

import { useState } from 'react';
import { InteractionType, EventOutcome, ActivityLogEntry } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { createBrowserClient } from '@/lib/supabase/client';
import {
  Phone,
  MessageSquare,
  Users,
  Video,
  Mail,
  Activity,
  Plus,
  Save,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

interface AddInteractionFormProps {
  clientId: string;
  currentActivityLog: ActivityLogEntry[];
  currentUserId: string;
  currentUserName: string;
}

// أيقونات أنواع التفاعل
const interactionTypeIcons: Record<InteractionType, React.ReactNode> = {
  phone_call: <Phone className="h-4 w-4" />,
  whatsapp_message: <MessageSquare className="h-4 w-4" />,
  onsite_visit: <Users className="h-4 w-4" />,
  online_meeting: <Video className="h-4 w-4" />,
  email: <Mail className="h-4 w-4" />,
  other: <Activity className="h-4 w-4" />,
};

// تسميات أنواع التفاعل
const interactionTypeLabels: Record<InteractionType, string> = {
  phone_call: 'مكالمة هاتفية',
  whatsapp_message: 'رسالة واتساب',
  onsite_visit: 'زيارة ميدانية',
  online_meeting: 'اجتماع أونلاين',
  email: 'بريد إلكتروني',
  other: 'أخرى',
};

// تسميات النتائج
const outcomeLabels: Record<EventOutcome, string> = {
  interested: 'مهتم جدًا ✅',
  not_interested: 'غير مهتم ❌',
  need_thinking: 'يحتاج يفكر 🤔',
  need_proposal: 'يحتاج عرض سعر 📄',
  closed_won: 'تم إغلاق الصفقة 🎉',
  closed_lost: 'خسارة الصفقة 💔',
};

export function AddInteractionForm({
  clientId,
  currentActivityLog,
  currentUserId,
  currentUserName,
}: AddInteractionFormProps) {
  const { toast } = useToast();
  const router = useRouter();
  const supabase = createBrowserClient();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    interactionType: '' as InteractionType,
    details: '',
    outcome: '' as EventOutcome,
    outcomeNotes: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.interactionType || !formData.details.trim()) {
      toast({
        title: 'خطأ',
        description: 'الرجاء اختيار نوع التفاعل وكتابة الملخص',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // إنشاء سجل جديد
      const newEntry: ActivityLogEntry = {
        id: crypto.randomUUID(),
        action: 'client_interaction',
        performedBy: currentUserId,
        performedByName: currentUserName,
        timestamp: new Date().toISOString(),
        details: formData.details,
        interaction_type: formData.interactionType,
        outcome: formData.outcome || undefined,
        outcome_notes: formData.outcomeNotes || undefined,
      };

      // إضافة السجل الجديد إلى activity_log
      const updatedActivityLog = [...currentActivityLog, newEntry];

      // تحديث قاعدة البيانات
      const { error } = await supabase
        .from('clients')
        .update({
          activity_log: updatedActivityLog,
          last_follow_up_at: new Date().toISOString(),
        })
        .eq('id', clientId.toString());

      if (error) throw error;

      toast({
        title: 'تم الحفظ',
        description: 'تم إضافة التفاعل بنجاح',
      });

      // إعادة تعيين النموذج
      setFormData({
        interactionType: '' as InteractionType,
        details: '',
        outcome: '' as EventOutcome,
        outcomeNotes: '',
      });
      setIsExpanded(false);

      // تحديث الصفحة
      router.refresh();
    } catch (error: any) {
      console.error('Error adding interaction:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'فشل إضافة التفاعل',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isExpanded) {
    return (
      <Card>
        <CardContent className="pt-6">
          <Button
            onClick={() => setIsExpanded(true)}
            className="w-full"
            variant="outline"
            size="lg"
          >
            <Plus className="ml-2 h-5 w-5" />
            إضافة تفاعل جديد
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>إضافة تفاعل جديد</CardTitle>
        <CardDescription>سجل التفاعل الأخير مع العميل وحدد النتيجة</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* نوع التفاعل */}
          <div className="space-y-2">
            <Label htmlFor="interaction-type">نوع التفاعل *</Label>
            <Select
              value={formData.interactionType}
              onValueChange={(value) =>
                setFormData({ ...formData, interactionType: value as InteractionType })
              }
            >
              <SelectTrigger id="interaction-type">
                <SelectValue placeholder="اختر نوع التفاعل" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(interactionTypeLabels).map(([key, label]) => {
                  const Icon = interactionTypeIcons[key as InteractionType];
                  return (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        {Icon}
                        {label}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* ملخص التفاعل */}
          <div className="space-y-2">
            <Label htmlFor="details">ملخص التفاعل *</Label>
            <Textarea
              id="details"
              value={formData.details}
              onChange={(e) => setFormData({ ...formData, details: e.target.value })}
              placeholder="اكتب ملخصًا عن التفاعل مع العميل..."
              className="min-h-[100px]"
              required
            />
            <p className="text-xs text-muted-foreground">
              مثال: تم الاتصال بالعميل ومناقشة الخدمات المطلوبة، أبدى اهتمامًا بحملة
              إعلانات فيسبوك.
            </p>
          </div>

          {/* نتيجة التفاعل */}
          <div className="space-y-2">
            <Label htmlFor="outcome">نتيجة التفاعل (اختياري)</Label>
            <Select
              value={formData.outcome}
              onValueChange={(value) =>
                setFormData({ ...formData, outcome: value as EventOutcome })
              }
            >
              <SelectTrigger id="outcome">
                <SelectValue placeholder="اختر نتيجة التفاعل" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">بدون تحديد</SelectItem>
                {Object.entries(outcomeLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* ملاحظات النتيجة */}
          {formData.outcome && (
            <div className="space-y-2">
              <Label htmlFor="outcome-notes">ملاحظات إضافية على النتيجة (اختياري)</Label>
              <Textarea
                id="outcome-notes"
                value={formData.outcomeNotes}
                onChange={(e) => setFormData({ ...formData, outcomeNotes: e.target.value })}
                placeholder="أضف أي تفاصيل إضافية عن النتيجة..."
                className="min-h-[80px]"
              />
            </div>
          )}

          {/* أزرار الإجراءات */}
          <div className="flex gap-2 pt-2">
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              <Save className="ml-2 h-4 w-4" />
              {isSubmitting ? 'جاري الحفظ...' : 'حفظ التفاعل'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsExpanded(false);
                setFormData({
                  interactionType: '' as InteractionType,
                  details: '',
                  outcome: '' as EventOutcome,
                  outcomeNotes: '',
                });
              }}
              disabled={isSubmitting}
            >
              إلغاء
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
