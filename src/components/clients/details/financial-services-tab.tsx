'use client';

import { useState, useEffect } from 'react';
import { Client, User, ClientService } from '@/lib/types';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ServicesManagementSection } from '../financial/services-management-section';
import { Loader2 } from 'lucide-react';

interface FinancialServicesTabProps {
  client: Client;
  currentUser: User;
}

export function FinancialServicesTab({ client, currentUser }: FinancialServicesTabProps) {
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<ClientService[]>([]);
  const { toast } = useToast();
  const supabase = createBrowserClient();

  const fetchServices = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('client_services')
        .select('*, client:clients(*)')
        .eq('client_id', client.id)
        .order('start_date', { ascending: false });

      if (error) throw error;

      setServices(data || []);
    } catch (error) {
      console.error('Error fetching services:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ أثناء تحميل الخدمات',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, [client.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ServicesManagementSection
        clientId={client.id}
        services={services}
        onRefresh={fetchServices}
        currentUser={currentUser}
      />
    </div>
  );
}
