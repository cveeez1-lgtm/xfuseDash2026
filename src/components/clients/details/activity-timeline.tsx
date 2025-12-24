'use client';

import { ActivityLogEntry, InteractionType, EventOutcome } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import {
  Phone,
  MessageSquare,
  Users,
  Video,
  Mail,
  Activity,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ActivityTimelineProps {
  activityLog: ActivityLogEntry[];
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

// أيقونات أنواع الأحداث
const actionIcons: Record<string, React.ReactNode> = {
  lifecycle_stage_changed: <TrendingUp className="h-4 w-4" />,
  client_interaction: <Activity className="h-4 w-4" />,
  default: <FileText className="h-4 w-4" />,
};

// تسميات أنواع التفاعل بالعربي
const interactionTypeLabels: Record<InteractionType, string> = {
  phone_call: 'مكالمة هاتفية',
  whatsapp_message: 'رسالة واتساب',
  onsite_visit: 'زيارة ميدانية',
  online_meeting: 'اجتماع أونلاين',
  email: 'بريد إلكتروني',
  other: 'أخرى',
};

// تسميات النتائج بالعربي
const outcomeLabels: Record<EventOutcome, string> = {
  interested: 'مهتم جدًا',
  not_interested: 'غير مهتم',
  need_thinking: 'يحتاج يفكر',
  need_proposal: 'يحتاج عرض سعر',
  closed_won: 'تم إغلاق الصفقة',
  closed_lost: 'خسارة الصفقة',
};

// ألوان النتائج
const outcomeColors: Record<EventOutcome, string> = {
  interested: 'bg-green-100 text-green-700 border-green-300',
  not_interested: 'bg-red-100 text-red-700 border-red-300',
  need_thinking: 'bg-amber-100 text-amber-700 border-amber-300',
  need_proposal: 'bg-blue-100 text-blue-700 border-blue-300',
  closed_won: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  closed_lost: 'bg-gray-100 text-gray-700 border-gray-300',
};

export function ActivityTimeline({ activityLog }: ActivityTimelineProps) {
  // ترتيب السجلات حسب التاريخ (الأحدث أولاً)
  const sortedLog = [...activityLog].sort((a, b) => {
    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
  });

  if (sortedLog.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Activity className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
        <h3 className="text-lg font-semibold mb-2">لا توجد تفاعلات بعد</h3>
        <p className="text-sm text-muted-foreground">
          سيتم عرض جميع التفاعلات والأحداث مع العميل هنا
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4" dir="rtl">
      <div className="relative">
        {/* خط Timeline */}
        <div className="absolute right-5 top-0 bottom-0 w-0.5 bg-border" />

        {/* عناصر Timeline */}
        <div className="space-y-6">
          {sortedLog.map((entry, index) => {
            const isInteraction = entry.action === 'client_interaction';
            const isLifecycleChange = entry.action === 'lifecycle_stage_changed';

            // اختيار الأيقونة المناسبة
            let icon = actionIcons.default;
            let iconBgColor = 'border-muted-foreground bg-background';

            if (isInteraction && entry.interaction_type) {
              icon = interactionTypeIcons[entry.interaction_type];
              iconBgColor = 'border-blue-500 bg-blue-50';
            } else if (isLifecycleChange) {
              icon = actionIcons.lifecycle_stage_changed;
              iconBgColor = 'border-purple-500 bg-purple-50';
            }

            return (
              <div key={entry.id} className="relative flex gap-4">
                {/* دائرة الأيقونة */}
                <div
                  className={cn(
                    'relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2',
                    iconBgColor
                  )}
                >
                  {icon}
                </div>

                {/* محتوى الحدث */}
                <Card className="flex-1 p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      {/* نوع التفاعل أو الحدث */}
                      {isInteraction && entry.interaction_type && (
                        <div className="mb-1">
                          <Badge variant="outline" className="gap-1">
                            {interactionTypeIcons[entry.interaction_type]}
                            {interactionTypeLabels[entry.interaction_type]}
                          </Badge>
                        </div>
                      )}

                      {/* التفاصيل */}
                      <p className="text-sm font-medium">{entry.details}</p>

                      {/* معلومات المستخدم والتاريخ */}
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                        <span>{entry.performedByName || 'النظام'}</span>
                        <span>•</span>
                        <span>
                          {format(parseISO(entry.timestamp), 'PPp', { locale: ar })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* نتيجة التفاعل */}
                  {entry.outcome && (
                    <div className="mt-3">
                      <Badge
                        className={`${outcomeColors[entry.outcome]} border`}
                        variant="outline"
                      >
                        {outcomeLabels[entry.outcome]}
                      </Badge>
                    </div>
                  )}

                  {/* ملاحظات النتيجة */}
                  {entry.outcome_notes && (
                    <div className="mt-3 p-3 bg-muted/50 rounded-md">
                      <p className="text-sm">{entry.outcome_notes}</p>
                    </div>
                  )}

                  {/* التغييرات (لتغييرات lifecycle_stage) */}
                  {entry.changes && isLifecycleChange && (
                    <div className="mt-3 flex gap-2 items-center text-sm">
                      <Badge variant="outline">{entry.changes.old_stage || 'غير محدد'}</Badge>
                      <span className="text-muted-foreground">←</span>
                      <Badge className="bg-blue-100 text-blue-700 border-blue-300">
                        {entry.changes.new_stage}
                      </Badge>
                      {entry.changes.rejection_reason && (
                        <Badge variant="outline" className="text-xs">
                          السبب: {entry.changes.rejection_reason}
                        </Badge>
                      )}
                    </div>
                  )}
                </Card>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
