'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RevenueChart } from '@/components/charts/revenue-chart';
import { ClientsChart } from '@/components/charts/clients-chart';
import { PerformanceChart } from '@/components/charts/performance-chart';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart3, LineChart, TrendingUp } from 'lucide-react';

// Generate sample data for charts
function generateRevenueData() {
  const data = [];
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو'];

  for (let i = 0; i < 6; i++) {
    data.push({
      date: months[i],
      revenue: Math.floor(Math.random() * 50000) + 30000,
      expenses: Math.floor(Math.random() * 30000) + 15000,
    });
  }

  return data;
}

function generateClientsData() {
  const data = [];
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو'];

  for (let i = 0; i < 6; i++) {
    const clients = Math.floor(Math.random() * 30) + 10;
    data.push({
      name: months[i],
      clients,
      active: Math.floor(clients * 0.7) + 2,
    });
  }

  return data;
}

function generatePerformanceData() {
  const data = [];
  const days = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

  for (let i = 0; i < 7; i++) {
    const tasks = Math.floor(Math.random() * 20) + 10;
    data.push({
      date: days[i],
      tasks,
      completed: Math.floor(tasks * 0.8) + 2,
    });
  }

  return data;
}

export function DashboardCharts() {
  const revenueData = generateRevenueData();
  const clientsData = generateClientsData();
  const performanceData = generatePerformanceData();

  return (
    <Card className="col-span-full">
      <CardHeader>
        <CardTitle>التحليلات والإحصائيات</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="revenue" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="revenue">
              <TrendingUp className="ml-2 h-4 w-4" />
              الإيرادات والمصروفات
            </TabsTrigger>
            <TabsTrigger value="clients">
              <BarChart3 className="ml-2 h-4 w-4" />
              العملاء
            </TabsTrigger>
            <TabsTrigger value="performance">
              <LineChart className="ml-2 h-4 w-4" />
              الأداء
            </TabsTrigger>
          </TabsList>

          <TabsContent value="revenue" className="mt-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">الإيرادات والمصروفات</h3>
                  <p className="text-sm text-muted-foreground">
                    مقارنة الإيرادات والمصروفات خلال الأشهر الستة الأخيرة
                  </p>
                </div>
              </div>
              <RevenueChart data={revenueData} />
            </div>
          </TabsContent>

          <TabsContent value="clients" className="mt-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">إحصائيات العملاء</h3>
                  <p className="text-sm text-muted-foreground">
                    إجمالي العملاء والعملاء النشطون خلال الأشهر الستة الأخيرة
                  </p>
                </div>
              </div>
              <ClientsChart data={clientsData} />
            </div>
          </TabsContent>

          <TabsContent value="performance" className="mt-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">أداء الفريق</h3>
                  <p className="text-sm text-muted-foreground">
                    المهام المسندة والمهام المكتملة خلال الأسبوع الأخير
                  </p>
                </div>
              </div>
              <PerformanceChart data={performanceData} />
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
