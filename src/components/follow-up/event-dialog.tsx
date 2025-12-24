'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';
import type { FollowUpEvent, Client, User, ContactType, EventStatus, EventOutcome } from '@/lib/types';

interface EventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event?: FollowUpEvent | null;
  clients: Client[];
  teamMembers: User[];
  onSave: (data: Partial<FollowUpEvent>) => Promise<void>;
  selectedDate?: Date;
  selectedClientId?: string;
}

const CONTACT_TYPES: { value: ContactType; label: string }[] = [
  { value: 'phone', label: 'مكالمة هاتفية' },
  { value: 'onsite_meeting', label: 'مقابلة في المكتب' },
  { value: 'online_meeting', label: 'اجتماع أونلاين' },
  { value: 'other', label: 'أخرى' },
];

const EVENT_STATUSES: { value: EventStatus; label: string }[] = [
  { value: 'scheduled', label: 'مجدول' },
  { value: 'completed', label: 'تم' },
  { value: 'canceled', label: 'ألغي' },
  { value: 'no_show', label: 'لم يحضر' },
  { value: 'rescheduled', label: 'تم تغيير الموعد' },
];

const EVENT_OUTCOMES: { value: EventOutcome; label: string }[] = [
  { value: 'interested', label: 'مهتم' },
  { value: 'not_interested', label: 'غير مهتم' },
  { value: 'need_thinking', label: 'يحتاج يفكر' },
  { value: 'need_proposal', label: 'يحتاج عرض سعر' },
  { value: 'closed_won', label: 'تم التعاقد' },
  { value: 'closed_lost', label: 'الصفقة خُسرت' },
];

const REMINDER_OPTIONS = [
  { value: 15, label: '15 دقيقة' },
  { value: 30, label: '30 دقيقة' },
  { value: 60, label: 'ساعة' },
  { value: 1440, label: 'يوم' },
];

const DEFAULT_REQUIREMENTS = [
  'إحضار الهوية البصرية واللوجو',
  'إحضار صور أو عينات من المنتجات',
  'حضور صاحب القرار',
  'تحضير عروض الأسعار',
  'تحضير لينكات السوشيال ميديا',
];

export function EventDialog({
  open,
  onOpenChange,
  event,
  clients,
  teamMembers,
  onSave,
  selectedDate,
  selectedClientId,
}: EventDialogProps) {
  const [loading, setLoading] = useState(false);
  const [selectedRequirements, setSelectedRequirements] = useState<string[]>([]);
  const [customRequirement, setCustomRequirement] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);

  const { register, handleSubmit, reset, watch, setValue } = useForm<Partial<FollowUpEvent>>();

  const selectedStatus = watch('status');
  const isCompleted = selectedStatus === 'completed';

  useEffect(() => {
    if (event) {
      reset(event);
      setSelectedRequirements(event.requirements || []);
      setReminderEnabled(!!event.reminder_before_minutes);
    } else if (selectedDate) {
      reset({
        client_id: selectedClientId,
        start_at: format(selectedDate, "yyyy-MM-dd'T'09:00"),
        end_at: format(selectedDate, "yyyy-MM-dd'T'10:00"),
        status: 'scheduled',
        contact_type: 'phone',
      });
    }
  }, [event, selectedDate, selectedClientId, reset]);

  const onSubmit = async (data: Partial<FollowUpEvent>) => {
    setLoading(true);
    try {
      await onSave({
        ...data,
        requirements: selectedRequirements,
        reminder_before_minutes: reminderEnabled ? data.reminder_before_minutes : undefined,
      });
      onOpenChange(false);
      reset();
      setSelectedRequirements([]);
      setCustomRequirement('');
    } catch (error) {
      console.error('Error saving event:', error);
    } finally {
      setLoading(false);
    }
  };

  const addRequirement = (req: string) => {
    if (req && !selectedRequirements.includes(req)) {
      setSelectedRequirements([...selectedRequirements, req]);
    }
  };

  const removeRequirement = (req: string) => {
    setSelectedRequirements(selectedRequirements.filter((r) => r !== req));
  };

  const addCustomRequirement = () => {
    if (customRequirement.trim()) {
      addRequirement(customRequirement.trim());
      setCustomRequirement('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>
            {event ? 'تعديل موعد المتابعة' : 'إضافة موعد متابعة جديد'}
          </DialogTitle>
          <DialogDescription>
            املأ التفاصيل التالية لجدولة موعد متابعة مع العميل
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Client Selection */}
          <div className="space-y-2">
            <Label htmlFor="client_id">العميل *</Label>
            <Select
              value={watch('client_id')}
              onValueChange={(value) => setValue('client_id', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر العميل" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name} - {client.phone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">عنوان الموعد *</Label>
            <Input
              id="title"
              {...register('title', { required: true })}
              placeholder="مثال: مكالمة تعريف بالخدمات"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">الوصف</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="وصف تفصيلي لهدف المتابعة..."
              rows={3}
            />
          </div>

          {/* Contact Type & Status */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>نوع التواصل *</Label>
              <Select
                value={watch('contact_type')}
                onValueChange={(value) => setValue('contact_type', value as ContactType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONTACT_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>الحالة</Label>
              <Select
                value={watch('status')}
                onValueChange={(value) => setValue('status', value as EventStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_STATUSES.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_at">وقت البداية *</Label>
              <Input
                id="start_at"
                type="datetime-local"
                {...register('start_at', { required: true })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_at">وقت النهاية *</Label>
              <Input
                id="end_at"
                type="datetime-local"
                {...register('end_at', { required: true })}
              />
            </div>
          </div>

          {/* Assigned To */}
          <div className="space-y-2">
            <Label>المسؤول عن المتابعة *</Label>
            <Select
              value={watch('assigned_to_id')}
              onValueChange={(value) => setValue('assigned_to_id', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر المسؤول" />
              </SelectTrigger>
              <SelectContent>
                {teamMembers.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Location & Meeting Link */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="location">المكان</Label>
              <Input
                id="location"
                {...register('location')}
                placeholder="عنوان أو اسم المنصة"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="meeting_link">رابط الاجتماع</Label>
              <Input
                id="meeting_link"
                type="url"
                {...register('meeting_link')}
                placeholder="https://..."
              />
            </div>
          </div>

          {/* Requirements */}
          <div className="space-y-2">
            <Label>متطلبات اللقاء</Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {DEFAULT_REQUIREMENTS.map((req) => (
                <Badge
                  key={req}
                  variant={selectedRequirements.includes(req) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() =>
                    selectedRequirements.includes(req)
                      ? removeRequirement(req)
                      : addRequirement(req)
                  }
                >
                  {req}
                </Badge>
              ))}
            </div>

            {/* Selected requirements */}
            {selectedRequirements.filter((r) => !DEFAULT_REQUIREMENTS.includes(r)).length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {selectedRequirements
                  .filter((r) => !DEFAULT_REQUIREMENTS.includes(r))
                  .map((req) => (
                    <Badge key={req} variant="secondary">
                      {req}
                      <X
                        className="h-3 w-3 mr-1 cursor-pointer"
                        onClick={() => removeRequirement(req)}
                      />
                    </Badge>
                  ))}
              </div>
            )}

            {/* Add custom requirement */}
            <div className="flex gap-2">
              <Input
                value={customRequirement}
                onChange={(e) => setCustomRequirement(e.target.value)}
                placeholder="إضافة متطلب مخصص..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomRequirement();
                  }
                }}
              />
              <Button type="button" variant="outline" onClick={addCustomRequirement}>
                إضافة
              </Button>
            </div>
          </div>

          {/* Reminder */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>تذكير قبل الموعد</Label>
              <Switch checked={reminderEnabled} onCheckedChange={setReminderEnabled} />
            </div>
            {reminderEnabled && (
              <Select
                value={watch('reminder_before_minutes')?.toString()}
                onValueChange={(value) => setValue('reminder_before_minutes', parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر الوقت" />
                </SelectTrigger>
                <SelectContent>
                  {REMINDER_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Outcome (only if completed) */}
          {isCompleted && (
            <>
              <div className="space-y-2">
                <Label>نتيجة الموعد</Label>
                <Select
                  value={watch('outcome')}
                  onValueChange={(value) => setValue('outcome', value as EventOutcome)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر النتيجة" />
                  </SelectTrigger>
                  <SelectContent>
                    {EVENT_OUTCOMES.map((outcome) => (
                      <SelectItem key={outcome.value} value={outcome.value}>
                        {outcome.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="outcome_notes">ملخص ما حدث</Label>
                <Textarea
                  id="outcome_notes"
                  {...register('outcome_notes')}
                  placeholder="اكتب ملخصاً لما حدث في الموعد والخطوة القادمة..."
                  rows={3}
                />
              </div>
            </>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'جاري الحفظ...' : 'حفظ'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
