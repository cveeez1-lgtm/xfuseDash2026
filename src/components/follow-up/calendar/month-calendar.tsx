'use client';

import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  isSameMonth,
  isSameDay,
  parseISO,
} from 'date-fns';
import { ar } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { FollowUpEvent } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MonthCalendarProps {
  events: FollowUpEvent[];
  onEventClick: (event: FollowUpEvent) => void;
  onDateClick: (date: Date) => void;
  currentDate: Date;
  onDateChange: (date: Date) => void;
}

export function MonthCalendar({
  events,
  onEventClick,
  onDateClick,
  currentDate,
  onDateChange,
}: MonthCalendarProps) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 6 }); // السبت
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 6 });

  const rows: Date[][] = [];
  let days: Date[] = [];
  let day = startDate;

  while (day <= endDate) {
    for (let i = 0; i < 7; i++) {
      days.push(day);
      day = addDays(day, 1);
    }
    rows.push(days);
    days = [];
  }

  const getEventsForDate = (date: Date) => {
    return events.filter((event) => {
      const eventStart = parseISO(event.start_at);
      return isSameDay(eventStart, date);
    });
  };

  const goToPreviousMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() - 1);
    onDateChange(newDate);
  };

  const goToNextMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + 1);
    onDateChange(newDate);
  };

  const goToToday = () => {
    onDateChange(new Date());
  };

  const weekDays = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

  return (
    <div className="flex flex-col h-full" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 px-4">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goToToday}>
            اليوم
          </Button>
          <Button variant="ghost" size="icon" onClick={goToPreviousMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={goToNextMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
        <h3 className="text-lg font-semibold">
          {format(currentDate, 'MMMM yyyy', { locale: ar })}
        </h3>
      </div>

      {/* Calendar grid */}
      <div className="flex-1 overflow-auto border rounded-lg">
        {/* Week days header */}
        <div className="grid grid-cols-7 bg-muted sticky top-0 z-10">
          {weekDays.map((day) => (
            <div key={day} className="border-l p-2 text-center text-sm font-semibold">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        {rows.map((week, weekIdx) => (
          <div key={weekIdx} className="grid grid-cols-7 border-t">
            {week.map((day) => {
              const dayEvents = getEventsForDate(day);
              const isToday = isSameDay(day, new Date());
              const isCurrentMonth = isSameMonth(day, currentDate);

              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    'border-l p-2 min-h-[100px] cursor-pointer hover:bg-accent transition-colors',
                    !isCurrentMonth && 'bg-muted/30 text-muted-foreground',
                    isToday && 'bg-primary/5'
                  )}
                  onClick={() => onDateClick(day)}
                >
                  <div
                    className={cn(
                      'text-sm font-semibold mb-1',
                      isToday && 'text-primary'
                    )}
                  >
                    {format(day, 'd')}
                  </div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((event) => (
                      <div
                        key={event.id}
                        className="text-xs p-1 rounded bg-primary/10 hover:bg-primary/20 truncate"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEventClick(event);
                        }}
                      >
                        {event.title || event.client?.name}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-xs text-muted-foreground">
                        +{dayEvents.length - 3} المزيد
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
