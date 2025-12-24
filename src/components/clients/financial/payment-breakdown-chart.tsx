'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InvoiceItem, ServiceCategory } from '@/lib/types';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';

interface PaymentBreakdownChartProps {
  items: InvoiceItem[];
}

const CATEGORY_COLORS: Record<ServiceCategory, string> = {
  ads: '#ef4444',              // أحمر - إعلانات
  content: '#3b82f6',          // أزرق - محتوى
  design: '#8b5cf6',           // بنفسجي - تصميم
  social_media: '#10b981',     // أخضر - سوشيال ميديا
  strategy: '#f59e0b',         // برتقالي - استراتيجية
  video: '#ec4899',            // وردي - فيديو
  seo: '#06b6d4',              // سماوي - SEO
  email_marketing: '#6366f1',  // نيلي - إيميل
  consulting: '#14b8a6',       // تركواز - استشارات
  other: '#6b7280'             // رمادي - أخرى
};

const CATEGORY_NAMES: Record<ServiceCategory, string> = {
  ads: 'الإعلانات الممولة',
  content: 'كتابة المحتوى',
  design: 'التصميم',
  social_media: 'إدارة السوشيال ميديا',
  strategy: 'الاستراتيجية والبحث',
  video: 'إنتاج الفيديو',
  seo: 'تحسين محركات البحث',
  email_marketing: 'التسويق بالبريد',
  consulting: 'الاستشارات',
  other: 'خدمات أخرى'
};

export function PaymentBreakdownChart({ items }: PaymentBreakdownChartProps) {
  // تجميع البيانات حسب التصنيف
  const data = aggregateByCategory(items);

  if (data.length === 0) {
    return (
      <Card className="bg-white dark:bg-slate-900">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieChartIcon className="h-5 w-5" />
            توزيع المبالغ على الخدمات
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64 text-muted-foreground">
            لا توجد بيانات لعرضها
          </div>
        </CardContent>
      </Card>
    );
  }

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card className="bg-white dark:bg-slate-900">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieChartIcon className="h-5 w-5" />
          توزيع المبالغ على الخدمات
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Pie Chart */}
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={renderCustomLabel}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>

          {/* Legend with values */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {data.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm">{item.name}</span>
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold">
                    {formatCurrency(item.value)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {((item.value / total) * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Total */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border border-indigo-200 dark:border-indigo-800">
            <span className="font-semibold">الإجمالي</span>
            <span className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
              {formatCurrency(total)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Helper Functions
function aggregateByCategory(items: InvoiceItem[]) {
  const categoryMap = new Map<ServiceCategory, number>();

  items.forEach(item => {
    const current = categoryMap.get(item.category) || 0;
    categoryMap.set(item.category, current + item.total_price);
  });

  return Array.from(categoryMap.entries())
    .map(([category, value]) => ({
      name: CATEGORY_NAMES[category],
      value: value,
      color: CATEGORY_COLORS[category],
      category: category
    }))
    .filter(item => item.value > 0)
    .sort((a, b) => b.value - a.value);
}

function renderCustomLabel({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent
}: any) {
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  if (percent < 0.05) return null; // Hide labels for small slices

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central"
      className="text-xs font-bold"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

function CustomTooltip({ active, payload }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-slate-800 p-3 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700">
        <p className="font-semibold text-sm">{payload[0].name}</p>
        <p className="text-lg font-bold" style={{ color: payload[0].payload.color }}>
          {formatCurrency(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
}
