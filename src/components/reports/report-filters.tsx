'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { ReportFilters, ReportPeriod } from '@/lib/types/reports';

interface ReportFiltersProps {
  filters: ReportFilters;
  onFiltersChange: (filters: ReportFilters) => void;
  showClientFilters?: boolean;
  showEmployeeFilters?: boolean;
}

export function ReportFiltersComponent({
  filters,
  onFiltersChange,
  showClientFilters = false,
  showEmployeeFilters = false,
}: ReportFiltersProps) {
  const [customDateRange, setCustomDateRange] = useState<{
    from?: Date;
    to?: Date;
  }>({});

  const handlePeriodChange = (period: ReportPeriod) => {
    onFiltersChange({
      ...filters,
      period,
      startDate: undefined,
      endDate: undefined,
    });
  };

  const handleCustomDateApply = () => {
    if (customDateRange.from && customDateRange.to) {
      onFiltersChange({
        ...filters,
        period: 'custom',
        startDate: format(customDateRange.from, 'yyyy-MM-dd'),
        endDate: format(customDateRange.to, 'yyyy-MM-dd'),
      });
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Period selector */}
      <Select
        value={filters.period}
        onValueChange={(value) => handlePeriodChange(value as ReportPeriod)}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="اختر الفترة" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="today">اليوم</SelectItem>
          <SelectItem value="week">هذا الأسبوع</SelectItem>
          <SelectItem value="month">هذا الشهر</SelectItem>
          <SelectItem value="quarter">هذا الربع</SelectItem>
          <SelectItem value="year">هذا العام</SelectItem>
          <SelectItem value="custom">فترة مخصصة</SelectItem>
        </SelectContent>
      </Select>

      {/* Custom date range */}
      {filters.period === 'custom' && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'justify-start text-right font-normal',
                !customDateRange.from && !customDateRange.to && 'text-muted-foreground'
              )}
            >
              <CalendarIcon className="ml-2 h-4 w-4" />
              {customDateRange.from ? (
                customDateRange.to ? (
                  <>
                    {format(customDateRange.from, 'PPP', { locale: ar })} -{' '}
                    {format(customDateRange.to, 'PPP', { locale: ar })}
                  </>
                ) : (
                  format(customDateRange.from, 'PPP', { locale: ar })
                )
              ) : (
                <span>اختر التاريخ</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <div className="space-y-2 p-3">
              <Calendar
                mode="range"
                selected={customDateRange.from ? { from: customDateRange.from, to: customDateRange.to } : undefined}
                onSelect={(range: any) => setCustomDateRange(range || {})}
                locale={ar}
                numberOfMonths={2}
              />
              <Button
                onClick={handleCustomDateApply}
                className="w-full"
                disabled={!customDateRange.from || !customDateRange.to}
              >
                تطبيق
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      )}

      {/* Client status filter */}
      {showClientFilters && (
        <Select
          value={filters.clientStatus?.[0] || 'all'}
          onValueChange={(value) =>
            onFiltersChange({
              ...filters,
              clientStatus: value === 'all' ? undefined : [value],
            })
          }
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="حالة العميل" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الحالات</SelectItem>
            <SelectItem value="active">نشط</SelectItem>
            <SelectItem value="pending">قيد الانتظار</SelectItem>
            <SelectItem value="approved">معتمد</SelectItem>
            <SelectItem value="converted">محول</SelectItem>
          </SelectContent>
        </Select>
      )}

      {/* Employee role filter */}
      {showEmployeeFilters && (
        <Select
          value={filters.employeeRoles?.[0] || 'all'}
          onValueChange={(value) =>
            onFiltersChange({
              ...filters,
              employeeRoles: value === 'all' ? undefined : [value],
            })
          }
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="الدور الوظيفي" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الأدوار</SelectItem>
            <SelectItem value="admin">مدير</SelectItem>
            <SelectItem value="moderator">مشرف</SelectItem>
            <SelectItem value="pr">علاقات عامة</SelectItem>
            <SelectItem value="market_researcher">باحث تسويق</SelectItem>
            <SelectItem value="creative">مبدع</SelectItem>
            <SelectItem value="content">كاتب محتوى</SelectItem>
            <SelectItem value="designer">مصمم</SelectItem>
            <SelectItem value="media_buyer">مشتري إعلانات</SelectItem>
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
