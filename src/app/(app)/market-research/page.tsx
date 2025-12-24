
import { createServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { MarketResearchView } from '@/components/market-research/market-research-view';
import type { Client, User } from '@/lib/types';

export default async function MarketResearchPage() {
  const supabase = await createServerClient();

  const { data: { user: authUser } } = await supabase.auth.getUser();

  if (!authUser) {
    redirect('/login');
  }

  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('uid', authUser.id)
    .single();

  if (!user) {
    redirect('/login');
  }

  const { data: clients, error } = await supabase
    .from('clients')
    .select('id, name, market_research_files')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching clients for market research:', error);
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="أبحاث السوق"
        description="إدارة وتحليل ملفات أبحاث السوق لجميع العملاء"
      />
      <div className="flex-1 space-y-4 p-4 sm:p-6 lg:p-8">
        <MarketResearchView clients={clients || []} currentUser={user as User} />
      </div>
    </div>
  );
}
