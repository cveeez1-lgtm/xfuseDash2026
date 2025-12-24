import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Clock, TrendingUp, Activity } from 'lucide-react';
import { createServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { PROFIT_SHARES } from '@/lib/types';
import type { User } from '@/lib/types';
import { PageHeader } from '@/components/layout/page-header';
import { DashboardCharts } from './dashboard-client';
import { DashboardHero } from '@/components/dashboard/dashboard-hero';
import { StatsGrid } from '@/components/dashboard/stats-grid';
import { ActivityMarquee } from '@/components/dashboard/activity-marquee';
import { UpcomingTasksWidget } from '@/components/dashboard/upcoming-tasks-widget';
import { RecentClientsWidget } from '@/components/dashboard/recent-clients-widget';
import { RecentActivityWidget } from '@/components/dashboard/recent-activity-widget';
import { TeamLeaderboardWidget } from '@/components/dashboard/team-leaderboard-widget';

type DashboardStats = {
  profitShare: string;
  todayClients?: number;
  activeClients?: number;
  underReview?: number;
  approved?: number;
  todayTasks?: number;
  myClients?: number;
  pendingTasks?: number;
  completedTasks?: number;
  totalTasks?: number;
  // Task system stats
  tasksTodo?: number;
  tasksInProgress?: number;
  tasksReview?: number;
  tasksCompleted?: number;
  tasksTotal?: number;
  myTasksTotal?: number;
  myTasksCompleted?: number;
  urgentTasks?: number;
};

async function getDashboardStats(userId: string, userRole: string): Promise<DashboardStats> {
  const supabase = await createServerClient();

  // Get today's date
  const today = new Date().toISOString().split('T')[0];

  // Common queries for all roles
  const { count: todayClientsCount } = await supabase
    .from('clients')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', today);

  const { count: activeClientsCount } = await supabase
    .from('clients')
    .select('*', { count: 'exact', head: true })
    .eq('transfer_status', 'active');

  const { count: underReviewCount } = await supabase
    .from('clients')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'under_review');

  // === Task System Stats ===
  // Get all tasks counts by status
  const { count: tasksTodoCount } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'todo');

  const { count: tasksInProgressCount } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'in_progress');

  const { count: tasksReviewCount } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'review');

  const { count: tasksCompletedCount } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'completed');

  // Get user's assigned tasks
  const { count: myTasksCount } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .eq('assigned_to', userId);

  const { count: myTasksCompletedCount } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .eq('assigned_to', userId)
    .eq('status', 'completed');

  // Urgent tasks (high priority + not completed)
  const { count: urgentTasksCount } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .eq('priority', 'high')
    .neq('status', 'completed');

  const taskStats = {
    tasksTodo: tasksTodoCount || 0,
    tasksInProgress: tasksInProgressCount || 0,
    tasksReview: tasksReviewCount || 0,
    tasksCompleted: tasksCompletedCount || 0,
    tasksTotal: (tasksTodoCount || 0) + (tasksInProgressCount || 0) + (tasksReviewCount || 0) + (tasksCompletedCount || 0),
    myTasksTotal: myTasksCount || 0,
    myTasksCompleted: myTasksCompletedCount || 0,
    urgentTasks: urgentTasksCount || 0,
  };

  // Role-based stats
  let roleSpecificStats: Partial<DashboardStats> = {};

  if (userRole === 'admin' || userRole === 'moderator' || userRole === 'team_leader') {
    // Admin/Moderator stats
    const { count: approvedCount } = await supabase
      .from('clients')
      .select('*', { count: 'exact', head: true })
      .eq('transfer_status', 'approved');

    roleSpecificStats = {
      todayClients: todayClientsCount || 0,
      activeClients: activeClientsCount || 0,
      underReview: underReviewCount || 0,
      approved: approvedCount || 0,
    };
  } else if (userRole === 'pr') {
    // PR stats - only assigned clients
    const { count: myClientsCount } = await supabase
      .from('clients')
      .select('*', { count: 'exact', head: true })
      .eq('assigned_to_pr', userId);

    const { count: approvedCount } = await supabase
      .from('clients')
      .select('*', { count: 'exact', head: true })
      .eq('assigned_to_pr', userId)
      .eq('transfer_status', 'approved');

    roleSpecificStats = {
      todayTasks: todayClientsCount || 0,
      myClients: myClientsCount || 0,
      approved: approvedCount || 0,
      underReview: underReviewCount || 0,
    };
  } else {
    // Creative/Content/Researcher stats
    const { data: clients } = await supabase
      .from('clients')
      .select('service_requests')
      .or(`writing_responsible.eq.${userId},assigned_creative.eq.${userId}`);

    const totalTasks = clients?.length || 0;

    // Count completed tasks (simplified - can be enhanced)
    const completedTasks = clients?.filter((c: any) => {
      if (userRole === 'creative' || userRole === 'designer') {
        return c.creative_status === 'completed';
      } else if (userRole === 'content') {
        return c.content_status === 'completed';
      } else if (userRole === 'market_researcher') {
        return c.research_status === 'completed';
      }
      return false;
    }).length || 0;

    roleSpecificStats = {
      pendingTasks: totalTasks - completedTasks,
      completedTasks: completedTasks,
      totalTasks: totalTasks,
      underReview: underReviewCount || 0,
    };
  }

  // Calculate profit share (simplified - based on approved clients)
  const { count: approvedClientsCount } = await supabase
    .from('clients')
    .select('*', { count: 'exact', head: true })
    .eq('transfer_status', 'approved');

  // Assuming average client value of 5000 EGP
  const averageClientValue = 5000;
  const totalRevenue = (approvedClientsCount || 0) * averageClientValue;
  const profitShare = totalRevenue * (PROFIT_SHARES[userRole as keyof typeof PROFIT_SHARES] || 0);

  return {
    ...roleSpecificStats,
    ...taskStats,
    profitShare: profitShare.toLocaleString('ar-EG'),
  };
}

async function getRecentClients(userRole: string, userId: string) {
  const supabase = await createServerClient();

  let query = supabase
    .from('clients')
    .select('id, name, phone, status, transfer_status, created_at, registered_by')
    .order('created_at', { ascending: false })
    .limit(5);

  // Filter based on role
  if (userRole === 'pr') {
    query = query.eq('assigned_to_pr', userId);
  }

  const { data } = await query;
  return data || [];
}

export default async function DashboardPage() {
  const supabase = await createServerClient();

  // Get authenticated user
  const { data: { user: authUser } } = await supabase.auth.getUser();

  if (!authUser) {
    redirect('/login');
  }

  // Get user details from users table
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('uid', authUser.id)
    .single();

  if (!user) {
    redirect('/login');
  }

  const stats = await getDashboardStats(user.id, user.role);
  const recentClients = await getRecentClients(user.role, user.id);

  // Define stats cards based on role
  const getStatsCards = () => {
    if (user.role === 'admin' || user.role === 'moderator' || user.role === 'team_leader') {
      return [
        { title: 'عملاء اليوم', value: stats.todayClients?.toString() || '0', icon: 'Users', color: 'text-sky-500' },
        { title: 'العملاء النشطون', value: stats.activeClients?.toString() || '0', icon: 'Activity', color: 'text-emerald-500' },
        { title: 'المهام النشطة', value: stats.tasksInProgress?.toString() || '0', icon: 'Clock', color: 'text-amber-500' },
        { title: 'حصة الأرباح', value: `${stats.profitShare} ج.م`, icon: 'DollarSign', color: 'text-rose-500' },
      ];
    } else if (user.role === 'pr') {
      return [
        { title: 'مهامي', value: stats.myTasksTotal?.toString() || '0', icon: 'Clock', color: 'text-sky-500' },
        { title: 'مهام مكتملة', value: stats.myTasksCompleted?.toString() || '0', icon: 'CheckCircle', color: 'text-emerald-500' },
        { title: 'عملائي', value: stats.myClients?.toString() || '0', icon: 'Users', color: 'text-purple-500' },
        { title: 'حصة الأرباح', value: `${stats.profitShare} ج.م`, icon: 'DollarSign', color: 'text-rose-500' },
      ];
    } else {
      // Creative/Content/Researcher
      return [
        { title: 'مهامي', value: stats.myTasksTotal?.toString() || '0', icon: 'Clock', color: 'text-amber-500' },
        { title: 'مهام مكتملة', value: stats.myTasksCompleted?.toString() || '0', icon: 'CheckCircle', color: 'text-emerald-500' },
        { title: 'مهام عاجلة', value: stats.urgentTasks?.toString() || '0', icon: 'Target', color: 'text-red-500' },
        { title: 'حصة الأرباح', value: `${stats.profitShare} ج.م`, icon: 'DollarSign', color: 'text-rose-500' },
      ];
    }
  };

  // Task Overview Cards (additional section for all users)
  const taskOverviewCards = [
    { title: 'قيد الانتظار', value: stats.tasksTodo?.toString() || '0', icon: 'Clock', color: 'text-gray-500' },
    { title: 'قيد التنفيذ', value: stats.tasksInProgress?.toString() || '0', icon: 'Activity', color: 'text-blue-500' },
    { title: 'قيد المراجعة', value: stats.tasksReview?.toString() || '0', icon: 'Target', color: 'text-yellow-500' },
    { title: 'مكتملة', value: stats.tasksCompleted?.toString() || '0', icon: 'CheckCircle', color: 'text-green-500' },
  ];

  const statsCards = getStatsCards();

  return (
    <div className="space-y-3 sm:space-y-4 md:space-y-5 lg:space-y-6 p-2 sm:p-3 md:p-4 lg:p-6 xl:p-8">
      <DashboardHero />
      <StatsGrid stats={statsCards} />
      
      {/* Task Overview Section */}
      {(user.role === 'admin' || user.role === 'moderator' || user.role === 'team_leader') && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground px-1">نظرة عامة على المهام</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {taskOverviewCards.map((stat) => (
              <Card key={stat.title} className="relative overflow-hidden border border-border/50 bg-card/50">
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">{stat.title}</p>
                      <p className="text-lg sm:text-xl font-semibold">{stat.value}</p>
                    </div>
                    <div className={`h-8 w-8 rounded-lg bg-muted flex items-center justify-center ${stat.color}`}>
                      {stat.icon === 'Clock' && <Clock className="h-4 w-4" />}
                      {stat.icon === 'Activity' && <Activity className="h-4 w-4" />}
                      {stat.icon === 'Target' && <TrendingUp className="h-4 w-4" />}
                      {stat.icon === 'CheckCircle' && <TrendingUp className="h-4 w-4" />}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
      
      <ActivityMarquee />
      
      {/* Dashboard Widgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <UpcomingTasksWidget />
        <RecentClientsWidget />
        <RecentActivityWidget />
      </div>
      
      {/* Team Leaderboard - Full Width */}
      {(user.role === 'admin' || user.role === 'moderator' || user.role === 'team_leader') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <TeamLeaderboardWidget />
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">أهداف الفريق</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>العملاء الجدد هذا الشهر</span>
                    <span className="font-medium">{stats.todayClients || 0}/30</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all" 
                      style={{ width: `${Math.min(((stats.todayClients || 0) / 30) * 100, 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>المهام المكتملة</span>
                    <span className="font-medium">{stats.tasksCompleted || 0}/{stats.tasksTotal || 0}</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div 
                      className="bg-green-600 h-2 rounded-full transition-all" 
                      style={{ width: stats.tasksTotal ? `${(stats.tasksCompleted! / stats.tasksTotal!) * 100}%` : '0%' }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>معدل الإنجاز</span>
                    <span className="font-medium">
                      {stats.tasksTotal ? Math.round((stats.tasksCompleted! / stats.tasksTotal!) * 100) : 0}%
                    </span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div 
                      className="bg-purple-600 h-2 rounded-full transition-all" 
                      style={{ width: stats.tasksTotal ? `${(stats.tasksCompleted! / stats.tasksTotal!) * 100}%` : '0%' }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Charts Section */}
      <div className="grid gap-3 sm:gap-4">
          <DashboardCharts />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-7">
          {/* Activity Overview */}
          <Card className="col-span-1 md:col-span-4">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">نشاط هذا الأسبوع</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 sm:space-y-4">
                {/* Progress Bars for Weekly Stats */}
                <div className="space-y-2.5 sm:space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                      <span className="text-xs sm:text-sm font-medium">العملاء الجدد</span>
                      <span className="text-xs sm:text-sm text-muted-foreground">15</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div className="bg-blue-600 h-2 rounded-full" style={{width: '75%'}}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                      <span className="text-xs sm:text-sm font-medium">المهام المكتملة</span>
                      <span className="text-xs sm:text-sm text-muted-foreground">28</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div className="bg-green-600 h-2 rounded-full" style={{width: '90%'}}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                      <span className="text-xs sm:text-sm font-medium">المواعيد</span>
                      <span className="text-xs sm:text-sm text-muted-foreground">12</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div className="bg-purple-600 h-2 rounded-full" style={{width: '60%'}}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                      <span className="text-xs sm:text-sm font-medium">المتابعات</span>
                      <span className="text-xs sm:text-sm text-muted-foreground">42</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div className="bg-orange-600 h-2 rounded-full" style={{width: '85%'}}></div>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="pt-3 sm:pt-4 border-t">
                  <h4 className="text-xs sm:text-sm font-semibold mb-2 sm:mb-3">إجراءات سريعة</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <a href="/clients" className="inline-flex items-center justify-center rounded-lg sm:rounded-md bg-primary px-3 py-2.5 sm:py-2 text-xs sm:text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors active:scale-95">
                      <Users className="ml-1.5 sm:ml-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      العملاء
                    </a>
                    <a href="/attendance" className="inline-flex items-center justify-center rounded-lg sm:rounded-md border border-input bg-background px-3 py-2.5 sm:py-2 text-xs sm:text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors active:scale-95">
                      <Clock className="ml-1.5 sm:ml-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      الحضور
                    </a>
                    <a href="/reports" className="inline-flex items-center justify-center rounded-lg sm:rounded-md border border-input bg-background px-3 py-2.5 sm:py-2 text-xs sm:text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors active:scale-95">
                      <TrendingUp className="ml-1.5 sm:ml-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      التقارير
                    </a>
                    <a href="/notifications" className="inline-flex items-center justify-center rounded-lg sm:rounded-md border border-input bg-background px-3 py-2.5 sm:py-2 text-xs sm:text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors active:scale-95">
                      <Activity className="ml-1.5 sm:ml-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      الإشعارات
                    </a>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Clients */}
          <Card className="col-span-1 md:col-span-3">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">
                {user.role === 'admin' || user.role === 'moderator' || user.role === 'team_leader'
                  ? 'العملاء الجدد'
                  : 'عملائي الأخيرة'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 sm:space-y-3">
                {recentClients.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-8 w-8 mx-auto mb-2 opacity-20" />
                    <p className="text-xs sm:text-sm">لا توجد عملاء بعد</p>
                  </div>
                ) : (
                  recentClients.map((client: any) => (
                    <div
                      key={client.id}
                      className="flex items-center justify-between p-2.5 sm:p-3 rounded-lg border hover:bg-accent/50 transition-colors active:scale-[0.98]"
                    >
                      <div className="space-y-0.5 sm:space-y-1 min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-medium truncate">{client.name}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground truncate">{client.phone}</p>
                      </div>
                      <div className="text-left ml-2 shrink-0">
                        <span
                          className={`inline-flex items-center rounded-full px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10px] sm:text-xs font-medium ${
                            client.transfer_status === 'approved'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                              : client.transfer_status === 'active'
                              ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400'
                              : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                          }`}
                        >
                          {client.transfer_status === 'approved' && 'معتمد'}
                          {client.transfer_status === 'active' && 'نشط'}
                          {client.transfer_status === 'bad_client' && 'عميل سيء'}
                          {client.transfer_status === 'converted' && 'محول'}
                          {!client.transfer_status && 'جديد'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
    </div>
  );
}
