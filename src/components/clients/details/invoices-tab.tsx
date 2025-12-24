'use client';

import { useState, useEffect } from 'react';
import { Client, User, ClientInvoice } from '@/lib/types';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { InvoiceManagementSection } from '../financial/invoice-management-section';
import { FinancialOverviewCard } from '../financial/financial-overview-card';
import { Loader2 } from 'lucide-react';

interface InvoicesTabProps {
  client: Client;
  currentUser: User;
}

export function InvoicesTab({ client, currentUser }: InvoicesTabProps) {
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<ClientInvoice[]>([]);
  const { toast } = useToast();
  const supabase = createBrowserClient();

  const fetchInvoices = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('client_invoices')
        .select(`
          *,
          invoice_items(*),
          invoice_payments(*)
        `)
        .eq('client_id', client.id)
        .order('invoice_date', { ascending: false });

      if (error) throw error;

      setInvoices(data || []);
    } catch (error) {
      console.error('Error fetching invoices:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ أثناء تحميل الفواتير',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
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
      <FinancialOverviewCard
        clientId={client.id}
        invoices={invoices}
      />

      <InvoiceManagementSection
        clientId={client.id}
        invoices={invoices}
        onRefresh={fetchInvoices}
        currentUser={currentUser}
      />
    </div>
  );
}
