'use client';

import { Badge } from '@/components/ui/badge';
import type { Client } from '@/lib/types';
import { CheckCircle2, AlertCircle } from 'lucide-react';

interface ClientCompletionBadgeProps {
  client: Client;
  showPercentage?: boolean;
}

export function ClientCompletionBadge({
  client,
  showPercentage = false,
}: ClientCompletionBadgeProps) {
  // حساب نسبة اكتمال البيانات
  const calculateCompletion = (): number => {
    let completed = 0;
    let total = 0;

    // البيانات الأساسية (4 حقول)
    total += 4;
    if (client.name) completed++;
    if (client.phone) completed++;
    if (client.business_name) completed++;
    if (client.business_field) completed++;

    // البيانات المهمة (إذا كانت موجودة)
    if (client.important_data) {
      const data = client.important_data;

      // بيانات العميل الأساسية (7 حقول)
      total += 7;
      if (data.email) completed++;
      if (data.brand_name) completed++;
      if (data.client_type_category) completed++;
      if (data.contact_position) completed++;
      if (data.preferred_channel) completed++;
      if (data.preferred_language) completed++;
      if (data.how_heard) completed++;

      // بيانات النشاط التجاري (7 حقول)
      total += 7;
      if (data.country) completed++;
      if (data.city) completed++;
      if (data.business_model) completed++;
      if (data.project_stage) completed++;
      if (data.business_description) completed++;
      if (data.top_products) completed++;
      if (data.average_price) completed++;

      // الأهداف التسويقية (4 حقول)
      total += 4;
      if (data.marketing_goal) completed++;
      if (data.success_metric) completed++;
      if (data.expected_timeline) completed++;
      if (data.marketing_challenge) completed++;

      // الجمهور المستهدف (6 حقول)
      total += 6;
      if (data.customer_types) completed++;
      if (data.age_range) completed++;
      if (data.gender) completed++;
      if (data.geographic_target) completed++;
      if (data.income_level) completed++;
      if (data.buyer_persona) completed++;

      // ملاحظات إضافية (1 حقل)
      total += 1;
      if (data.additional_notes) completed++;
    }

    const percentage = Math.round((completed / total) * 100);
    return percentage;
  };

  const completionPercentage = calculateCompletion();
  const isComplete = completionPercentage === 100;
  const isPartiallyComplete = completionPercentage >= 50;

  if (isComplete) {
    return (
      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
        <CheckCircle2 className="ml-1 h-3 w-3" />
        {showPercentage ? `اكتمال ${completionPercentage}%` : 'مكتملة'}
      </Badge>
    );
  }

  if (isPartiallyComplete) {
    return (
      <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
        <AlertCircle className="ml-1 h-3 w-3" />
        {showPercentage ? `${completionPercentage}%` : 'بيانات جزئية'}
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
      <AlertCircle className="ml-1 h-3 w-3" />
      {showPercentage ? `${completionPercentage}%` : 'بيانات ناقصة'}
    </Badge>
  );
}
