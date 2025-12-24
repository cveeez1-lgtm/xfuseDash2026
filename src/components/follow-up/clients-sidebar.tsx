'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@/lib/supabase/client';
import type { Client, FollowUpEvent } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Phone,
  Users,
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  User,
  Search,
  Star,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, isToday, isTomorrow } from 'date-fns';
import { ar } from 'date-fns/locale';
import { ClientCompletionBadge } from '../clients/client-completion-badge';

interface ClientsSidebarProps {
  onClientSelect?: (client: Client) => void;
  selectedClientId?: string;
}

export function ClientsSidebar({ onClientSelect, selectedClientId }: ClientsSidebarProps) {
  const router = useRouter();
  const [clients, setClients] = useState<Client[]>([]);
  const [events, setEvents] = useState<FollowUpEvent[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const supabase = createBrowserClient();

  const handleClientClick = (client: Client) => {
    router.push(`/clients/${client.id}`);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch clients
      const { data: clientsData } = await supabase
        .from('clients')
        .select('*')
        .order('created_at', { ascending: false });

      // Fetch events
      const { data: eventsData } = await supabase
        .from('follow_up_events')
        .select('*')
        .order('start_at', { ascending: true });

      setClients(clientsData || []);
      setEvents(eventsData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get clients by selected status
  const getClientsByStatus = () => {
    if (selectedStatus === 'all') {
      return clients;
    }
    return clients.filter(c => c.follow_up_status === selectedStatus);
  };

  // Filter functions
  const getNewClients = () => {
    return clients.filter(c => c.follow_up_status === 'new');
  };

  const getInProgressClients = () => {
    return clients.filter(c => c.follow_up_status === 'in_progress');
  };

  const getAcceptedClients = () => {
    return clients.filter(c => c.follow_up_status === 'accepted');
  };

  const getAngryClients = () => {
    return clients.filter(c => c.follow_up_status === 'angry');
  };

  const getClientsWithIssues = () => {
    return clients.filter(c => c.follow_up_status === 'has_issue');
  };

  const getVIPClients = () => {
    return clients.filter(c => c.follow_up_priority === 'vip');
  };

  const getHighPriorityClients = () => {
    return clients.filter(c => c.follow_up_priority === 'high');
  };

  const getTodayEvents = () => {
    return events.filter(e => {
      const eventDate = new Date(e.start_at);
      return isToday(eventDate) && e.status === 'scheduled';
    });
  };

  const getTomorrowEvents = () => {
    return events.filter(e => {
      const eventDate = new Date(e.start_at);
      return isTomorrow(eventDate) && e.status === 'scheduled';
    });
  };

  const getOverdueEvents = () => {
    return events.filter(e => {
      const eventDate = new Date(e.start_at);
      return eventDate < new Date() && e.status === 'scheduled';
    });
  };

  // Get client for event
  const getClientForEvent = (event: FollowUpEvent) => {
    return clients.find(c => c.id === event.client_id);
  };

  // Filter by search
  const filterClients = (clientList: Client[]) => {
    if (!searchQuery) return clientList;
    return clientList.filter(c =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery)
    );
  };

  // Client Card Component
  const ClientCard = ({ client }: { client: Client }) => {
    const isSelected = selectedClientId === client.id;
    const clientEvents = events.filter(e => e.client_id === client.id);
    const nextEvent = clientEvents.find(e =>
      new Date(e.start_at) > new Date() && e.status === 'scheduled'
    );

    const statusColors = {
      new: 'bg-blue-100 text-blue-700 border-blue-200',
      in_progress: 'bg-yellow-100 text-yellow-700 border-yellow-200',
      accepted: 'bg-green-100 text-green-700 border-green-200',
      rejected: 'bg-red-100 text-red-700 border-red-200',
      angry: 'bg-orange-100 text-orange-700 border-orange-200',
      has_issue: 'bg-purple-100 text-purple-700 border-purple-200',
    };

    const statusLabels = {
      new: 'جديد',
      in_progress: 'قيد المتابعة',
      accepted: 'مقبول',
      rejected: 'مرفوض',
      angry: 'غاضب',
      has_issue: 'لديه مشكلة',
    };

    return (
      <div
        className={cn(
          'p-3 border rounded-lg cursor-pointer hover:bg-accent/50 transition-colors',
          isSelected && 'bg-accent border-primary'
        )}
        onClick={() => handleClientClick(client)}
      >
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              {client.follow_up_priority === 'vip' && (
                <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
              )}
              <h4 className="font-semibold text-sm truncate">{client.name}</h4>
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
              <Phone className="h-3 w-3" />
              {client.phone}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {client.follow_up_status && (
            <Badge
              variant="outline"
              className={cn('text-xs', statusColors[client.follow_up_status as keyof typeof statusColors])}
            >
              {statusLabels[client.follow_up_status as keyof typeof statusLabels]}
            </Badge>
          )}
          <ClientCompletionBadge client={client} />
        </div>

        {nextEvent && (
          <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>
              {isToday(new Date(nextEvent.start_at))
                ? 'اليوم'
                : isTomorrow(new Date(nextEvent.start_at))
                ? 'غداً'
                : format(new Date(nextEvent.start_at), 'dd MMM', { locale: ar })}
            </span>
            <Clock className="h-3 w-3 mr-1" />
            <span>{format(new Date(nextEvent.start_at), 'HH:mm', { locale: ar })}</span>
          </div>
        )}
      </div>
    );
  };

  // Event Card Component
  const EventCard = ({ event }: { event: FollowUpEvent }) => {
    const client = getClientForEvent(event);
    if (!client) return null;

    const isOverdue = new Date(event.start_at) < new Date();

    return (
      <div
        className={cn(
          'p-3 border rounded-lg cursor-pointer hover:bg-accent/50 transition-colors',
          isOverdue && 'border-red-300 bg-red-50'
        )}
        onClick={() => handleClientClick(client)}
      >
        <div className="flex items-start justify-between mb-1">
          <h4 className="font-semibold text-sm">{client.name}</h4>
          {isOverdue && <AlertCircle className="h-4 w-4 text-red-600" />}
        </div>

        <p className="text-xs text-muted-foreground mb-2">{event.title}</p>

        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>{format(new Date(event.start_at), 'HH:mm', { locale: ar })}</span>
          {event.contact_type === 'phone' && <Phone className="h-3 w-3 mr-2" />}
          {event.contact_type === 'onsite_meeting' && <Users className="h-3 w-3 mr-2" />}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <Card className="h-full">
        <CardContent className="flex items-center justify-center h-full">
          <div className="text-sm text-muted-foreground">جاري التحميل...</div>
        </CardContent>
      </Card>
    );
  }

  const todayEvents = getTodayEvents();
  const tomorrowEvents = getTomorrowEvents();
  const overdueEvents = getOverdueEvents();

  return (
    <Card className="h-full flex flex-col" dir="rtl">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">العملاء والمواعيد</CardTitle>

        {/* Search */}
        <div className="relative mt-2">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="بحث بالاسم أو الهاتف..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-9"
          />
        </div>

        {/* Status Filter */}
        <div className="mt-2">
          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder="فلترة حسب الحالة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                <span className="flex items-center gap-2">
                  <Users className="h-3 w-3" />
                  كل العملاء
                </span>
              </SelectItem>
              <SelectItem value="new">
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  جديد
                </span>
              </SelectItem>
              <SelectItem value="in_progress">
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-yellow-500" />
                  قيد المتابعة
                </span>
              </SelectItem>
              <SelectItem value="accepted">
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  مقبول
                </span>
              </SelectItem>
              <SelectItem value="rejected">
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  مرفوض
                </span>
              </SelectItem>
              <SelectItem value="angry">
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-orange-500" />
                  غاضب
                </span>
              </SelectItem>
              <SelectItem value="has_issue">
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-purple-500" />
                  لديه مشكلة
                </span>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="flex-1 overflow-hidden p-0">
        <Tabs defaultValue="today" className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-3 mx-4">
            <TabsTrigger value="today" className="text-xs">
              اليوم ({todayEvents.length})
            </TabsTrigger>
            <TabsTrigger value="clients" className="text-xs">
              العملاء
            </TabsTrigger>
            <TabsTrigger value="priority" className="text-xs">
              الأولوية
            </TabsTrigger>
          </TabsList>

          {/* Today's Events */}
          <TabsContent value="today" className="flex-1 mt-0">
            <ScrollArea className="h-[calc(100vh-280px)]">
              <div className="p-4 space-y-4">
                {/* Overdue */}
                {overdueEvents.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="h-4 w-4 text-red-600" />
                      <h3 className="text-sm font-semibold text-red-600">
                        متأخرة ({overdueEvents.length})
                      </h3>
                    </div>
                    <div className="space-y-2">
                      {overdueEvents.map(event => (
                        <EventCard key={event.id} event={event} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Today */}
                {todayEvents.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-blue-600" />
                      <h3 className="text-sm font-semibold">اليوم ({todayEvents.length})</h3>
                    </div>
                    <div className="space-y-2">
                      {todayEvents.map(event => (
                        <EventCard key={event.id} event={event} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Tomorrow */}
                {tomorrowEvents.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-green-600" />
                      <h3 className="text-sm font-semibold">غداً ({tomorrowEvents.length})</h3>
                    </div>
                    <div className="space-y-2">
                      {tomorrowEvents.map(event => (
                        <EventCard key={event.id} event={event} />
                      ))}
                    </div>
                  </div>
                )}

                {todayEvents.length === 0 && overdueEvents.length === 0 && tomorrowEvents.length === 0 && (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    لا توجد مواعيد اليوم
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Clients by Status */}
          <TabsContent value="clients" className="flex-1 mt-0">
            <ScrollArea className="h-[calc(100vh-320px)]">
              <div className="p-4 space-y-2">
                {filterClients(getClientsByStatus()).length > 0 ? (
                  filterClients(getClientsByStatus()).map(client => (
                    <ClientCard key={client.id} client={client} />
                  ))
                ) : (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    لا توجد عملاء في هذه الفئة
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Priority Clients */}
          <TabsContent value="priority" className="flex-1 mt-0">
            <ScrollArea className="h-[calc(100vh-280px)]">
              <div className="p-4 space-y-4">
                {/* VIP */}
                {filterClients(getVIPClients()).length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Star className="h-4 w-4 text-yellow-600 fill-yellow-600" />
                      <h3 className="text-sm font-semibold text-yellow-600">
                        VIP ({filterClients(getVIPClients()).length})
                      </h3>
                    </div>
                    <div className="space-y-2">
                      {filterClients(getVIPClients()).map(client => (
                        <ClientCard key={client.id} client={client} />
                      ))}
                    </div>
                  </div>
                )}

                {/* High Priority */}
                {filterClients(getHighPriorityClients()).length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="h-4 w-4 text-red-600" />
                      <h3 className="text-sm font-semibold">
                        أولوية عالية ({filterClients(getHighPriorityClients()).length})
                      </h3>
                    </div>
                    <div className="space-y-2">
                      {filterClients(getHighPriorityClients()).map(client => (
                        <ClientCard key={client.id} client={client} />
                      ))}
                    </div>
                  </div>
                )}

                {filterClients(getVIPClients()).length === 0 &&
                 filterClients(getHighPriorityClients()).length === 0 && (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    لا توجد عملاء ذوي أولوية خاصة
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
