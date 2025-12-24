'use client';

import { useState, useEffect } from 'react';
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
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  BarChart3,
  AlertTriangle,
  CheckCircle2,
  Settings,
  Calendar,
  Facebook,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ConnectFacebookDialog } from '@/components/ad-campaigns/connect-fb-dialog';

interface AdAccount {
  id: string;
  fb_account_id: string;
  fb_account_name: string;
  status: 'active' | 'disconnected' | 'expired';
}

interface CampaignMetric {
  id: string;
  name: string;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  ctr: number;
  cpc: number;
  status: 'ACTIVE' | 'PAUSED';
  performance: 'good' | 'poor' | 'average';
}

interface Recommendation {
  id: string;
  type: 'budget' | 'targeting' | 'creative' | 'bidding' | 'schedule';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  potential_impact: string;
}

export default function AdInsightsPage() {
  const [connectedAccounts, setConnectedAccounts] = useState<AdAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Mock data - سيتم استبداله ببيانات حقيقية من API
  const mockMetrics = {
    totalSpend: 5057.00,
    spendGrowth: -10.00,
    costPerResult: 24.54,
    costGrowth: -10.03,
    resultRate: 0.97,
    resultGrowth: 11.19,
    growthRate: 253.04,
    growthChange: 24.00,
  };

  const mockCampaigns: CampaignMetric[] = [
    {
      id: '1',
      name: 'حملة الخريف 2024',
      spend: 3200,
      impressions: 125000,
      clicks: 2500,
      conversions: 150,
      ctr: 2.0,
      cpc: 1.28,
      status: 'ACTIVE',
      performance: 'good',
    },
    {
      id: '2',
      name: 'إطلاق منتج جديد',
      spend: 1857,
      impressions: 85000,
      clicks: 1800,
      conversions: 95,
      ctr: 2.12,
      cpc: 1.03,
      status: 'ACTIVE',
      performance: 'average',
    },
  ];

  const mockRecommendations: Recommendation[] = [
    {
      id: '1',
      type: 'creative',
      severity: 'high',
      title: 'تحسين الصورة المشاركة بالإعلان والتغليف (الهوية)',
      description: 'قم بتحسين جودة الصور المستخدمة في الإعلانات لزيادة التفاعل',
      potential_impact: '+15% في معدل التفاعل',
    },
    {
      id: '2',
      type: 'targeting',
      severity: 'high',
      title: 'تحسين نسبة استراتيجية الظهور (الروابط / الظهور / وضوح الرسالة)',
      description: 'حسّن استهداف الجمهور لتحقيق نتائج أفضل',
      potential_impact: '+20% في معدل التحويل',
    },
  ];

  useEffect(() => {
    // Simulate loading
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  }, []);

  const MetricCard = ({
    title,
    value,
    change,
    subtitle,
    icon: Icon,
    positive = true,
  }: {
    title: string;
    value: string;
    change: string;
    subtitle: string;
    icon: any;
    positive?: boolean;
  }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <div className="flex items-center gap-1 text-xs">
          {positive ? (
            <TrendingUp className="h-3 w-3 text-green-500" />
          ) : (
            <TrendingDown className="h-3 w-3 text-red-500" />
          )}
          <span className={cn(positive ? 'text-green-600' : 'text-red-600')}>
            {change}
          </span>
          <span className="text-muted-foreground">{subtitle}</span>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        title="رؤى إعلانية"
        description="مراقبة وتحليل أداء الحملات الإعلانية"
      >
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Calendar className="ml-2 h-4 w-4" />
            آخر 7 أيام: 10 ديسمبر - 17 ديسمبر
          </Button>
          <Button variant="outline" size="sm">
            <Settings className="ml-2 h-4 w-4" />
            إدارة الحسابات
          </Button>
        </div>
      </PageHeader>

      {/* Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <MetricCard
          title="الإنفاق"
          value={`EE ${mockMetrics.totalSpend.toFixed(2)}`}
          change={`${mockMetrics.spendGrowth}%`}
          subtitle="مقارنة الفترة السابقة"
          icon={DollarSign}
          positive={mockMetrics.spendGrowth > 0}
        />
        <MetricCard
          title="التكلفة لكل نتيجة"
          value={`EE ${mockMetrics.costPerResult.toFixed(2)}`}
          change={`${mockMetrics.costGrowth}%`}
          subtitle="مقارنة الفترة السابقة"
          icon={Target}
          positive={mockMetrics.costGrowth < 0} // Lower cost is better
        />
        <MetricCard
          title="النتائج لكل ألف ظهور"
          value={`EE ${mockMetrics.resultRate.toFixed(2)}`}
          change={`${mockMetrics.resultGrowth}%`}
          subtitle="مقارنة الفترة السابقة"
          icon={BarChart3}
          positive={mockMetrics.resultGrowth > 0}
        />
        <MetricCard
          title="نسبة النمو الشهرية"
          value={`${mockMetrics.growthRate.toFixed(2)}%`}
          change={`${mockMetrics.growthChange}%`}
          subtitle="مقارنة الشهر السابق"
          icon={TrendingUp}
          positive={mockMetrics.growthChange > 0}
        />
      </div>

      {/* إعلانك في نظام الأكثر اشتغال */}
      <Card>
        <CardHeader>
          <CardTitle>إعلانك في نظام الأكثر اشتغال</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <p className="text-sm text-muted-foreground">نتيجة التحويل</p>
                <p className="text-xs text-muted-foreground mt-1">
                  غير متوفر
                </p>
              </div>
              <div className="text-2xl font-bold">EE 4,421.96</div>
            </div>
            <Button variant="outline" className="w-full">
              اعرض التفاصيل
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* الصحة السيئة */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              <CardTitle>الصحة السيئة</CardTitle>
            </div>
            <CardDescription>
              4 في مقابل المتوسط السابق
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="rounded-lg border p-3">
                <p className="text-sm">
                  مقاييس الأداء: مختلفات الدراسة الجديدة 54% على أفلاح من مرسات سابقاً (330 مقابل 330)
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-sm">
                  المتابعة التفاعلية (CPC): ترتفع 100 طريق، ومعها سعر 10.03% في معدل سعر التكلفة
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* التوصيات */}
        <Card>
          <CardHeader>
            <CardTitle>التوصيات</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {mockRecommendations.map((rec) => (
              <div
                key={rec.id}
                className="flex items-start gap-3 rounded-lg border p-4"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge
                      variant={
                        rec.severity === 'high' ? 'destructive' : 'secondary'
                      }
                    >
                      {rec.severity === 'high' ? 'قدر العسكري' : 'توصية'}
                    </Badge>
                  </div>
                  <h4 className="font-semibold text-sm mb-1">{rec.title}</h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    {rec.description}
                  </p>
                  <p className="text-xs font-medium text-green-600">
                    {rec.potential_impact}
                  </p>
                </div>
                <Button variant="outline" size="sm">
                  عرض التفاصيل
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Active Campaigns Performance */}
      <Card>
        <CardHeader>
          <CardTitle>أداء الحملات النشطة</CardTitle>
          <CardDescription>جميع الحملات النشطة حالياً</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {mockCampaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="flex items-center justify-between rounded-lg border p-4"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold">{campaign.name}</h3>
                    <Badge
                      variant={
                        campaign.status === 'ACTIVE' ? 'default' : 'secondary'
                      }
                    >
                      {campaign.status === 'ACTIVE' ? 'نشطة' : 'متوقفة'}
                    </Badge>
                    <Badge
                      variant={
                        campaign.performance === 'good'
                          ? 'default'
                          : campaign.performance === 'poor'
                          ? 'destructive'
                          : 'secondary'
                      }
                    >
                      {campaign.performance === 'good'
                        ? 'أداء جيد'
                        : campaign.performance === 'poor'
                        ? 'أداء ضعيف'
                        : 'أداء متوسط'}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-6 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">الإنفاق</p>
                      <p className="font-semibold">
                        ${campaign.spend.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">الظهور</p>
                      <p className="font-semibold">
                        {campaign.impressions.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">النقرات</p>
                      <p className="font-semibold">
                        {campaign.clicks.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">التحويلات</p>
                      <p className="font-semibold">{campaign.conversions}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">CTR</p>
                      <p className="font-semibold">{campaign.ctr}%</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">CPC</p>
                      <p className="font-semibold">${campaign.cpc}</p>
                    </div>
                  </div>
                </div>
                <Button variant="outline" size="sm">
                  عرض التفاصيل
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Connect Account CTA */}
      {connectedAccounts.length === 0 && !loading && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Facebook className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              قم بربط حسابك الإعلاني
            </h3>
            <p className="text-sm text-muted-foreground mb-4 text-center max-w-md">
              لعرض رؤى حملاتك الإعلانية، يرجى ربط حسابك الإعلاني على فيسبوك
            </p>
            <ConnectFacebookDialog />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
