'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  TrendingUp,
  DollarSign,
  Target,
  BarChart3,
  Plus,
  Eye,
  Pause,
  Play,
  Settings,
} from 'lucide-react';

export default function MediaBuyerPage() {
  const [activeTab, setActiveTab] = useState('overview');

  // Mock data - سيتم استبداله ببيانات حقيقية
  const campaigns = [
    {
      id: '1',
      name: 'حملة الخريف 2024',
      client: 'شركة XYZ',
      platform: 'Facebook',
      budget: 5000,
      spent: 3200,
      impressions: 125000,
      clicks: 2500,
      conversions: 150,
      status: 'active',
    },
    {
      id: '2',
      name: 'إطلاق منتج جديد',
      client: 'مؤسسة ABC',
      platform: 'Instagram',
      budget: 3000,
      spent: 2800,
      impressions: 85000,
      clicks: 1800,
      conversions: 95,
      status: 'active',
    },
    {
      id: '3',
      name: 'حملة الصيف 2024',
      client: 'شركة XYZ',
      platform: 'Google Ads',
      budget: 8000,
      spent: 8000,
      impressions: 200000,
      clicks: 4200,
      conversions: 280,
      status: 'completed',
    },
  ];

  const totalBudget = campaigns.reduce((sum, c) => sum + c.budget, 0);
  const totalSpent = campaigns.reduce((sum, c) => sum + c.spent, 0);
  const totalConversions = campaigns.reduce((sum, c) => sum + c.conversions, 0);
  const totalClicks = campaigns.reduce((sum, c) => sum + c.clicks, 0);
  const avgCTR = totalClicks > 0 ? ((totalClicks / campaigns.reduce((sum, c) => sum + c.impressions, 0)) * 100).toFixed(2) : 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="لوحة الميديا باير"
        description="إدارة ومراقبة الحملات الإعلانية"
      >
        <Button>
          <Plus className="ml-2 h-4 w-4" />
          إنشاء حملة جديدة
        </Button>
      </PageHeader>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي الميزانية</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalBudget.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              تم إنفاق ${totalSpent.toLocaleString()}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">التحويلات</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalConversions}</div>
            <p className="text-xs text-muted-foreground">من جميع الحملات</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">النقرات</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalClicks.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">إجمالي النقرات</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">معدل النقر (CTR)</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgCTR}%</div>
            <p className="text-xs text-muted-foreground">متوسط معدل النقر</p>
          </CardContent>
        </Card>
      </div>

      {/* Campaigns Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
          <TabsTrigger value="active">حملات نشطة</TabsTrigger>
          <TabsTrigger value="completed">حملات منتهية</TabsTrigger>
          <TabsTrigger value="analytics">التحليلات</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>جميع الحملات</CardTitle>
              <CardDescription>
                {campaigns.length} حملة إعلانية
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {campaigns.map((campaign) => (
                  <div
                    key={campaign.id}
                    className="flex items-center justify-between rounded-lg border p-4"
                  >
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold">{campaign.name}</h3>
                        <Badge
                          variant={
                            campaign.status === 'active'
                              ? 'default'
                              : campaign.status === 'completed'
                              ? 'secondary'
                              : 'outline'
                          }
                        >
                          {campaign.status === 'active'
                            ? 'نشطة'
                            : campaign.status === 'completed'
                            ? 'منتهية'
                            : 'متوقفة'}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{campaign.client}</span>
                        <span>•</span>
                        <span>{campaign.platform}</span>
                        <span>•</span>
                        <span>
                          ${campaign.spent.toLocaleString()} / $
                          {campaign.budget.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span>
                          <strong>{campaign.impressions.toLocaleString()}</strong>{' '}
                          ظهور
                        </span>
                        <span>
                          <strong>{campaign.clicks.toLocaleString()}</strong> نقرة
                        </span>
                        <span>
                          <strong>{campaign.conversions}</strong> تحويل
                        </span>
                        <span>
                          <strong>
                            {((campaign.clicks / campaign.impressions) * 100).toFixed(
                              2
                            )}
                            %
                          </strong>{' '}
                          CTR
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                      {campaign.status === 'active' ? (
                        <Button variant="outline" size="sm">
                          <Pause className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm">
                          <Play className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="outline" size="sm">
                        <Settings className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="active" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>الحملات النشطة</CardTitle>
              <CardDescription>
                {campaigns.filter((c) => c.status === 'active').length} حملة نشطة
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {campaigns
                  .filter((c) => c.status === 'active')
                  .map((campaign) => (
                    <div
                      key={campaign.id}
                      className="rounded-lg border p-4"
                    >
                      <h3 className="font-semibold">{campaign.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {campaign.client} - {campaign.platform}
                      </p>
                      <div className="mt-2">
                        <div className="mb-1 flex justify-between text-sm">
                          <span>تقدم الميزانية</span>
                          <span>
                            {((campaign.spent / campaign.budget) * 100).toFixed(0)}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full bg-primary"
                            style={{
                              width: `${(campaign.spent / campaign.budget) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="completed">
          <Card>
            <CardHeader>
              <CardTitle>الحملات المنتهية</CardTitle>
              <CardDescription>
                {campaigns.filter((c) => c.status === 'completed').length} حملة
                منتهية
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center text-muted-foreground py-10">
                سيتم عرض الحملات المنتهية هنا
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics">
          <Card>
            <CardHeader>
              <CardTitle>التحليلات والتقارير</CardTitle>
              <CardDescription>تحليلات مفصلة لأداء الحملات</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center text-muted-foreground py-10">
                سيتم إضافة الرسوم البيانية والتحليلات قريباً
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
