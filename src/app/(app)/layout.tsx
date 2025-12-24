import { AppSidebar } from '@/components/layout/app-sidebar';
import { createServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { Toaster } from 'sonner';
import { Providers } from '@/components/providers';
import { QuickTips } from '@/components/ui/quick-tips';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return redirect('/login');
  }

  return (
    <Providers>
      <SidebarProvider defaultOpen={false}>
        <AppSidebar user={user} />
        <SidebarInset className="flex flex-col min-h-screen">
          <div className="flex-1 flex flex-col overflow-hidden">
            {children}
          </div>
        </SidebarInset>
        <Toaster position="top-center" richColors closeButton />
        <QuickTips />
      </SidebarProvider>
    </Providers>
  );
}
