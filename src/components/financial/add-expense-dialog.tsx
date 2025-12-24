'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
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
import { useFileUpload } from '@/hooks/supabase/use-file-upload';
import { createBrowserClient } from '@/lib/supabase/client';
import { Loader2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';

interface AddExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUserId: string;
}

const categories = [
  { value: 'salaries', label: 'رواتب' },
  { value: 'rent', label: 'إيجار' },
  { value: 'utilities', label: 'مرافق' },
  { value: 'marketing', label: 'تسويق' },
  { value: 'software', label: 'برمجيات' },
  { value: 'equipment', label: 'معدات' },
  { value: 'travel', label: 'سفر' },
  { value: 'office', label: 'مكتب' },
  { value: 'maintenance', label: 'صيانة' },
  { value: 'other', label: 'أخرى' }
];

const currencies = [
  { value: 'USD', label: 'USD' },
  { value: 'EUR', label: 'EUR' },
  { value: 'EGP', label: 'EGP' },
  { value: 'SAR', label: 'SAR' }
];

export function AddExpenseDialog({
  open,
  onOpenChange,
  currentUserId
}: AddExpenseDialogProps) {
  const router = useRouter();
  const [expenseDate, setExpenseDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  const { upload: uploadFile, isUploading: uploadingFile } = useFileUpload({
    bucket: 'expenses',
    showToast: false
  });

  const supabase = createBrowserClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAttachmentFile(e.target.files[0]);
    }
  };

  const handleRemoveFile = () => {
    setAttachmentFile(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!category) {
      toast.error('الرجاء اختيار فئة المصروف');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('الرجاء إدخال مبلغ صحيح');
      return;
    }

    if (!description.trim()) {
      toast.error('الرجاء إدخال وصف للمصروف');
      return;
    }

    setIsSubmitting(true);

    try {
      // Upload attachment if exists
      let attachmentUrl = null;
      if (attachmentFile) {
        const uploadResult = await uploadFile(attachmentFile);
        if (uploadResult) {
          attachmentUrl = uploadResult.url;
        }
      }

      // Create expense
      const { data, error } = await supabase
        .from('expenses')
        .insert({
          expense_date: expenseDate,
          category,
          amount: parseFloat(amount),
          currency,
          description: description.trim(),
          notes: notes.trim() || null,
          attachment_url: attachmentUrl,
          created_by: currentUserId
        })
        .select()
        .single();

      if (error) throw error;

      toast.success('تم إضافة المصروف بنجاح');

      // Reset form
      setExpenseDate(new Date().toISOString().split('T')[0]);
      setCategory('');
      setAmount('');
      setCurrency('USD');
      setDescription('');
      setNotes('');
      setAttachmentFile(null);
      onOpenChange(false);
      router.refresh();
    } catch (error) {
      console.error('Error creating expense:', error);
      toast.error('حدث خطأ أثناء إضافة المصروف');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = isSubmitting || uploadingFile;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>إضافة مصروف جديد</DialogTitle>
          <DialogDescription>
            أدخل تفاصيل المصروف الجديد
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Expense Date */}
            <div className="space-y-2">
              <Label htmlFor="expense_date">تاريخ المصروف *</Label>
              <Input
                id="expense_date"
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label htmlFor="category">الفئة *</Label>
              <Select
                value={category}
                onValueChange={setCategory}
                disabled={isLoading}
              >
                <SelectTrigger id="category">
                  <SelectValue placeholder="اختر فئة المصروف" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <Label htmlFor="amount">المبلغ *</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
                disabled={isLoading}
              />
            </div>

            {/* Currency */}
            <div className="space-y-2">
              <Label htmlFor="currency">العملة *</Label>
              <Select
                value={currency}
                onValueChange={setCurrency}
                disabled={isLoading}
              >
                <SelectTrigger id="currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {currencies.map((curr) => (
                    <SelectItem key={curr.value} value={curr.value}>
                      {curr.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">الوصف *</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="أدخل وصف المصروف"
              required
              disabled={isLoading}
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">ملاحظات (اختياري)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أضف أي ملاحظات إضافية"
              rows={3}
              disabled={isLoading}
            />
          </div>

          {/* Attachment */}
          <div className="space-y-2">
            <Label htmlFor="attachment">مرفق (اختياري)</Label>
            {attachmentFile ? (
              <div className="flex items-center gap-2 p-3 border rounded-lg">
                <div className="flex-1 text-sm">
                  <p className="font-medium">{attachmentFile.name}</p>
                  <p className="text-muted-foreground">
                    {(attachmentFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveFile}
                  disabled={isLoading}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Input
                  id="attachment"
                  type="file"
                  onChange={handleFileChange}
                  disabled={isLoading}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById('attachment')?.click()}
                  disabled={isLoading}
                  className="w-full"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  رفع مرفق
                </Button>
              </div>
            )}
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
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  جاري الإضافة...
                </>
              ) : (
                'إضافة المصروف'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
