'use client';

import { useState, useEffect } from 'react';
import { Client, User, ClientDeal } from '@/lib/types';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { DealPipelineSection } from '../financial/deal-pipeline-section';
import { Loader2 } from 'lucide-react';

interface DealsTabProps {
  client: Client;
  currentUser: User;
}

export function DealsTab({ client, currentUser }: DealsTabProps) {
  const [loading, setLoading] = useState(true);
  const [deals, setDeals] = useState<ClientDeal[]>([]);
  const { toast } = useToast();
  const supabase = createBrowserClient();

  const fetchDeals = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('client_deals')
        .select('*, client:clients(*)')
        .eq('client_id', client.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setDeals(data || []);
    } catch (error) {
      console.error('Error fetching deals:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ أثناء تحميل الصفقات',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeals();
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
      <DealPipelineSection
        clientId={client.id}
        deals={deals}
        onRefresh={fetchDeals}
        currentUser={currentUser}
      />
    </div>
  );
}
