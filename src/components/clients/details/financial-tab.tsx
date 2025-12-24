'use client';

import { useState, useEffect } from 'react';
import { Client, User, ClientDeal, ClientInvoice, ClientService } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, TrendingUp, FileText, Briefcase } from 'lucide-react';

// Import financial components
import { DealPipelineSection } from '../financial/deal-pipeline-section';
import { InvoiceManagementSection } from '../financial/invoice-management-section';
import { ServicesManagementSection } from '../financial/services-management-section';
import { FinancialOverviewCard } from '../financial/financial-overview-card';

interface FinancialTabProps {
  client: Client;
  currentUser: User;
}

export function FinancialTab({ client, currentUser }: FinancialTabProps) {
  const [loading, setLoading] = useState(true);
  const [deals, setDeals] = useState<ClientDeal[]>([]);
  const [invoices, setInvoices] = useState<ClientInvoice[]>([]);
  const [services, setServices] = useState<ClientService[]>([]);
  const [activeTab, setActiveTab] = useState('overview');

  const fetchFinancialData = async () => {
    setLoading(true);
    const supabase = createClient();

    try {
      // Fetch deals
      const { data: dealsData } = await supabase
        .from('client_deals')
        .select('*')
        .eq('client_id', client.id)
        .order('created_at', { ascending: false });

      // Fetch invoices with items and payments - disable cache to get fresh data
      const { data: invoicesData } = await supabase
        .from('client_invoices')
        .select(`
          *,
          items:invoice_items(*),
          payments:invoice_payments(*)
        `)
        .eq('client_id', client.id)
        .order('created_at', { ascending: false });

      // Fetch services
      const { data: servicesData } = await supabase
        .from('client_services')
        .select('*')
        .eq('client_id', client.id)
        .order('created_at', { ascending: false });

      setDeals(dealsData || []);
      setInvoices(invoicesData || []);
      setServices(servicesData || []);
    } catch (error) {
      console.error('Error fetching financial data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinancialData();
  }, [client.id, activeTab]); // Re-fetch when switching tabs

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  // Calculate total contract value from invoices
  const totalContractValue = invoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Financial Overview Card */}
      <FinancialOverviewCard
        invoices={invoices}
        totalContractValue={totalContractValue}
        currency="USD"
      />

      {/* Detailed Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 lg:w-fit">
          <TabsTrigger value="overview" className="gap-2">
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Deal Pipeline</span>
            <span className="sm:hidden">Pipeline</span>
          </TabsTrigger>
          <TabsTrigger value="invoices" className="gap-2">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">الفواتير</span>
            <span className="sm:hidden">فواتير</span>
          </TabsTrigger>
          <TabsTrigger value="services" className="gap-2">
            <Briefcase className="h-4 w-4" />
            <span className="hidden sm:inline">الخدمات</span>
            <span className="sm:hidden">خدمات</span>
          </TabsTrigger>
        </TabsList>

        {/* Deal Pipeline Tab */}
        <TabsContent value="overview" className="space-y-4">
          <DealPipelineSection
            clientId={client.id}
            deals={deals}
            onDealCreated={fetchFinancialData}
            onDealUpdated={fetchFinancialData}
          />
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-4">
          <InvoiceManagementSection
            clientId={client.id}
            invoices={invoices}
            onInvoiceCreated={fetchFinancialData}
            onInvoiceUpdated={fetchFinancialData}
          />
        </TabsContent>

        {/* Services Tab */}
        <TabsContent value="services" className="space-y-4">
          <ServicesManagementSection
            clientId={client.id}
            services={services}
            onServiceCreated={fetchFinancialData}
            onServiceUpdated={fetchFinancialData}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
