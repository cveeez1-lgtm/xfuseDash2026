'use client';

import { Client, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, CheckCircle, XCircle } from 'lucide-react';

interface AgreementSectionProps {
  client: Client;
  currentUser: User;
}

export function AgreementSection({ client, currentUser }: AgreementSectionProps) {
  const agreement = client.final_agreement;

  if (!agreement) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>الاتفاقية النهائية</CardTitle>
          <CardDescription>تفاصيل العقد والاتفاق</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-8 w-8 mx-auto mb-2 opacity-20" />
            <p className="text-sm">لا توجد اتفاقية بعد</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          الاتفاقية النهائية
          {agreement.approved ? (
            <Badge className="bg-green-100 text-green-700">
              <CheckCircle className="ml-1 h-3 w-3" />
              معتمد
            </Badge>
          ) : (
            <Badge className="bg-amber-100 text-amber-700">
              <XCircle className="ml-1 h-3 w-3" />
              قيد المراجعة
            </Badge>
          )}
        </CardTitle>
        <CardDescription>تفاصيل العقد والاتفاق</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          {agreement.duration && (
            <div>
              <p className="text-sm text-muted-foreground">المدة</p>
              <p className="font-medium">{agreement.duration}</p>
            </div>
          )}
          {agreement.agreedPrice && (
            <div>
              <p className="text-sm text-muted-foreground">السعر المتفق عليه</p>
              <p className="font-medium">{agreement.agreedPrice} ج.م</p>
            </div>
          )}
          {agreement.paymentPlan && (
            <div className="col-span-2">
              <p className="text-sm text-muted-foreground">خطة الدفع</p>
              <p className="font-medium">
                {agreement.paymentPlan.type === 'monthly' ? 'شهري' :
                 agreement.paymentPlan.type === 'quarterly' ? 'ربع سنوي' :
                 agreement.paymentPlan.type === 'yearly' ? 'سنوي' : 'دفعة واحدة'}
                {agreement.paymentPlan.installments && ` - ${agreement.paymentPlan.installments} قسط`}
                {agreement.paymentPlan.amount && ` - ${agreement.paymentPlan.amount} ج.م`}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
