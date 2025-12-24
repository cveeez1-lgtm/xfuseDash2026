import { createServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { FinancialDashboard } from '@/components/financial/financial-dashboard';

export default async function FinancialPage() {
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

  // Get all clients for dropdown
  const { data: clients } = await supabase
    .from('clients')
    .select('id, name, business_name')
    .order('name');

  return (
    <div className="flex flex-col h-full">
      <FinancialDashboard
        currentUser={user}
        clients={clients || []}
      />
    </div>
  );
}
