'use client';

import { format, parseISO, isPast } from 'date-fns';
import { ar } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { FollowUpEvent, ContactType } from '@/lib/types';
import { Phone, Users, Video, MessageCircle, AlertTriangle } from 'lucide-react';

interface EventCardProps {
  event: FollowUpEvent;
  onClick: () => void;
}

const contactTypeIcons: Record<ContactType, React.ReactNode> = {
  phone: <Phone className="h-3 w-3" />,
  onsite_meeting: <Users className="h-3 w-3" />,
  online_meeting: <Video className="h-3 w-3" />,
  other: <Users className="h-3 w-3" />,
};

const contactTypeColors: Record<ContactType, string> = {
  phone: 'bg-blue-100 border-blue-400 text-blue-900',
  onsite_meeting: 'bg-green-100 border-green-400 text-green-900',
  online_meeting: 'bg-purple-100 border-purple-400 text-purple-900',
  other: 'bg-gray-100 border-gray-400 text-gray-900',
};

const statusColors: Record<string, string> = {
  scheduled: 'border-r-4',
  completed: 'border-r-4 border-r-green-500 opacity-70',
  canceled: 'border-r-4 border-r-red-500 opacity-50',
  no_show: 'border-r-4 border-r-orange-500 opacity-60',
  rescheduled: 'border-r-4 border-r-yellow-500',
};

export function EventCard({ event, onClick }: EventCardProps) {
  const startTime = parseISO(event.start_at);
  const endTime = parseISO(event.end_at);
  const isOverdue = event.status === 'scheduled' && isPast(startTime);

  return (
    <div
      className={cn(
        'p-2 rounded-md border cursor-pointer hover:shadow-md transition-all text-xs',
        contactTypeColors[event.contact_type],
        statusColors[event.status],
        isOverdue && 'ring-2 ring-red-500'
      )}
      onClick={onClick}
    >
      <div className="flex items-center justify-between gap-1 mb-1">
        <div className="flex items-center gap-1">
          {contactTypeIcons[event.contact_type]}
          <span className="font-semibold truncate">
            {event.client?.name || 'عميل'}
          </span>
        </div>
        {isOverdue && (
          <AlertTriangle className="h-3 w-3 text-red-600" />
        )}
      </div>
      <div className="text-[10px] opacity-80">
        {format(startTime, 'HH:mm', { locale: ar })} - {format(endTime, 'HH:mm', { locale: ar })}
      </div>
      {event.title && (
        <div className="text-[10px] mt-1 truncate font-medium">
          {event.title}
        </div>
      )}
    </div>
  );
}
