import { Suspense } from 'react';
import { createServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { CreativeContentCalendar } from '@/components/creative/creative-content-calendar';
import { Skeleton } from '@/components/ui/skeleton';

export default async function CreativePage() {
  const supabase = await createServerClient();

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login');
  }

  // Get user role from users table
  const { data: userData } = await supabase
    .from('users')
    .select('role')
    .eq('uid', user.id)
    .single();

  // Check if user has permission to access creative section
  const userRole = userData?.role;
  const allowedRoles = ['admin', 'content', 'creative', 'designer'];

  if (!userRole || !allowedRoles.includes(userRole)) {
    redirect('/dashboard');
  }

  // Fetch all clients for the calendar
  const { data: clients } = await supabase
    .from('clients')
    .select('*')
    .order('created_at', { ascending: false });

  // Fetch all users for assignment
  const { data: users } = await supabase
    .from('users')
    .select('id, name, role, email')
    .eq('active', true)
    .order('name');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="القسم الإبداعي"
        description="إدارة منسق المحتوى والأفكار الإبداعية"
      />

      <Suspense fallback={<CalendarSkeleton />}>
        <CreativeContentCalendar
          clients={clients || []}
          users={users || []}
          currentUser={user}
        />
      </Suspense>
    </div>
  );
}

function CalendarSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-10 w-32" />
      </div>
      <Skeleton className="h-[600px] w-full" />
    </div>
  );
}
