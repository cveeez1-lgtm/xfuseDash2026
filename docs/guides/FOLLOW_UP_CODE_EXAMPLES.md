# أمثلة كود - قسم المتابعة

## 🔧 استعلامات قاعدة البيانات

### 1. الحصول على جميع المواعيد لعميل معين

```typescript
const { data: events, error } = await supabase
  .from('follow_up_events')
  .select(`
    *,
    client:clients(*),
    assigned_to:users(*)
  `)
  .eq('client_id', clientId)
  .order('start_at', { ascending: false });
```

### 2. الحصول على المواعيد المتأخرة

```typescript
const { data: overdueEvents, error } = await supabase
  .rpc('get_overdue_events');

// أو باستعلام مباشر
const { data: overdueEvents } = await supabase
  .from('follow_up_events')
  .select('*')
  .eq('status', 'scheduled')
  .lt('start_at', new Date().toISOString());
```

### 3. إنشاء موعد جديد

```typescript
const newEvent = {
  client_id: 'uuid-here',
  assigned_to_id: 'uuid-here',
  title: 'مكالمة تعريف بالخدمات',
  description: 'شرح الباقات المتاحة والأسعار',
  status: 'scheduled',
  contact_type: 'phone',
  start_at: '2025-11-20T10:00:00',
  end_at: '2025-11-20T11:00:00',
  requirements: ['إحضار اللوجو', 'تحضير عروض الأسعار'],
  reminder_before_minutes: 60,
};

const { data, error } = await supabase
  .from('follow_up_events')
  .insert([newEvent])
  .select();
```

### 4. تحديث موعد وتسجيل النتيجة

```typescript
const { data, error } = await supabase
  .from('follow_up_events')
  .update({
    status: 'completed',
    outcome: 'interested',
    outcome_notes: 'العميل مهتم جداً بباقة البريميوم، سيرسل اللوجو غداً',
  })
  .eq('id', eventId)
  .select();
```

### 5. تحديث حالة العميل (سيتم تسجيلها تلقائياً)

```typescript
const { data, error } = await supabase
  .from('clients')
  .update({
    follow_up_status: 'accepted',
    next_follow_up_at: '2025-11-25T14:00:00',
  })
  .eq('id', clientId);

// سيتم إضافة سجل تلقائياً في client_status_history
```

### 6. الحصول على Timeline العميل

```typescript
const { data: timeline, error } = await supabase
  .rpc('get_client_timeline', { p_client_id: clientId });

// أو استعلام يدوي
const { data: events } = await supabase
  .from('follow_up_events')
  .select('*')
  .eq('client_id', clientId)
  .order('start_at', { ascending: false });

const { data: statusHistory } = await supabase
  .from('client_status_history')
  .select('*')
  .eq('client_id', clientId)
  .order('changed_at', { ascending: false });
```

### 7. الحصول على إحصائيات المتابعة

```typescript
const { data: stats, error } = await supabase
  .rpc('get_follow_up_stats');

// مع تحديد الفترة
const { data: stats } = await supabase
  .rpc('get_follow_up_stats', {
    p_start_date: '2025-11-01',
    p_end_date: '2025-11-30',
  });
```

### 8. الحصول على مواعيد مستخدم محدد

```typescript
const { data: myEvents, error } = await supabase
  .from('follow_up_events')
  .select(`
    *,
    client:clients(name, phone, follow_up_status)
  `)
  .eq('assigned_to_id', currentUserId)
  .gte('start_at', new Date().toISOString())
  .order('start_at', { ascending: true });
```

---

## 🎨 أمثلة مكونات React

### 1. عرض قائمة المواعيد القادمة

```typescript
'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import type { FollowUpEvent } from '@/lib/types';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

export function UpcomingEvents() {
  const [events, setEvents] = useState<FollowUpEvent[]>([]);
  const supabase = createBrowserClient();

  useEffect(() => {
    fetchUpcomingEvents();
  }, []);

  const fetchUpcomingEvents = async () => {
    const { data } = await supabase
      .from('follow_up_events')
      .select('*, client:clients(*)')
      .eq('status', 'scheduled')
      .gte('start_at', new Date().toISOString())
      .order('start_at', { ascending: true })
      .limit(5);

    setEvents(data || []);
  };

  return (
    <div className="space-y-2">
      <h3 className="font-semibold">المواعيد القادمة</h3>
      {events.map((event) => (
        <div key={event.id} className="border p-3 rounded">
          <div className="font-medium">{event.client?.name}</div>
          <div className="text-sm text-muted-foreground">
            {format(new Date(event.start_at), 'PPp', { locale: ar })}
          </div>
          <div className="text-sm">{event.title}</div>
        </div>
      ))}
    </div>
  );
}
```

### 2. عداد المواعيد المتأخرة

```typescript
'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { Badge } from '@/components/ui/badge';

export function OverdueCounter() {
  const [count, setCount] = useState(0);
  const supabase = createBrowserClient();

  useEffect(() => {
    fetchOverdueCount();
  }, []);

  const fetchOverdueCount = async () => {
    const { data } = await supabase
      .rpc('get_overdue_events');

    setCount(data?.length || 0);
  };

  if (count === 0) return null;

  return (
    <Badge variant="destructive">
      {count} مواعيد متأخرة
    </Badge>
  );
}
```

### 3. فلتر العملاء حسب حالة المتابعة

```typescript
'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface StatusFilterProps {
  value: string;
  onChange: (value: string) => void;
}

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  const statuses = [
    { value: 'all', label: 'كل الحالات' },
    { value: 'new', label: 'عميل جديد' },
    { value: 'in_progress', label: 'قيد المتابعة' },
    { value: 'accepted', label: 'عميل مقبول' },
    { value: 'rejected', label: 'تم الرفض' },
    { value: 'angry', label: 'عميل غاضب' },
    { value: 'has_issue', label: 'عميل لديه مشكلة' },
  ];

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[200px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {statuses.map((status) => (
          <SelectItem key={status.value} value={status.value}>
            {status.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
```

---

## 🔐 أمثلة فحص الصلاحيات

### 1. فحص الوصول لقسم المتابعة

```typescript
export async function checkFollowUpAccess(supabase: any) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: userData } = await supabase
    .from('users')
    .select('role')
    .eq('uid', user.id)
    .single();

  return ['admin', 'moderator', 'pr'].includes(userData?.role);
}
```

### 2. فحص صلاحية رؤية لوحة التحكم

```typescript
export function canViewReports(userRole: string): boolean {
  return ['admin', 'moderator'].includes(userRole);
}
```

### 3. فحص صلاحية الحذف

```typescript
export function canDeleteEvent(userRole: string): boolean {
  return ['admin', 'moderator'].includes(userRole);
}
```

### 4. استخدام في مكون

```typescript
'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export function FollowUpPage() {
  const router = useRouter();
  const supabase = createBrowserClient();
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('uid', user.id)
      .single();

    if (!['admin', 'moderator', 'pr'].includes(userData?.role)) {
      router.push('/dashboard');
      return;
    }

    setHasAccess(true);
  };

  if (!hasAccess) {
    return <div>جاري التحميل...</div>;
  }

  return <div>محتوى قسم المتابعة</div>;
}
```

---

## 📊 أمثلة تحليل البيانات

### 1. حساب معدل التحويل

```typescript
export async function calculateConversionRate(
  supabase: any,
  startDate: string,
  endDate: string
) {
  const { data: events } = await supabase
    .from('follow_up_events')
    .select('outcome')
    .gte('created_at', startDate)
    .lte('created_at', endDate);

  const total = events?.filter(e => e.outcome).length || 0;
  const won = events?.filter(e => e.outcome === 'closed_won').length || 0;

  return total > 0 ? (won / total) * 100 : 0;
}
```

### 2. الحصول على أفضل موظف

```typescript
export async function getTopPerformer(
  supabase: any,
  startDate: string,
  endDate: string
) {
  const { data: users } = await supabase
    .from('users')
    .select('id, name')
    .in('role', ['admin', 'moderator', 'pr']);

  const performanceData = await Promise.all(
    users.map(async (user) => {
      const { data: events } = await supabase
        .from('follow_up_events')
        .select('outcome')
        .eq('assigned_to_id', user.id)
        .gte('created_at', startDate)
        .lte('created_at', endDate);

      const won = events?.filter(e => e.outcome === 'closed_won').length || 0;
      return { ...user, wonDeals: won };
    })
  );

  return performanceData.sort((a, b) => b.wonDeals - a.wonDeals)[0];
}
```

### 3. إحصائيات يومية

```typescript
export async function getDailyStats(supabase: any, date: string) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const { data: events } = await supabase
    .from('follow_up_events')
    .select('*')
    .gte('start_at', startOfDay.toISOString())
    .lte('start_at', endOfDay.toISOString());

  return {
    total: events?.length || 0,
    scheduled: events?.filter(e => e.status === 'scheduled').length || 0,
    completed: events?.filter(e => e.status === 'completed').length || 0,
    overdue: events?.filter(e =>
      e.status === 'scheduled' && new Date(e.start_at) < new Date()
    ).length || 0,
  };
}
```

---

## 🔔 أمثلة Hooks مخصصة

### 1. Hook لجلب المواعيد

```typescript
import { useState, useEffect } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import type { FollowUpEvent } from '@/lib/types';

export function useFollowUpEvents(filters?: {
  clientId?: string;
  assignedToId?: string;
  status?: string;
}) {
  const [events, setEvents] = useState<FollowUpEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createBrowserClient();

  useEffect(() => {
    fetchEvents();
  }, [filters]);

  const fetchEvents = async () => {
    setLoading(true);
    let query = supabase
      .from('follow_up_events')
      .select('*, client:clients(*), assigned_to:users(*)');

    if (filters?.clientId) {
      query = query.eq('client_id', filters.clientId);
    }
    if (filters?.assignedToId) {
      query = query.eq('assigned_to_id', filters.assignedToId);
    }
    if (filters?.status) {
      query = query.eq('status', filters.status);
    }

    const { data } = await query.order('start_at', { ascending: true });
    setEvents(data || []);
    setLoading(false);
  };

  return { events, loading, refetch: fetchEvents };
}

// الاستخدام
const { events, loading, refetch } = useFollowUpEvents({
  clientId: 'uuid-here',
});
```

### 2. Hook لإحصائيات المتابعة

```typescript
import { useState, useEffect } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import type { FollowUpStats } from '@/lib/types';

export function useFollowUpStats() {
  const [stats, setStats] = useState<FollowUpStats | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createBrowserClient();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    const { data } = await supabase.rpc('get_follow_up_stats');
    setStats(data?.[0] || null);
    setLoading(false);
  };

  return { stats, loading, refetch: fetchStats };
}
```

---

## 🎯 أمثلة عملية شائعة

### 1. جدولة موعد متابعة بعد أسبوع

```typescript
async function scheduleFollowUpNextWeek(
  supabase: any,
  clientId: string,
  assignedToId: string
) {
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  nextWeek.setHours(10, 0, 0, 0);

  const endTime = new Date(nextWeek);
  endTime.setHours(11, 0, 0, 0);

  const { data, error } = await supabase
    .from('follow_up_events')
    .insert([{
      client_id: clientId,
      assigned_to_id: assignedToId,
      title: 'متابعة دورية',
      status: 'scheduled',
      contact_type: 'phone',
      start_at: nextWeek.toISOString(),
      end_at: endTime.toISOString(),
    }])
    .select();

  return { data, error };
}
```

### 2. إلغاء موعد وجدولة بديل

```typescript
async function rescheduleEvent(
  supabase: any,
  eventId: string,
  newStartAt: string,
  newEndAt: string
) {
  // تحديث الموعد القديم
  await supabase
    .from('follow_up_events')
    .update({ status: 'rescheduled' })
    .eq('id', eventId);

  // الحصول على تفاصيل الموعد القديم
  const { data: oldEvent } = await supabase
    .from('follow_up_events')
    .select('*')
    .eq('id', eventId)
    .single();

  // إنشاء موعد جديد
  const { data: newEvent } = await supabase
    .from('follow_up_events')
    .insert([{
      ...oldEvent,
      id: undefined,
      start_at: newStartAt,
      end_at: newEndAt,
      status: 'scheduled',
    }])
    .select();

  return newEvent;
}
```

### 3. تحديث حالة عميل بعد موعد ناجح

```typescript
async function updateClientAfterSuccessfulMeeting(
  supabase: any,
  eventId: string,
  clientId: string
) {
  // تحديث الموعد
  await supabase
    .from('follow_up_events')
    .update({
      status: 'completed',
      outcome: 'interested',
      outcome_notes: 'اجتماع ناجح، العميل مهتم بالتعاون',
    })
    .eq('id', eventId);

  // تحديث حالة العميل
  await supabase
    .from('clients')
    .update({
      follow_up_status: 'in_progress',
      last_follow_up_at: new Date().toISOString(),
    })
    .eq('id', clientId);
}
```

---

هذه أمثلة عملية يمكن استخدامها مباشرة في المشروع! 🚀
