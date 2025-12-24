'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { FollowUpEvent, Client, User, FollowUpStatus } from '@/lib/types';
import { WeekCalendar } from '@/components/follow-up/calendar/week-calendar';
import { MonthCalendar } from '@/components/follow-up/calendar/month-calendar';
import { DayCalendar } from '@/components/follow-up/calendar/day-calendar';
import { EventDialog } from '@/components/follow-up/event-dialog';
import { ClientsSidebar } from '@/components/follow-up/clients-sidebar';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Filter, BarChart3 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';

type ViewMode = 'day' | 'week' | 'month';

const FOLLOW_UP_STATUSES = [
  { value: 'all', label: 'كل الحالات' },
  { value: 'new', label: 'عميل جديد' },
  { value: 'in_progress', label: 'قيد المتابعة' },
  { value: 'accepted', label: 'عميل مقبول' },
  { value: 'rejected', label: 'تم الرفض' },
  { value: 'angry', label: 'عميل غاضب' },
  { value: 'has_issue', label: 'عميل لديه مشكلة' },
];

export default function FollowUpPage() {
  const router = useRouter();
  const supabase = createBrowserClient();

  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<FollowUpEvent[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<FollowUpEvent[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<FollowUpEvent | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [selectedClientId, setSelectedClientId] = useState<string | undefined>();

  useEffect(() => {
    checkAccess();
    fetchData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [events, statusFilter, ownerFilter]);

  const checkAccess = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('uid', user.id)
      .single();

    if (!userData || !['admin', 'moderator', 'pr'].includes(userData.role)) {
      toast.error('ليس لديك صلاحية الوصول لهذا القسم');
      router.push('/dashboard');
      return;
    }

    setCurrentUser(userData);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch events with related data
      const { data: eventsData, error: eventsError } = await supabase
        .from('follow_up_events')
        .select(`
          *,
          client:clients(*),
          assigned_to:users(*)
        `)
        .order('start_at', { ascending: true });

      if (eventsError) throw eventsError;
      setEvents(eventsData || []);

      // Fetch clients
      const { data: clientsData, error: clientsError } = await supabase
        .from('clients')
        .select('*')
        .order('name');

      if (clientsError) throw clientsError;
      setClients(clientsData || []);

      // Fetch team members (admin, moderator, pr)
      const { data: teamData, error: teamError } = await supabase
        .from('users')
        .select('*')
        .in('role', ['admin', 'moderator', 'pr'])
        .eq('active', true)
        .order('name');

      if (teamError) throw teamError;
      setTeamMembers(teamData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('حدث خطأ في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...events];

    // Filter by client status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(
        (event) => event.client?.follow_up_status === statusFilter
      );
    }

    // Filter by owner
    if (ownerFilter === 'me') {
      filtered = filtered.filter(
        (event) => event.assigned_to_id === currentUser?.id
      );
    } else if (ownerFilter !== 'all') {
      filtered = filtered.filter(
        (event) => event.assigned_to_id === ownerFilter
      );
    }

    setFilteredEvents(filtered);
  };

  const handleEventClick = (event: FollowUpEvent) => {
    setSelectedEvent(event);
    setSelectedDate(undefined);
    setSelectedClientId(undefined);
    setDialogOpen(true);
  };

  const handleDateClick = (date: Date) => {
    setSelectedEvent(null);
    setSelectedDate(date);
    setSelectedClientId(undefined);
    setDialogOpen(true);
  };

  const handleSaveEvent = async (data: Partial<FollowUpEvent>) => {
    try {
      if (selectedEvent) {
        // Update existing event
        const { error } = await supabase
          .from('follow_up_events')
          .update(data)
          .eq('id', selectedEvent.id);

        if (error) throw error;
        toast.success('تم تحديث الموعد بنجاح');
      } else {
        // Create new event
        const { error } = await supabase
          .from('follow_up_events')
          .insert([data]);

        if (error) throw error;
        toast.success('تم إضافة الموعد بنجاح');
      }

      fetchData();
    } catch (error) {
      console.error('Error saving event:', error);
      toast.error('حدث خطأ في حفظ الموعد');
      throw error;
    }
  };

  const handleClientSelect = (client: Client) => {
    setSelectedClientId(client.id);
    // فتح نافذة إضافة موعد للعميل
    setSelectedEvent(null);
    setSelectedDate(new Date());
    setDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen gap-4 p-6" dir="rtl">
      {/* Sidebar */}
      <div className="w-80 flex-shrink-0">
        <ClientsSidebar
          onClientSelect={handleClientSelect}
          selectedClientId={selectedClientId}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">قسم المتابعة</h1>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => router.push('/follow-up/reports')}
              title="تقارير المتابعة"
            >
              <BarChart3 className="h-4 w-4" />
            </Button>
            <Button onClick={() => handleDateClick(new Date())}>
              <Plus className="h-4 w-4 ml-2" />
              موعد جديد
            </Button>
          </div>
        </div>

      {/* Filters */}
      <Card className="p-4 mb-4">
        <div className="flex flex-wrap items-center gap-4">
          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">الحالة:</span>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FOLLOW_UP_STATUSES.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Owner Filter */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">المسؤول:</span>
            <Select value={ownerFilter} onValueChange={setOwnerFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الفريق</SelectItem>
                <SelectItem value="me">أنا فقط</SelectItem>
                {teamMembers.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* View Mode */}
          <div className="flex items-center gap-2 mr-auto">
            <span className="text-sm font-medium">العرض:</span>
            <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as ViewMode)}>
              <TabsList>
                <TabsTrigger value="day">يومي</TabsTrigger>
                <TabsTrigger value="week">أسبوعي</TabsTrigger>
                <TabsTrigger value="month">شهري</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>
      </Card>

      {/* Calendar */}
      <Card className="flex-1 overflow-hidden p-4">
        {viewMode === 'week' && (
          <WeekCalendar
            events={filteredEvents}
            onEventClick={handleEventClick}
            onDateClick={handleDateClick}
            currentDate={currentDate}
            onDateChange={setCurrentDate}
          />
        )}
        {viewMode === 'month' && (
          <MonthCalendar
            events={filteredEvents}
            onEventClick={handleEventClick}
            onDateClick={handleDateClick}
            currentDate={currentDate}
            onDateChange={setCurrentDate}
          />
        )}
        {viewMode === 'day' && (
          <DayCalendar
            events={filteredEvents}
            onEventClick={handleEventClick}
            onDateClick={handleDateClick}
            currentDate={currentDate}
            onDateChange={setCurrentDate}
          />
        )}
      </Card>

        {/* Event Dialog */}
        <EventDialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) {
              setSelectedClientId(undefined);
            }
          }}
          event={selectedEvent}
          clients={clients}
          teamMembers={teamMembers}
          onSave={handleSaveEvent}
          selectedDate={selectedDate}
          selectedClientId={selectedClientId}
        />
      </div>
    </div>
  );
}
