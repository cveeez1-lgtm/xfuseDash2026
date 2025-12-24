'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Trophy,
  Medal,
  Target,
  TrendingUp,
  Loader2,
} from 'lucide-react';

interface TeamMember {
  id: string;
  name: string;
  photo_url?: string;
  role: string;
  tasksCompleted: number;
  tasksTotal: number;
  completionRate: number;
}

export function TeamLeaderboardWidget() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTeamStats = async () => {
      const supabase = createBrowserClient();

      // Get all users
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('id, name, photo_url, role')
        .neq('role', 'admin');

      if (usersError) {
        console.error('Error fetching users:', usersError);
        setLoading(false);
        return;
      }

      // Get tasks for each user
      const membersWithStats: TeamMember[] = [];

      for (const user of users || []) {
        const { count: totalCount } = await supabase
          .from('tasks')
          .select('*', { count: 'exact', head: true })
          .eq('assigned_to', user.id);

        const { count: completedCount } = await supabase
          .from('tasks')
          .select('*', { count: 'exact', head: true })
          .eq('assigned_to', user.id)
          .eq('status', 'completed');

        const total = totalCount || 0;
        const completed = completedCount || 0;

        if (total > 0) {
          membersWithStats.push({
            id: user.id,
            name: user.name,
            photo_url: user.photo_url,
            role: user.role,
            tasksCompleted: completed,
            tasksTotal: total,
            completionRate: Math.round((completed / total) * 100),
          });
        }
      }

      // Sort by completion rate
      membersWithStats.sort((a, b) => b.completionRate - a.completionRate);

      setMembers(membersWithStats.slice(0, 5));
      setLoading(false);
    };

    fetchTeamStats();
  }, []);

  const getInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length > 1) {
      return `${parts[0][0]}${parts[1][0]}`;
    }
    return name.substring(0, 2);
  };

  const getRankIcon = (index: number) => {
    if (index === 0) return <Trophy className="h-5 w-5 text-yellow-500" />;
    if (index === 1) return <Medal className="h-5 w-5 text-gray-400" />;
    if (index === 2) return <Medal className="h-5 w-5 text-amber-600" />;
    return <span className="text-sm font-bold text-muted-foreground">{index + 1}</span>;
  };

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: 'مسؤول',
      moderator: 'مشرف',
      team_leader: 'قائد فريق',
      pr: 'علاقات عامة',
      creative: 'كرييتف',
      content: 'محتوى',
      designer: 'مصمم',
      market_researcher: 'باحث سوق',
    };
    return labels[role] || role;
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-base sm:text-lg flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          لوحة المتصدرين
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : members.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <TrendingUp className="h-10 w-10 text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">
              لا توجد بيانات كافية
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {members.map((member, index) => (
              <div 
                key={member.id} 
                className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                  index === 0 ? 'bg-yellow-50 dark:bg-yellow-900/20' : 'hover:bg-muted/50'
                }`}
              >
                <div className="w-6 flex justify-center shrink-0">
                  {getRankIcon(index)}
                </div>
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarImage src={member.photo_url} />
                  <AvatarFallback className="text-xs">
                    {getInitials(member.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{member.name}</p>
                      <p className="text-[10px] text-muted-foreground">{getRoleLabel(member.role)}</p>
                    </div>
                    <div className="text-left shrink-0">
                      <p className="text-sm font-bold text-primary">{member.completionRate}%</p>
                      <p className="text-[10px] text-muted-foreground">
                        {member.tasksCompleted}/{member.tasksTotal}
                      </p>
                    </div>
                  </div>
                  <Progress 
                    value={member.completionRate} 
                    className="h-1.5 mt-2"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
