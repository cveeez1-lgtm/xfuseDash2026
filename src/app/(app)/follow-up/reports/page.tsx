'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { FollowUpStats, TeamMemberStats, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, TrendingUp, Calendar, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

export default function FollowUpReportsPage() {
  const router = useRouter();
  const supabase = createBrowserClient();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<FollowUpStats | null>(null);
  const [teamStats, setTeamStats] = useState<TeamMemberStats[]>([]);

  useEffect(() => {
    checkAccess();
    fetchStats();
  }, []);

  const checkAccess = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('uid', user.id)
      .single();

    if (!userData || !['admin', 'moderator'].includes(userData.role)) {
      toast.error('ليس لديك صلاحية الوصول لهذا القسم');
      router.push('/follow-up');
      return;
    }
  };

  const fetchStats = async () => {
    setLoading(true);
    try {
      // Get overall stats
      const { data: statsData, error: statsError } = await supabase
        .rpc('get_follow_up_stats');

      if (statsError) throw statsError;
      if (statsData && statsData.length > 0) {
        setStats(statsData[0]);
      }

      // Get team member stats
      const { data: teamData, error: teamError } = await supabase
        .from('users')
        .select('id, name, role')
        .in('role', ['admin', 'moderator', 'pr'])
        .eq('active', true);

      if (teamError) throw teamError;

      // Fetch events for each team member
      const teamStatsPromises = (teamData || []).map(async (member) => {
        const { data: events } = await supabase
          .from('follow_up_events')
          .select('status, outcome, start_at')
          .eq('assigned_to_id', member.id);

        const totalEvents = events?.length || 0;
        const completedEvents = events?.filter(e => e.status === 'completed').length || 0;
        const pendingEvents = events?.filter(e => e.status === 'scheduled').length || 0;
        const overdueEvents = events?.filter(e => {
          return e.status === 'scheduled' && e.start_at && new Date(e.start_at) < new Date();
        }).length || 0;

        const wonDeals = events?.filter(e => e.outcome === 'closed_won').length || 0;
        const totalWithOutcome = events?.filter(e => e.outcome).length || 0;
        const conversionRate = totalWithOutcome > 0 ? (wonDeals / totalWithOutcome) * 100 : 0;

        return {
          user_id: member.id,
          user_name: member.name,
          total_events: totalEvents,
          completed_events: completedEvents,
          pending_events: pendingEvents,
          overdue_events: overdueEvents,
          conversion_rate: Math.round(conversionRate * 100) / 100,
        };
      });

      const teamStatsResults = await Promise.all(teamStatsPromises);
      setTeamStats(teamStatsResults);
    } catch (error) {
      console.error('Error fetching stats:', error);
      toast.error('حدث خطأ في تحميل الإحصائيات');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">تقارير المتابعة</h1>
          <p className="text-muted-foreground">نظرة عامة على أداء فريق المتابعة</p>
        </div>
        <Button variant="outline" onClick={() => router.push('/follow-up')}>
          <ArrowLeft className="h-4 w-4 ml-2" />
          العودة للكاليندر
        </Button>
      </div>

      {/* Overall Stats */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">إجمالي المواعيد</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_events}</div>
              <p className="text-xs text-muted-foreground">
                {stats.scheduled_events} مجدول
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">مواعيد مكتملة</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.completed_events}</div>
              <p className="text-xs text-muted-foreground">
                {stats.total_events > 0
                  ? Math.round((stats.completed_events / stats.total_events) * 100)
                  : 0}
                % من الإجمالي
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">مواعيد متأخرة</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.overdue_events}</div>
              <p className="text-xs text-muted-foreground">
                تحتاج متابعة فورية
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">معدل التحويل</CardTitle>
              <TrendingUp className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{stats.conversion_rate}%</div>
              <p className="text-xs text-muted-foreground">
                {stats.accepted_clients} عميل مقبول
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Client Status Breakdown */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle>توزيع العملاء حسب الحالة</CardTitle>
            <CardDescription>إحصائيات العملاء في كل مرحلة</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">عملاء جدد</span>
                  <span className="text-2xl font-bold text-blue-600">{stats.new_clients}</span>
                </div>
                <div className="h-2 bg-blue-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600"
                    style={{
                      width: `${stats.total_clients > 0 ? (stats.new_clients / stats.total_clients) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">عملاء مقبولين</span>
                  <span className="text-2xl font-bold text-green-600">{stats.accepted_clients}</span>
                </div>
                <div className="h-2 bg-green-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-600"
                    style={{
                      width: `${stats.total_clients > 0 ? (stats.accepted_clients / stats.total_clients) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">عملاء مرفوضين</span>
                  <span className="text-2xl font-bold text-red-600">{stats.rejected_clients}</span>
                </div>
                <div className="h-2 bg-red-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-red-600"
                    style={{
                      width: `${stats.total_clients > 0 ? (stats.rejected_clients / stats.total_clients) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">إجمالي العملاء</span>
                  <span className="text-2xl font-bold">{stats.total_clients}</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Team Performance */}
      <Card>
        <CardHeader>
          <CardTitle>أداء فريق المتابعة</CardTitle>
          <CardDescription>إحصائيات كل عضو في الفريق</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {teamStats.map((member) => (
              <div key={member.user_id} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">{member.user_name}</h3>
                  <span className="text-sm text-muted-foreground">
                    معدل التحويل: {member.conversion_rate}%
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground">إجمالي المواعيد</div>
                    <div className="text-lg font-semibold">{member.total_events}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">مكتملة</div>
                    <div className="text-lg font-semibold text-green-600">
                      {member.completed_events}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">قيد الانتظار</div>
                    <div className="text-lg font-semibold text-blue-600">
                      {member.pending_events}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">متأخرة</div>
                    <div className="text-lg font-semibold text-red-600">
                      {member.overdue_events}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
