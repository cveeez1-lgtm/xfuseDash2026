
import { getClients } from './actions';
import { columns } from './components/columns';
import { DataTable } from './components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { AddClientDialog } from '@/components/clients/add-client-dialog-updated';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, UserCheck, UserPlus } from 'lucide-react';
import type { Client } from '@/lib/types';

export default async function ClientsPage() {
  const clients: Client[] = await getClients();

  const totalClients = clients.length;
  const activeClients = clients.filter(c => c.transfer_status === 'active').length;
  const newClients = clients.filter(c => {
    const registeredDate = new Date(c.registered_at);
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    return registeredDate > oneMonthAgo;
  }).length;

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="العملاء"
        description="إدارة جميع عملاء الشركة"
      />
      <div className="flex-1 space-y-3 sm:space-y-4 md:space-y-6 p-3 sm:p-4 md:p-6 lg:p-8">
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">إجمالي العملاء</CardTitle>
              <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">{totalClients}</div>
              <p className="text-[10px] sm:text-xs text-muted-foreground">عميل مسجل في النظام</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">العملاء النشطون</CardTitle>
              <UserCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-emerald-600">{activeClients}</div>
              <p className="text-[10px] sm:text-xs text-muted-foreground">عميل لديه خدمات نشطة</p>
            </CardContent>
          </Card>
          <Card className="sm:col-span-2 md:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">عملاء جدد (آخر 30 يوم)</CardTitle>
              <UserPlus className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-blue-600">{newClients}</div>
              <p className="text-[10px] sm:text-xs text-muted-foreground">عميل جديد هذا الشهر</p>
            </CardContent>
          </Card>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>قائمة العملاء</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              تصفح وابحث في قائمة العملاء الخاصة بك.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable columns={columns} data={clients} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
