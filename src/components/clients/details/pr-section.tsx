'use client';

import { useState } from 'react';
import { Client, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ActivityTimeline } from './activity-timeline';
import { AddInteractionForm } from './add-interaction-form';
import { Calendar, Clock, AlertCircle } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';

interface PRSectionProps {
  client: Client;
  currentUser: User;
}

export function PRSection({ client, currentUser }: PRSectionProps) {
  const canEdit =
    currentUser.role === 'admin' ||
    currentUser.role === 'moderator' ||
    currentUser.role === 'team_leader' ||
    currentUser.role === 'pr';

  const activityLog = client.activity_log || [];
  const nextFollowUpDate = client.next_follow_up_date;
  const lastFollowUpAt = client.last_follow_up_at;

  // حساب إذا كان موعد المتابعة القادم قد فات
  const isOverdue =
    nextFollowUpDate && new Date(nextFollowUpDate) < new Date();

  return (
    <div className="space-y-6">
      {/* بطاقة معلومات المتابعة */}
      <Card>
        <CardHeader>
          <CardTitle>معلومات المتابعة</CardTitle>
          <CardDescription>تفاصيل آخر وأقرب موعد متابعة مع العميل</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* آخر متابعة */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>آخر متابعة</span>
              </div>
              {lastFollowUpAt ? (
                <p className="text-base font-medium">
                  {format(parseISO(lastFollowUpAt), 'PPp', { locale: ar })}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">لم يتم التسجيل بعد</p>
              )}
            </div>

            {/* المتابعة القادمة */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>المتابعة القادمة</span>
              </div>
              {nextFollowUpDate ? (
                <div className="flex items-center gap-2">
                  <p className="text-base font-medium">
                    {format(parseISO(nextFollowUpDate), 'PPp', { locale: ar })}
                  </p>
                  {isOverdue && (
                    <Badge variant="destructive" className="gap-1">
                      <AlertCircle className="h-3 w-3" />
                      متأخر
                    </Badge>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">لم يتم تحديد موعد</p>
              )}
            </div>
          </div>

          {/* معلومات إضافية */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{activityLog.length}</p>
              <p className="text-xs text-muted-foreground">إجمالي التفاعلات</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">
                {activityLog.filter((log) => log.action === 'client_interaction').length}
              </p>
              <p className="text-xs text-muted-foreground">تفاعلات مباشرة</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-600">
                {
                  activityLog.filter((log) => log.action === 'lifecycle_stage_changed')
                    .length
                }
              </p>
              <p className="text-xs text-muted-foreground">تغييرات المرحلة</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* نموذج إضافة تفاعل جديد */}
      {canEdit && (
        <AddInteractionForm
          clientId={client.id}
          currentActivityLog={activityLog}
          currentUserId={currentUser.id}
          currentUserName={currentUser.name}
        />
      )}

      {/* Timeline التفاعلات */}
      <Card>
        <CardHeader>
          <CardTitle>سجل التفاعلات والأحداث</CardTitle>
          <CardDescription>
            جميع التفاعلات مع العميل والأحداث المهمة مرتبة حسب التاريخ
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ActivityTimeline activityLog={activityLog} />
        </CardContent>
      </Card>
    </div>
  );
}
