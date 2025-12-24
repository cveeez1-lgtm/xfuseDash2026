'use client';

import { Client, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Plus } from 'lucide-react';

interface ContentSectionProps {
  client: Client;
  currentUser: User;
}

export function ContentSection({ client, currentUser }: ContentSectionProps) {
  const canEdit =
    currentUser.role === 'admin' ||
    currentUser.role === 'moderator' ||
    currentUser.role === 'content' ||
    client.writing_responsible === currentUser.id;

  const tasks = client.content_tasks || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>قسم المحتوى</CardTitle>
        <CardDescription>مهام كتابة المحتوى</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {canEdit && (
          <Button>
            <Plus className="ml-2 h-4 w-4" />
            إضافة مهمة
          </Button>
        )}

        {tasks.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-8 w-8 mx-auto mb-2 opacity-20" />
            <p className="text-sm">لا توجد مهام بعد</p>
          </div>
        ) : (
          <div className="space-y-2">
            {tasks.map((task: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded">
                <div>
                  <p className="font-medium">{task.title}</p>
                  <p className="text-sm text-muted-foreground">
                    موعد التسليم: {new Date(task.dueDate).toLocaleDateString('ar-EG')}
                  </p>
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded ${
                    task.status === 'completed'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {task.status === 'completed' ? 'مكتمل' : 'قيد العمل'}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
