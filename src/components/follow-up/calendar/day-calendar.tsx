'use client';

import { format, parseISO, isSameDay, addDays } from 'date-fns';
import { ar } from 'date-fns/locale';
import type { FollowUpEvent } from '@/lib/types';
import { EventCard } from './event-card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface DayCalendarProps {
  events: FollowUpEvent[];
  onEventClick: (event: FollowUpEvent) => void;
  onDateClick: (date: Date) => void;
  currentDate: Date;
  onDateChange: (date: Date) => void;
}

export function DayCalendar({
  events,
  onEventClick,
  onDateClick,
  currentDate,
  onDateChange,
}: DayCalendarProps) {
  const hours = Array.from({ length: 24 }, (_, i) => i);

  const getEventsForHour = (hour: number) => {
    return events.filter((event) => {
      const eventStart = parseISO(event.start_at);
      const eventHour = eventStart.getHours();
      return isSameDay(eventStart, currentDate) && eventHour === hour;
    });
  };

  const goToPreviousDay = () => {
    onDateChange(addDays(currentDate, -1));
  };

  const goToNextDay = () => {
    onDateChange(addDays(currentDate, 1));
  };

  const goToToday = () => {
    onDateChange(new Date());
  };

  return (
    <div className="flex flex-col h-full" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 px-4">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goToToday}>
            اليوم
          </Button>
          <Button variant="ghost" size="icon" onClick={goToPreviousDay}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={goToNextDay}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
        <h3 className="text-lg font-semibold">
          {format(currentDate, 'EEEE، d MMMM yyyy', { locale: ar })}
        </h3>
      </div>

      {/* Calendar grid */}
      <div className="flex-1 overflow-auto border rounded-lg">
        <div className="min-w-[600px]">
          {hours.map((hour) => {
            const hourEvents = getEventsForHour(hour);
            return (
              <div key={hour} className="flex border-t">
                <div className="w-20 border-l p-3 text-center text-sm font-medium text-muted-foreground bg-muted/30">
                  {hour.toString().padStart(2, '0')}:00
                </div>
                <div
                  className="flex-1 p-2 min-h-[80px] hover:bg-accent/50 cursor-pointer transition-colors"
                  onClick={() => onDateClick(currentDate)}
                >
                  <div className="space-y-2">
                    {hourEvents.map((event) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        onClick={() => onEventClick(event)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
