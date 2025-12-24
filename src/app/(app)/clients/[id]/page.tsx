import { createServerClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { ClientDetailView } from '@/components/clients/details/client-detail-view';

interface ClientDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function ClientDetailPage({ params }: ClientDetailPageProps) {
  const { id } = await params;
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

  // Get client details with moderator and follow-up owner info
  const { data: client, error } = await supabase
    .from('clients')
    .select(`
      *,
      moderator:users!moderator_id(id, name, email, role),
      follow_up_owner:users!follow_up_owner_id(id, name, email, role)
    `)
    .eq('id', id)
    .single();

  if (error || !client) {
    notFound();
  }

  // Check permissions based on role
  const canView =
    user.role === 'admin' ||
    user.role === 'moderator' ||
    user.role === 'team_leader' ||
    client.registered_by === user.id ||
    client.assigned_to_pr === user.id ||
    client.writing_responsible === user.id ||
    client.assigned_creative === user.id ||
    client.media_buyer_id === user.id;

  if (!canView) {
    redirect('/clients');
  }

  return (
    <div className="flex flex-col h-full">
      <ClientDetailView client={client} currentUser={user} />
    </div>
  );
}
