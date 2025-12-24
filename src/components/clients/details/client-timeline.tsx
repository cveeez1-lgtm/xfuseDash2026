'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import type { TimelineItem } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Calendar,
  Phone,
  Users,
  Video,
  MessageCircle,
  Activity,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ClientTimelineProps {
  clientId: string;
}

const eventTypeIcons: Record<string, React.ReactNode> = {
  event: <Calendar className="h-4 w-4" />,
  status_change: <Activity className="h-4 w-4" />,
};

const contactTypeIcons: Record<string, React.ReactNode> = {
  phone: <Phone className="h-3 w-3" />,
  onsite_meeting: <Users className="h-3 w-3" />,
  online_meeting: <Video className="h-3 w-3" />,
  other: <MessageCircle className="h-3 w-3" />,
};

const statusIcons: Record<string, React.ReactNode> = {
  scheduled: <Clock className="h-3 w-3 text-blue-600" />,
  completed: <CheckCircle className="h-3 w-3 text-green-600" />,
  canceled: <XCircle className="h-3 w-3 text-red-600" />,
  no_show: <AlertCircle className="h-3 w-3 text-orange-600" />,
  rescheduled: <Clock className="h-3 w-3 text-yellow-600" />,
};

const outcomeLabels: Record<string, string> = {
  interested: 'مهتم',
  not_interested: 'غير مهتم',
  need_thinking: 'يحتاج يفكر',
  need_proposal: 'يحتاج عرض سعر',
  closed_won: 'تم التعاقد',
  closed_lost: 'الصفقة خُسرت',
};

const outcomeBadgeVariants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  interested: 'default',
  not_interested: 'secondary',
  need_thinking: 'outline',
  need_proposal: 'outline',
  closed_won: 'default',
  closed_lost: 'destructive',
};

export function ClientTimeline({ clientId }: ClientTimelineProps) {
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createBrowserClient();

  useEffect(() => {
    fetchTimeline();
  }, [clientId]);

  const fetchTimeline = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .rpc('get_client_timeline', { p_client_id: clientId });

      if (error) throw error;
      setTimeline(data || []);
    } catch (error) {
      console.error('Error fetching timeline:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-sm text-muted-foreground">جاري تحميل السجل الزمني...</div>
      </div>
    );
  }

  if (timeline.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">لا توجد أحداث بعد</h3>
        <p className="text-sm text-muted-foreground">
          سيتم عرض جميع المواعيد والتغييرات هنا
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4" dir="rtl">
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute right-5 top-0 bottom-0 w-0.5 bg-border" />

        {/* Timeline items */}
        <div className="space-y-6">
          {timeline.map((item, index) => (
            <div key={item.id} className="relative flex gap-4">
              {/* Icon circle */}
              <div
                className={cn(
                  'relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 bg-background',
                  item.event_type === 'event' ? 'border-primary' : 'border-muted-foreground'
                )}
              >
                {eventTypeIcons[item.event_type]}
              </div>

              {/* Content */}
              <Card className="flex-1 p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-semibold">{item.title}</h4>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                      <span>{item.user_name || 'النظام'}</span>
                      <span>•</span>
                      <span>
                        {format(parseISO(item.happened_at), 'PPp', { locale: ar })}
                      </span>
                    </div>
                  </div>
                </div>

                {item.description && (
                  <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                )}

                {/* Event metadata */}
                {item.event_type === 'event' && item.metadata && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {item.metadata.contact_type && (
                      <Badge variant="outline" className="gap-1">
                        {contactTypeIcons[item.metadata.contact_type]}
                        {item.metadata.contact_type === 'phone' && 'مكالمة'}
                        {item.metadata.contact_type === 'onsite_meeting' && 'مقابلة'}
                        {item.metadata.contact_type === 'online_meeting' && 'اجتماع أونلاين'}
                        {item.metadata.contact_type === 'other' && 'أخرى'}
                      </Badge>
                    )}

                    {item.metadata.status && (
                      <Badge variant="outline" className="gap-1">
                        {statusIcons[item.metadata.status]}
                        {item.metadata.status === 'scheduled' && 'مجدول'}
                        {item.metadata.status === 'completed' && 'تم'}
                        {item.metadata.status === 'canceled' && 'ألغي'}
                        {item.metadata.status === 'no_show' && 'لم يحضر'}
                        {item.metadata.status === 'rescheduled' && 'تم تغيير الموعد'}
                      </Badge>
                    )}

                    {item.metadata.outcome && (
                      <Badge variant={outcomeBadgeVariants[item.metadata.outcome]}>
                        {outcomeLabels[item.metadata.outcome]}
                      </Badge>
                    )}
                  </div>
                )}

                {/* Outcome notes */}
                {item.metadata?.outcome_notes && (
                  <div className="mt-3 p-3 bg-muted/50 rounded-md">
                    <p className="text-sm">{item.metadata.outcome_notes}</p>
                  </div>
                )}

                {/* Status change metadata */}
                {item.event_type === 'status_change' && item.metadata && (
                  <div className="flex gap-2 items-center mt-3">
                    <Badge variant="outline">{item.metadata.old_status}</Badge>
                    <span className="text-muted-foreground">←</span>
                    <Badge>{item.metadata.new_status}</Badge>
                  </div>
                )}
              </Card>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
