'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { Client } from '@/lib/types';
import { CheckCircle2, Circle, FileText } from 'lucide-react';

interface ClientCompletionChecklistProps {
  client: Client;
  onCompleteData: () => void;
}

interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  category: 'basic' | 'important';
}

export function ClientCompletionChecklist({
  client,
  onCompleteData,
}: ClientCompletionChecklistProps) {
  const getChecklistItems = (): ChecklistItem[] => {
    const items: ChecklistItem[] = [];

    // البيانات الأساسية
    items.push({
      id: 'name',
      label: 'الاسم الكامل',
      completed: !!client.name,
      category: 'basic',
    });
    items.push({
      id: 'phone',
      label: 'رقم الهاتف',
      completed: !!client.phone,
      category: 'basic',
    });
    items.push({
      id: 'business_name',
      label: 'اسم النشاط',
      completed: !!client.business_name,
      category: 'basic',
    });
    items.push({
      id: 'business_field',
      label: 'مجال النشاط',
      completed: !!client.business_field,
      category: 'basic',
    });

    // البيانات المهمة
    const data = client.important_data;

    items.push({
      id: 'email',
      label: 'البريد الإلكتروني',
      completed: !!data?.email,
      category: 'important',
    });
    items.push({
      id: 'address',
      label: 'العنوان',
      completed: !!data?.branch_address,
      category: 'important',
    });
    items.push({
      id: 'website',
      label: 'الموقع الإلكتروني',
      completed: !!data?.website_url,
      category: 'important',
    });
    items.push({
      id: 'business_description',
      label: 'وصف النشاط',
      completed: !!data?.business_description,
      category: 'important',
    });
    items.push({
      id: 'marketing_goals',
      label: 'أهداف التسويق',
      completed: !!data?.marketing_goal,
      category: 'important',
    });
    items.push({
      id: 'target_audience',
      label: 'الجمهور المستهدف',
      completed: !!data?.customer_types,
      category: 'important',
    });

    return items;
  };

  const items = getChecklistItems();
  const completedCount = items.filter((item) => item.completed).length;
  const totalCount = items.length;
  const completionPercentage = Math.round((completedCount / totalCount) * 100);

  const basicItems = items.filter((item) => item.category === 'basic');
  const importantItems = items.filter((item) => item.category === 'important');

  const allBasicCompleted = basicItems.every((item) => item.completed);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">اكتمال البيانات</CardTitle>
            <CardDescription>
              {completedCount} من {totalCount} حقل مكتمل
            </CardDescription>
          </div>
          <div className="text-2xl font-bold text-primary">
            {completionPercentage}%
          </div>
        </div>
        <Progress value={completionPercentage} className="mt-2" />
      </CardHeader>
      <CardContent className="space-y-4">
        {/* البيانات الأساسية */}
        <div>
          <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
            البيانات الأساسية
            {allBasicCompleted && (
              <CheckCircle2 className="h-4 w-4 text-green-600" />
            )}
          </h4>
          <div className="space-y-2">
            {basicItems.map((item) => (
              <div key={item.id} className="flex items-center gap-2 text-sm">
                {item.completed ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground" />
                )}
                <span className={item.completed ? 'text-muted-foreground' : ''}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* البيانات المهمة */}
        <div>
          <h4 className="text-sm font-semibold mb-2">البيانات التفصيلية</h4>
          <div className="space-y-2">
            {importantItems.map((item) => (
              <div key={item.id} className="flex items-center gap-2 text-sm">
                {item.completed ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground" />
                )}
                <span className={item.completed ? 'text-muted-foreground' : ''}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* زر إكمال البيانات */}
        {completionPercentage < 100 && (
          <Button onClick={onCompleteData} className="w-full" variant="default">
            <FileText className="ml-2 h-4 w-4" />
            إكمال البيانات الناقصة
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
