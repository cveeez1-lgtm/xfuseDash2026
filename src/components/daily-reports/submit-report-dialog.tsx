'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { CalendarIcon, FileText, Loader2, AlertCircle } from 'lucide-react';
import { useDailyReports } from '@/hooks/use-daily-reports';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface SubmitReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userName?: string;
  onSuccess?: () => void;
}

export function SubmitReportDialog({
  open,
  onOpenChange,
  userName = 'الموظف',
  onSuccess,
}: SubmitReportDialogProps) {
  const [reportContent, setReportContent] = useState('');
  const [notes, setNotes] = useState('');
  const { toast } = useToast();
  const { submitReport, isLoading } = useDailyReports();

  // Always use current date/time automatically
  const currentDate = new Date();
  const isFriday = currentDate.getDay() === 5;

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setReportContent('');
      setNotes('');
    }
  }, [open]);

  const handleSubmit = async () => {
    // Validation
    if (!reportContent.trim()) {
      toast({
        title: 'خطأ',
        description: 'يرجى كتابة محتوى التقرير',
        variant: 'destructive',
      });
      return;
    }

    if (reportContent.trim().length < 20) {
      toast({
        title: 'خطأ',
        description: 'يجب أن يكون التقرير على الأقل 20 حرف',
        variant: 'destructive',
      });
      return;
    }

    if (isFriday) {
      toast({
        title: 'تنبيه',
        description: 'اليوم جمعة - لا يمكن تسليم تقرير يوم الجمعة',
        variant: 'destructive',
      });
      return;
    }

    // Use current date/time automatically
    const result = await submitReport({
      report_date: format(new Date(), 'yyyy-MM-dd'),
      report_content: reportContent.trim(),
      notes: notes.trim() || undefined,
    });

    if (result.success) {
      toast({
        title: 'تم التسليم بنجاح',
        description: 'تم تسليم التقرير اليومي بنجاح',
      });
      onOpenChange(false);
      onSuccess?.();
    } else {
      toast({
        title: 'خطأ',
        description: result.error || 'فشل تسليم التقرير',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            تسليم التقرير اليومي
          </DialogTitle>
          <DialogDescription>
            قم بتسليم تقريرك اليومي عن العمل المنجز والمهام المكتملة
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* User Name Display */}
          <div className="space-y-2">
            <Label>اسم الموظف</Label>
            <div className="rounded-md border bg-muted/50 px-3 py-2 text-sm">
              {userName}
            </div>
          </div>

          {/* Auto Date/Time Display */}
          <div className="space-y-2">
            <Label>تاريخ ووقت التقرير (تلقائي)</Label>
            <div className="rounded-md border bg-primary/10 px-3 py-2 text-sm font-medium">
              <CalendarIcon className="ml-2 inline-block h-4 w-4" />
              {format(currentDate, 'PPP - p', { locale: ar })}
            </div>
            <p className="text-xs text-muted-foreground">
              سيتم تسجيل التاريخ والوقت الحالي تلقائياً
            </p>
            {isFriday && (
              <Alert variant="destructive" className="mt-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  اليوم هو يوم الجمعة - لا يمكن تسليم تقرير يوم الجمعة
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* Report Content */}
          <div className="space-y-2">
            <Label htmlFor="report-content">محتوى التقرير اليومي *</Label>
            <Textarea
              id="report-content"
              placeholder="اكتب تقريرك اليومي هنا...&#10;&#10;مثال:&#10;- أنجزت مهمة X&#10;- عملت على مشروع Y&#10;- حضرت اجتماع Z&#10;- تواصلت مع عميل W"
              value={reportContent}
              onChange={(e) => setReportContent(e.target.value)}
              className="min-h-[200px] resize-none"
              disabled={isLoading}
            />
            <p className="text-xs text-muted-foreground">
              {reportContent.length} حرف (الحد الأدنى 20 حرف)
            </p>
          </div>

          {/* Notes (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="notes">ملاحظات إضافية (اختياري)</Label>
            <Textarea
              id="notes"
              placeholder="أي ملاحظات إضافية أو تحديات واجهتك..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[80px] resize-none"
              disabled={isLoading}
            />
          </div>

          {/* Info Alert */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              • يجب تسليم التقرير اليومي قبل منتصف الليل (12:00 صباحاً)
              <br />
              • لا يتم تسليم تقارير يوم الجمعة
              <br />
              • عدم تسليم التقرير سيتم تسجيله تلقائياً
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            إلغاء
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading || !reportContent.trim() || reportContent.trim().length < 20 || isFriday}
          >
            {isLoading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
            تسليم التقرير
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
