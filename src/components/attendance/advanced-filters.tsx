'use client';

import { useState, useEffect } from 'react';
import { User } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose } from '@/components/ui/sheet';
import { 
  Filter, 
  X, 
  Calendar as CalendarIcon, 
  Users, 
  MapPin, 
  Clock,
  RotateCcw,
  Search,
  SlidersHorizontal
} from 'lucide-react';
import { format, subDays, startOfMonth, endOfMonth, startOfWeek, endOfWeek } from 'date-fns';
import { ar } from 'date-fns/locale';
import { cn } from '@/lib/utils';

export interface AttendanceFilters {
  search: string;
  dateRange: {
    from: Date | undefined;
    to: Date | undefined;
  };
  status: string[];
  workLocation: string[];
  departments: string[];
  users: string[];
  isLate: boolean | null;
  hasOvertime: boolean | null;
}

interface Props {
  users?: User[];
  filters: AttendanceFilters;
  onFiltersChange: (filters: AttendanceFilters) => void;
  onReset: () => void;
  activeFiltersCount: number;
}

const statusOptions = [
  { value: 'present', label: 'حاضر', color: 'bg-green-100 text-green-700' },
  { value: 'absent', label: 'غائب', color: 'bg-red-100 text-red-700' },
  { value: 'leave', label: 'إجازة', color: 'bg-purple-100 text-purple-700' },
  { value: 'late', label: 'متأخر', color: 'bg-orange-100 text-orange-700' },
];

const locationOptions = [
  { value: 'office', label: 'المكتب', icon: '🏢' },
  { value: 'remote', label: 'عن بُعد', icon: '🏠' },
  { value: 'client_site', label: 'موقع العميل', icon: '📍' },
];

const datePresets = [
  { label: 'اليوم', getValue: () => ({ from: new Date(), to: new Date() }) },
  { label: 'أمس', getValue: () => ({ from: subDays(new Date(), 1), to: subDays(new Date(), 1) }) },
  { label: 'آخر 7 أيام', getValue: () => ({ from: subDays(new Date(), 7), to: new Date() }) },
  { label: 'آخر 30 يوم', getValue: () => ({ from: subDays(new Date(), 30), to: new Date() }) },
  { label: 'هذا الأسبوع', getValue: () => ({ from: startOfWeek(new Date(), { weekStartsOn: 0 }), to: endOfWeek(new Date(), { weekStartsOn: 0 }) }) },
  { label: 'هذا الشهر', getValue: () => ({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) }) },
];

export const defaultFilters: AttendanceFilters = {
  search: '',
  dateRange: { from: undefined, to: undefined },
  status: [],
  workLocation: [],
  departments: [],
  users: [],
  isLate: null,
  hasOvertime: null,
};

export default function AdvancedFilters({ 
  users = [], 
  filters, 
  onFiltersChange, 
  onReset,
  activeFiltersCount 
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [localFilters, setLocalFilters] = useState<AttendanceFilters>(filters);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleApply = () => {
    onFiltersChange(localFilters);
    setIsOpen(false);
  };

  const handleReset = () => {
    setLocalFilters(defaultFilters);
    onReset();
    setIsOpen(false);
  };

  const toggleArrayValue = (array: string[], value: string) => {
    return array.includes(value)
      ? array.filter(v => v !== value)
      : [...array, value];
  };

  // استخراج الأقسام من المستخدمين
  const departments = [...new Set(users.map(u => u.role).filter(Boolean))];

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* بحث سريع */}
      <div className="relative flex-1 min-w-[200px] max-w-sm">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="بحث بالاسم أو البريد..."
          value={filters.search}
          onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
          className="pr-9"
        />
      </div>

      {/* اختيار سريع للفترة */}
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="h-9 gap-2">
            <CalendarIcon className="h-4 w-4" />
            <span className="hidden sm:inline">
              {filters.dateRange.from ? (
                filters.dateRange.to ? (
                  `${format(filters.dateRange.from, 'dd/MM')} - ${format(filters.dateRange.to, 'dd/MM')}`
                ) : format(filters.dateRange.from, 'dd/MM/yyyy')
              ) : 'الفترة'}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="p-2 border-b">
            <div className="grid grid-cols-2 gap-1">
              {datePresets.map((preset) => (
                <Button
                  key={preset.label}
                  variant="ghost"
                  size="sm"
                  className="justify-start text-xs"
                  onClick={() => {
                    const range = preset.getValue();
                    onFiltersChange({ ...filters, dateRange: range });
                  }}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>
          <Calendar
            mode="range"
            selected={{ from: filters.dateRange.from, to: filters.dateRange.to }}
            onSelect={(range) => onFiltersChange({ ...filters, dateRange: { from: range?.from, to: range?.to } })}
            locale={ar}
            numberOfMonths={1}
          />
        </PopoverContent>
      </Popover>

      {/* زر الفلاتر المتقدمة */}
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="sm" className="h-9 gap-2 relative">
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">فلاتر متقدمة</span>
            {activeFiltersCount > 0 && (
              <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center">
                {activeFiltersCount}
              </Badge>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-full sm:w-[400px] overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              فلاتر متقدمة
            </SheetTitle>
            <SheetDescription>
              تصفية سجلات الحضور بمعايير متعددة
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-6 py-6">
            {/* حالة الحضور */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                حالة الحضور
              </Label>
              <div className="flex flex-wrap gap-2">
                {statusOptions.map((status) => (
                  <Badge
                    key={status.value}
                    variant={localFilters.status.includes(status.value) ? 'default' : 'outline'}
                    className={cn(
                      "cursor-pointer transition-all",
                      localFilters.status.includes(status.value) && status.color
                    )}
                    onClick={() => setLocalFilters({
                      ...localFilters,
                      status: toggleArrayValue(localFilters.status, status.value)
                    })}
                  >
                    {status.label}
                  </Badge>
                ))}
              </div>
            </div>

            {/* موقع العمل */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                موقع العمل
              </Label>
              <div className="flex flex-wrap gap-2">
                {locationOptions.map((loc) => (
                  <Badge
                    key={loc.value}
                    variant={localFilters.workLocation.includes(loc.value) ? 'default' : 'outline'}
                    className="cursor-pointer transition-all"
                    onClick={() => setLocalFilters({
                      ...localFilters,
                      workLocation: toggleArrayValue(localFilters.workLocation, loc.value)
                    })}
                  >
                    {loc.icon} {loc.label}
                  </Badge>
                ))}
              </div>
            </div>

            {/* الأقسام */}
            {departments.length > 0 && (
              <div className="space-y-3">
                <Label className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  الأقسام
                </Label>
                <div className="flex flex-wrap gap-2">
                  {departments.map((dept) => (
                    <Badge
                      key={dept}
                      variant={localFilters.departments.includes(dept) ? 'default' : 'outline'}
                      className="cursor-pointer transition-all"
                      onClick={() => setLocalFilters({
                        ...localFilters,
                        departments: toggleArrayValue(localFilters.departments, dept)
                      })}
                    >
                      {dept}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* اختيار موظفين محددين */}
            {users.length > 0 && (
              <div className="space-y-3">
                <Label>موظفين محددين</Label>
                <Select
                  value=""
                  onValueChange={(value) => {
                    if (value && !localFilters.users.includes(value)) {
                      setLocalFilters({
                        ...localFilters,
                        users: [...localFilters.users, value]
                      });
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر موظف لإضافته..." />
                  </SelectTrigger>
                  <SelectContent>
                    {users
                      .filter(u => !localFilters.users.includes(u.id))
                      .map(user => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.name || user.email}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {localFilters.users.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {localFilters.users.map(userId => {
                      const user = users.find(u => u.id === userId);
                      return (
                        <Badge key={userId} variant="secondary" className="gap-1">
                          {user?.name || user?.email}
                          <X 
                            className="h-3 w-3 cursor-pointer" 
                            onClick={() => setLocalFilters({
                              ...localFilters,
                              users: localFilters.users.filter(id => id !== userId)
                            })}
                          />
                        </Badge>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* خيارات إضافية */}
            <div className="space-y-3">
              <Label>خيارات إضافية</Label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="is-late"
                    checked={localFilters.isLate === true}
                    onCheckedChange={(checked) => setLocalFilters({
                      ...localFilters,
                      isLate: checked ? true : null
                    })}
                  />
                  <label htmlFor="is-late" className="text-sm cursor-pointer">
                    المتأخرين فقط
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="has-overtime"
                    checked={localFilters.hasOvertime === true}
                    onCheckedChange={(checked) => setLocalFilters({
                      ...localFilters,
                      hasOvertime: checked ? true : null
                    })}
                  />
                  <label htmlFor="has-overtime" className="text-sm cursor-pointer">
                    لديهم وقت إضافي
                  </label>
                </div>
              </div>
            </div>
          </div>

          <SheetFooter className="gap-2">
            <Button variant="outline" onClick={handleReset} className="gap-2">
              <RotateCcw className="h-4 w-4" />
              إعادة تعيين
            </Button>
            <Button onClick={handleApply}>
              تطبيق الفلاتر
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* زر إعادة التعيين */}
      {activeFiltersCount > 0 && (
        <Button variant="ghost" size="sm" onClick={onReset} className="h-9 gap-1 text-muted-foreground">
          <X className="h-4 w-4" />
          <span className="hidden sm:inline">مسح الفلاتر</span>
        </Button>
      )}

      {/* عرض الفلاتر النشطة */}
      {activeFiltersCount > 0 && (
        <div className="hidden md:flex items-center gap-1 flex-wrap">
          {filters.status.map(s => (
            <Badge key={s} variant="secondary" className="gap-1 text-xs">
              {statusOptions.find(o => o.value === s)?.label}
              <X 
                className="h-3 w-3 cursor-pointer" 
                onClick={() => onFiltersChange({
                  ...filters,
                  status: filters.status.filter(v => v !== s)
                })}
              />
            </Badge>
          ))}
          {filters.workLocation.map(l => (
            <Badge key={l} variant="secondary" className="gap-1 text-xs">
              {locationOptions.find(o => o.value === l)?.label}
              <X 
                className="h-3 w-3 cursor-pointer" 
                onClick={() => onFiltersChange({
                  ...filters,
                  workLocation: filters.workLocation.filter(v => v !== l)
                })}
              />
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
