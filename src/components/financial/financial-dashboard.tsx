'use client';

import { useState, useEffect } from 'react';
import { User, Client, ClientDeal, ClientInvoice, ClientService } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/layout/page-header';
import { createBrowserClient } from '@/lib/supabase/client';
import { Loader2, TrendingUp, FileText, Briefcase, Users } from 'lucide-react';

// Import financial components
import { DealPipelineSection } from '../clients/financial/deal-pipeline-section';
import { InvoiceManagementSection } from '../clients/financial/invoice-management-section';
import { ServicesManagementSection } from '../clients/financial/services-management-section';
import { FinancialOverviewCard } from '../clients/financial/financial-overview-card';

interface FinancialDashboardProps {
  currentUser: User;
  clients: Array<{ id: string; name: string; business_name?: string | null }>;
}

export function FinancialDashboard({ currentUser, clients }: FinancialDashboardProps) {
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [deals, setDeals] = useState<ClientDeal[]>([]);
  const [invoices, setInvoices] = useState<ClientInvoice[]>([]);
  const [services, setServices] = useState<ClientService[]>([]);
  const [activeTab, setActiveTab] = useState('overview');

  const fetchFinancialData = async (clientId: string) => {
    if (!clientId) return;

    setLoading(true);
    const supabase = createBrowserClient();

    try {
      // Fetch deals
      const { data: dealsData } = await supabase
        .from('client_deals')
        .select('*')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false });

      // Fetch invoices with items and payments
      const { data: invoicesData } = await supabase
        .from('client_invoices')
        .select(`
          *,
          invoice_items(*),
          invoice_payments(*)
        `)
        .eq('client_id', clientId)
        .order('created_at', { ascending: false });

      // Fetch services
      const { data: servicesData } = await supabase
        .from('client_services')
        .select('*')
        .eq('client_id', clientId)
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
    if (selectedClientId) {
      fetchFinancialData(selectedClientId);
    }
  }, [selectedClientId]);

  // Calculate total contract value from invoices
  const totalContractValue = invoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);

  const selectedClient = clients.find(c => c.id === selectedClientId);

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="النظام المالي"
        description="إدارة شاملة للصفقات والفواتير والخدمات المالية"
      />

      <div className="flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
        {/* Client Selector */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              اختر العميل
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedClientId} onValueChange={setSelectedClientId}>
              <SelectTrigger className="w-full max-w-md">
                <SelectValue placeholder="اختر عميل لعرض بياناته المالية" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                    {client.business_name && ` - ${client.business_name}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Financial Data */}
        {!selectedClientId ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Users className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">اختر عميل للبدء</h3>
              <p className="text-sm text-muted-foreground text-center">
                اختر عميل من القائمة أعلاه لعرض بياناته المالية الكاملة
              </p>
            </CardContent>
          </Card>
        ) : loading ? (
          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </CardContent>
          </Card>
        ) : (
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
                  clientId={selectedClientId}
                  deals={deals}
                  onDealCreated={() => fetchFinancialData(selectedClientId)}
                  onDealUpdated={() => fetchFinancialData(selectedClientId)}
                />
              </TabsContent>

              {/* Invoices Tab */}
              <TabsContent value="invoices" className="space-y-4">
                <InvoiceManagementSection
                  clientId={selectedClientId}
                  invoices={invoices}
                  onInvoiceCreated={() => fetchFinancialData(selectedClientId)}
                  onInvoiceUpdated={() => fetchFinancialData(selectedClientId)}
                />
              </TabsContent>

              {/* Services Tab */}
              <TabsContent value="services" className="space-y-4">
                <ServicesManagementSection
                  clientId={selectedClientId}
                  services={services}
                  onServiceCreated={() => fetchFinancialData(selectedClientId)}
                  onServiceUpdated={() => fetchFinancialData(selectedClientId)}
                />
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </div>
  );
}
