'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Users, 
  ArrowLeft,
  Phone,
  MessageCircle,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';

interface Client {
  id: string;
  name: string;
  phone: string;
  status: string;
  transfer_status: string;
  created_at: string;
}

const statusLabels: Record<string, { label: string; color: string }> = {
  new: { label: 'جديد', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  contacted: { label: 'تم التواصل', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
  qualified: { label: 'مؤهل', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
  proposal: { label: 'عرض سعر', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
  converted: { label: 'محوّل', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  active: { label: 'نشط', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  approved: { label: 'معتمد', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
};

export function RecentClientsWidget() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchClients = async () => {
      const supabase = createBrowserClient();

      const { data, error } = await supabase
        .from('clients')
        .select('id, name, phone, status, transfer_status, created_at')
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) {
        console.error('Error fetching clients:', error);
      } else {
        setClients(data || []);
      }
      setLoading(false);
    };

    fetchClients();
  }, []);

  const getInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length > 1) {
      return `${parts[0][0]}${parts[1][0]}`;
    }
    return name.substring(0, 2);
  };

  const getStatusConfig = (status: string, transferStatus: string) => {
    if (transferStatus && statusLabels[transferStatus]) {
      return statusLabels[transferStatus];
    }
    return statusLabels[status] || statusLabels.new;
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            العملاء الجدد
          </CardTitle>
          <Link href="/clients">
            <Button variant="ghost" size="sm" className="text-xs">
              عرض الكل
              <ArrowLeft className="h-3 w-3 mr-1" />
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : clients.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4">
            <Users className="h-10 w-10 text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">
              لا يوجد عملاء بعد
            </p>
            <Link href="/clients">
              <Button variant="link" size="sm" className="mt-2">
                إضافة عميل جديد
              </Button>
            </Link>
          </div>
        ) : (
          <ScrollArea className="h-[280px]">
            <div className="divide-y">
              {clients.map((client) => {
                const statusConfig = getStatusConfig(client.status, client.transfer_status);

                return (
                  <Link 
                    key={client.id} 
                    href={`/clients/${client.id}`}
                    className="block"
                  >
                    <div className="p-3 sm:p-4 hover:bg-muted/50 transition-colors cursor-pointer">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 shrink-0">
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {getInitials(client.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {client.name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                              <Phone className="h-3 w-3" />
                              {client.phone}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${statusConfig.color}`}>
                            {statusConfig.label}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {formatDistanceToNow(new Date(client.created_at), { locale: ar, addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
