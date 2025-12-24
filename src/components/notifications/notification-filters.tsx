'use client';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Filter, X } from 'lucide-react';

interface NotificationFiltersProps {
  activeFilters: {
    read?: boolean;
    type?: string;
    priority?: string;
    state?: string;
  };
  onFilterChange: (filters: any) => void;
  onClearFilters: () => void;
}

export function NotificationFilters({
  activeFilters,
  onFilterChange,
  onClearFilters,
}: NotificationFiltersProps) {
  const hasActiveFilters = Object.keys(activeFilters).length > 0;

  const handleReadChange = (value: string) => {
    const newFilters = { ...activeFilters };
    if (value === 'all') {
      delete newFilters.read;
    } else {
      newFilters.read = value === 'unread' ? false : true;
    }
    onFilterChange(newFilters);
  };

  const handleTypeChange = (value: string) => {
    const newFilters = { ...activeFilters };
    if (value === 'all') {
      delete newFilters.type;
    } else {
      newFilters.type = value;
    }
    onFilterChange(newFilters);
  };

  const handlePriorityChange = (value: string) => {
    const newFilters = { ...activeFilters };
    if (value === 'all') {
      delete newFilters.priority;
    } else {
      newFilters.priority = value;
    }
    onFilterChange(newFilters);
  };

  const handleStateChange = (value: string) => {
    const newFilters = { ...activeFilters };
    if (value === 'all') {
      delete newFilters.state;
    } else {
      newFilters.state = value;
    }
    onFilterChange(newFilters);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium">تصفية:</span>
      </div>

      <Select
        value={
          activeFilters.read === undefined
            ? 'all'
            : activeFilters.read === false
            ? 'unread'
            : 'read'
        }
        onValueChange={handleReadChange}
      >
        <SelectTrigger className="w-[140px] h-9">
          <SelectValue placeholder="الحالة" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">الكل</SelectItem>
          <SelectItem value="unread">غير مقروء</SelectItem>
          <SelectItem value="read">مقروء</SelectItem>
        </SelectContent>
      </Select>

      <Select value={activeFilters.type || 'all'} onValueChange={handleTypeChange}>
        <SelectTrigger className="w-[140px] h-9">
          <SelectValue placeholder="النوع" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">جميع الأنواع</SelectItem>
          <SelectItem value="new_client">عميل جديد</SelectItem>
          <SelectItem value="task_assigned">مهمة جديدة</SelectItem>
          <SelectItem value="status_update">تحديث حالة</SelectItem>
          <SelectItem value="message">رسالة</SelectItem>
          <SelectItem value="reminder">تذكير</SelectItem>
          <SelectItem value="system">نظام</SelectItem>
        </SelectContent>
      </Select>

      <Select value={activeFilters.priority || 'all'} onValueChange={handlePriorityChange}>
        <SelectTrigger className="w-[140px] h-9">
          <SelectValue placeholder="الأولوية" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">جميع الأولويات</SelectItem>
          <SelectItem value="critical">حرجة</SelectItem>
          <SelectItem value="high">عالية</SelectItem>
          <SelectItem value="normal">عادية</SelectItem>
          <SelectItem value="low">منخفضة</SelectItem>
        </SelectContent>
      </Select>

      <Select value={activeFilters.state || 'all'} onValueChange={handleStateChange}>
        <SelectTrigger className="w-[140px] h-9">
          <SelectValue placeholder="الحالة" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">جميع الحالات</SelectItem>
          <SelectItem value="unread">غير مقروء</SelectItem>
          <SelectItem value="read">مقروء</SelectItem>
          <SelectItem value="archived">مؤرشف</SelectItem>
          <SelectItem value="snoozed">مؤجل</SelectItem>
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={onClearFilters} className="h-9">
          <X className="h-4 w-4 ml-1" />
          مسح الفلاتر
        </Button>
      )}

      {hasActiveFilters && (
        <div className="flex items-center gap-2 flex-wrap">
          {Object.entries(activeFilters).map(([key, value]) => (
            <Badge key={key} variant="secondary" className="text-xs">
              {key === 'read'
                ? value
                  ? 'مقروء'
                  : 'غير مقروء'
                : String(value)}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
