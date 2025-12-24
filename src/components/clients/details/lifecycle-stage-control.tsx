'use client';

import { useState } from 'react';
import { LifecycleStage, UserRole } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  TrendingUp,
  Users,
  MessageSquare,
  CheckCircle,
  XCircle,
  ChevronDown,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

interface LifecycleStageControlProps {
  clientId: string;
  currentStage?: LifecycleStage;
  userRole: UserRole;
  rejectionReason?: string;
}

// تعريف المراحل مع الألوان والأيقونات
const LIFECYCLE_STAGES = {
  lead: {
    label: 'عميل محتمل',
    color: 'bg-gray-100 text-gray-700 border-gray-300',
    icon: TrendingUp,
  },
  follow_up: {
    label: 'قيد المتابعة',
    color: 'bg-blue-100 text-blue-700 border-blue-300',
    icon: Users,
  },
  consultation: {
    label: 'استشاري',
    color: 'bg-purple-100 text-purple-700 border-purple-300',
    icon: MessageSquare,
  },
  subscribed: {
    label: 'مشترك',
    color: 'bg-green-100 text-green-700 border-green-300',
    icon: CheckCircle,
  },
  rejected: {
    label: 'مرفوض',
    color: 'bg-red-100 text-red-700 border-red-300',
    icon: XCircle,
  },
} as const;

export function LifecycleStageControl({
  clientId,
  currentStage = 'lead',
  userRole,
  rejectionReason,
}: LifecycleStageControlProps) {
  const { toast } = useToast();
  const router = useRouter();
  const supabase = createBrowserClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState<LifecycleStage>(currentStage);
  const [reason, setReason] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // التحقق من صلاحية المستخدم
  const canEdit = ['admin', 'moderator', 'pr'].includes(userRole);

  const currentStageData = LIFECYCLE_STAGES[currentStage];
  const Icon = currentStageData.icon;

  const handleStageChange = async () => {
    // التحقق من إدخال سبب الرفض إذا كانت المرحلة rejected
    if (selectedStage === 'rejected' && !reason.trim()) {
      toast({
        title: 'خطأ',
        description: 'يجب إدخال سبب رفض العميل',
        variant: 'destructive',
      });
      return;
    }

    setIsUpdating(true);

    try {
      // 1. تحقق من المستخدم أولاً
      const { data: { user } } = await supabase.auth.getUser();
      console.log('🔍 Current user:', user?.id);

      if (!user) {
        throw new Error('يجب تسجيل الدخول أولاً');
      }

      // 2. تحضير البيانات للتحديث
      const updateData: any = {
        lifecycle_stage: selectedStage,
        updated_at: new Date().toISOString(),
      };

      // إضافة سبب الرفض إذا كانت المرحلة rejected
      if (selectedStage === 'rejected') {
        updateData.rejection_reason = reason;
      }

      console.log('📝 Update data:', updateData);
      console.log('🎯 Client ID:', clientId);

      // 3. تنفيذ التحديث
      // تأكد من أن clientId هو UUID string صحيح
      const { data, error } = await supabase
        .from('clients')
        .update(updateData)
        .eq('id', clientId.toString())
        .select()
        .single();

      console.log('✅ Update response:', { data, error });

      if (error) {
        console.error('❌ Supabase error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        });
        throw error;
      }

      if (!data) {
        throw new Error('لم يتم العثور على العميل أو ليس لديك صلاحية التعديل');
      }

      toast({
        title: 'تم التحديث',
        description: `تم تغيير مرحلة العميل إلى "${LIFECYCLE_STAGES[selectedStage].label}" بنجاح`,
      });

      setIsDialogOpen(false);
      setReason('');
      router.refresh();
    } catch (error: any) {
      console.error('Error updating lifecycle stage:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'فشل تحديث مرحلة العميل',
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {/* Badge عرض المرحلة الحالية */}
      <Badge className={`${currentStageData.color} border px-3 py-1 gap-2`} variant="outline">
        <Icon className="h-3.5 w-3.5" />
        {currentStageData.label}
      </Badge>

      {/* زر تغيير المرحلة - يظهر فقط للأدوار المصرح لها */}
      {canEdit && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsDialogOpen(true)}
          className="h-8 px-2"
        >
          <ChevronDown className="h-4 w-4" />
        </Button>
      )}

      {/* عرض سبب الرفض إذا كان موجودًا */}
      {currentStage === 'rejected' && rejectionReason && (
        <Badge variant="outline" className="text-xs">
          السبب: {rejectionReason}
        </Badge>
      )}

      {/* Dialog لتغيير المرحلة */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تغيير مرحلة العميل</DialogTitle>
            <DialogDescription>
              اختر المرحلة الجديدة للعميل. سيتم تسجيل هذا التغيير في السجل الزمني.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* اختيار المرحلة */}
            <div className="space-y-2">
              <Label htmlFor="stage">المرحلة الجديدة</Label>
              <Select
                value={selectedStage}
                onValueChange={(value) => setSelectedStage(value as LifecycleStage)}
              >
                <SelectTrigger id="stage">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(LIFECYCLE_STAGES).map(([key, data]) => {
                    const StageIcon = data.icon;
                    return (
                      <SelectItem key={key} value={key}>
                        <div className="flex items-center gap-2">
                          <StageIcon className="h-4 w-4" />
                          {data.label}
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {/* حقل سبب الرفض - يظهر فقط عند اختيار rejected */}
            {selectedStage === 'rejected' && (
              <div className="space-y-2">
                <Label htmlFor="reason" className="text-red-600">
                  سبب رفض العميل (إلزامي) *
                </Label>
                <Textarea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="اكتب سبب رفض العميل هنا..."
                  className="min-h-[100px]"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  مثال: السعر مرتفع، لا يوجد ميزانية، اختار منافس آخر، إلخ.
                </p>
              </div>
            )}

            {/* تحذير عند تغيير المرحلة */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-sm text-amber-800">
                <strong>ملاحظة:</strong> سيتم تسجيل هذا التغيير تلقائيًا في السجل الزمني للعميل
                وسيظهر لجميع الموظفين المصرح لهم.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsDialogOpen(false);
                setSelectedStage(currentStage);
                setReason('');
              }}
              disabled={isUpdating}
            >
              إلغاء
            </Button>
            <Button
              onClick={handleStageChange}
              disabled={isUpdating || selectedStage === currentStage}
            >
              {isUpdating ? 'جاري التحديث...' : 'تحديث المرحلة'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
