'use client';

import { useState } from 'react';
import { format, addDays, startOfWeek, endOfWeek, isSameDay, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { FollowUpEvent } from '@/lib/types';
import { EventCard } from './event-card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface WeekCalendarProps {
  events: FollowUpEvent[];
  onEventClick: (event: FollowUpEvent) => void;
  onDateClick: (date: Date) => void;
  currentDate: Date;
  onDateChange: (date: Date) => void;
}

export function WeekCalendar({
  events,
  onEventClick,
  onDateClick,
  currentDate,
  onDateChange,
}: WeekCalendarProps) {
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 6 }); // السبت
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 6 });
  const hours = Array.from({ length: 24 }, (_, i) => i);

  // أيام الأسبوع من السبت إلى الجمعة
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getEventsForDateAndHour = (date: Date, hour: number) => {
    return events.filter((event) => {
      const eventStart = parseISO(event.start_at);
      const eventHour = eventStart.getHours();
      return isSameDay(eventStart, date) && eventHour === hour;
    });
  };

  const goToPreviousWeek = () => {
    onDateChange(addDays(currentDate, -7));
  };

  const goToNextWeek = () => {
    onDateChange(addDays(currentDate, 7));
  };

  const goToToday = () => {
    onDateChange(new Date());
  };

  return (
    <div className="flex flex-col h-full" dir="rtl">
      {/* Header with navigation */}
      <div className="flex items-center justify-between mb-4 px-4">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goToToday}>
            اليوم
          </Button>
          <Button variant="ghost" size="icon" onClick={goToPreviousWeek}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={goToNextWeek}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
        <h3 className="text-lg font-semibold">
          {format(weekStart, 'd MMMM', { locale: ar })} - {format(weekEnd, 'd MMMM yyyy', { locale: ar })}
        </h3>
      </div>

      {/* Calendar grid */}
      <div className="flex-1 overflow-auto border rounded-lg">
        <div className="min-w-[800px]">
          {/* Days header */}
          <div className="grid grid-cols-8 bg-muted sticky top-0 z-10">
            <div className="border-l p-2 text-center text-sm font-semibold">الوقت</div>
            {weekDays.map((day) => (
              <div
                key={day.toISOString()}
                className={cn(
                  'border-l p-2 text-center cursor-pointer hover:bg-accent transition-colors',
                  isSameDay(day, new Date()) && 'bg-primary/10'
                )}
                onClick={() => onDateClick(day)}
              >
                <div className="text-xs text-muted-foreground">
                  {format(day, 'EEE', { locale: ar })}
                </div>
                <div
                  className={cn(
                    'text-lg font-semibold',
                    isSameDay(day, new Date()) && 'text-primary'
                  )}
                >
                  {format(day, 'd', { locale: ar })}
                </div>
              </div>
            ))}
          </div>

          {/* Time slots */}
          {hours.map((hour) => (
            <div key={hour} className="grid grid-cols-8 border-t">
              <div className="border-l p-2 text-center text-sm text-muted-foreground">
                {hour.toString().padStart(2, '0')}:00
              </div>
              {weekDays.map((day) => {
                const dayEvents = getEventsForDateAndHour(day, hour);
                return (
                  <div
                    key={`${day.toISOString()}-${hour}`}
                    className="border-l p-1 min-h-[60px] hover:bg-accent/50 cursor-pointer transition-colors"
                    onClick={() => onDateClick(day)}
                  >
                    <div className="space-y-1">
                      {dayEvents.map((event) => (
                        <EventCard
                          key={event.id}
                          event={event}
                          onClick={() => onEventClick(event)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
