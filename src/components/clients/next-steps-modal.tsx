'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Calendar, FileText, Eye, X } from 'lucide-react';
import type { Client } from '@/lib/types';

interface NextStepsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: Client;
  onBookAppointment?: () => void;
  onCompleteData?: () => void;
}

export function NextStepsModal({
  open,
  onOpenChange,
  client,
  onBookAppointment,
  onCompleteData,
}: NextStepsModalProps) {
  const router = useRouter();

  const handleBookAppointment = () => {
    onOpenChange(false);
    if (onBookAppointment) {
      onBookAppointment();
    } else {
      // Navigate to follow-up page
      router.push('/follow-up');
    }
  };

  const handleCompleteData = () => {
    onOpenChange(false);
    if (onCompleteData) {
      onCompleteData();
    } else {
      // Navigate to client details
      router.push(`/clients/${client.id}`);
    }
  };

  const handleViewDetails = () => {
    onOpenChange(false);
    router.push(`/clients/${client.id}`);
  };

  const handleSkip = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-center text-xl">
            ✓ تم إضافة {client.name} بنجاح!
          </DialogTitle>
          <DialogDescription className="text-center">
            ماذا تريد أن تفعل الآن؟
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 py-4">
          {/* Book Appointment - Most Common */}
          <Button
            onClick={handleBookAppointment}
            className="w-full h-auto py-4 flex items-center justify-start gap-3 text-right"
            size="lg"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-foreground/20">
              <Calendar className="h-5 w-5" />
            </div>
            <div className="flex-1 text-right">
              <div className="font-semibold">حجز موعد متابعة</div>
              <div className="text-xs opacity-80">الأكثر شيوعاً - احجز موعد للتواصل</div>
            </div>
          </Button>

          {/* Complete Data */}
          <Button
            onClick={handleCompleteData}
            variant="outline"
            className="w-full h-auto py-4 flex items-center justify-start gap-3 text-right"
            size="lg"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <FileText className="h-5 w-5" />
            </div>
            <div className="flex-1 text-right">
              <div className="font-semibold">إكمال البيانات</div>
              <div className="text-xs text-muted-foreground">أضف المزيد من التفاصيل</div>
            </div>
          </Button>

          {/* View Details */}
          <Button
            onClick={handleViewDetails}
            variant="outline"
            className="w-full h-auto py-4 flex items-center justify-start gap-3 text-right"
            size="lg"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <Eye className="h-5 w-5" />
            </div>
            <div className="flex-1 text-right">
              <div className="font-semibold">عرض التفاصيل</div>
              <div className="text-xs text-muted-foreground">اذهب لصفحة العميل</div>
            </div>
          </Button>
        </div>

        {/* Skip Button */}
        <div className="flex justify-center pt-2 border-t">
          <Button
            onClick={handleSkip}
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <X className="ml-2 h-4 w-4" />
            تخطي - سأفعل ذلك لاحقاً
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
