import { createServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { FinancialSystemPage } from '@/components/financial/financial-system-page';

export default async function FinancialSystemRoute() {
  const supabase = await createServerClient();

  // Get authenticated user
  const { data: { user: authUser } } = await supabase.auth.getUser();

  if (!authUser) {
    redirect('/login');
  }

  // Get user details from users table
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('uid', authUser.id)
    .single();

  if (!user) {
    redirect('/login');
  }

  // Check if user is admin
  if (user.role !== 'admin') {
    redirect('/dashboard');
  }

  // Get all clients for dropdown (for Tab 1)
  const { data: clients } = await supabase
    .from('clients')
    .select('id, name, business_name')
    .order('name');

  // Get ALL invoices for approvals (for Tab 2)
  const { data: allInvoices, error: invoicesError } = await supabase
    .from('client_invoices')
    .select('*')
    .order('created_at', { ascending: false });

  // Log any errors for debugging
  if (invoicesError) {
    console.error('Error fetching invoices:', invoicesError);
  }

  // Get client and creator info separately for each invoice
  const invoicesWithCreator = await Promise.all(
    (allInvoices || []).map(async (invoice) => {
      // Get client info
      const { data: client } = await supabase
        .from('clients')
        .select('id, name, business_name, phone')
        .eq('id', invoice.client_id)
        .single();

      // Get creator info
      let creator = null;
      if (invoice.created_by) {
        const { data: creatorData } = await supabase
          .from('users')
          .select('id, full_name, email, role')
          .eq('uid', invoice.created_by)
          .single();
        creator = creatorData;
      }

      // Get approver/rejecter info
      let approver = null;
      if (invoice.approved_by) {
        const { data: approverData } = await supabase
          .from('users')
          .select('uid, full_name, email, role')
          .eq('uid', invoice.approved_by)
          .single();
        approver = approverData;
      }

      let rejecter = null;
      if (invoice.rejected_by) {
        const { data: rejecterData } = await supabase
          .from('users')
          .select('uid, full_name, email, role')
          .eq('uid', invoice.rejected_by)
          .single();
        rejecter = rejecterData;
      }

      return {
        ...invoice,
        clients: client || { id: '', name: 'غير معروف', business_name: '', phone: '' },
        users: creator || { id: '', full_name: 'غير معروف', email: '', role: '' },
        approver: approver || null,
        rejecter: rejecter || null
      };
    })
  );

  // Get approval stats
  const { data: stats } = await supabase
    .from('client_invoices')
    .select('approval_status');

  const approvalStats = {
    pending: stats?.filter(s => s.approval_status === 'pending_approval').length || 0,
    approved: stats?.filter(s => s.approval_status === 'approved').length || 0,
    rejected: stats?.filter(s => s.approval_status === 'rejected').length || 0,
    total: stats?.length || 0,
  };

  // Get financial summary (for Tab 3)
  const { data: financialSummary } = await supabase
    .from('financial_summary')
    .select('*')
    .single();

  // Get all expenses (for Tab 3)
  const { data: expenses } = await supabase
    .from('expenses_with_user')
    .select('*')
    .order('expense_date', { ascending: false });

  return (
    <FinancialSystemPage
      currentUser={user}
      clients={clients || []}
      allInvoices={invoicesWithCreator || []}
      approvalStats={approvalStats}
      financialSummary={financialSummary || {
        total_revenue_egp: 0,
        total_expenses_egp: 0,
        net_profit_egp: 0,
        total_approved_invoices: 0,
        total_expenses_count: 0
      }}
      expenses={expenses || []}
    />
  );
}
