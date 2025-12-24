"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Users } from "lucide-react";
import { cn } from "@/lib/utils";

interface Group {
  id: string;
  name: string;
  description: string;
  avatar_url: string | null;
  created_at: string;
  lastMessage?: {
    text: string;
    created_at: string;
  };
  unreadCount?: number;
}

interface GroupListProps {
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  refreshKey?: number;
}

export function GroupList({ selectedGroupId, onSelectGroup, refreshKey }: GroupListProps) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    loadGroups();

    // Subscribe to new groups
    const channel = supabase
      .channel('group-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'group_conversations'
        },
        () => {
          loadGroups();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshKey]);

  async function loadGroups() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get ALL groups (no filtering - الكل يشوف كل المجموعات)
      const { data: groupData, error: groupError } = await supabase
        .from('group_conversations')
        .select('*')
        .order('updated_at', { ascending: false });

      if (groupError) throw groupError;

      // Get last message for each group
      const groupsWithMessages = await Promise.all(
        (groupData || []).map(async (group) => {
          const { data: lastMessage } = await supabase
            .from('group_messages')
            .select('message_text, created_at')
            .eq('group_id', group.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

          return {
            ...group,
            lastMessage: lastMessage ? {
              text: lastMessage.message_text,
              created_at: lastMessage.created_at
            } : undefined
          };
        })
      );

      setGroups(groupsWithMessages);
    } catch (error) {
      console.error('Error loading groups:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-slate-600 dark:text-gray-500">جاري التحميل...</div>
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center text-slate-600 dark:text-gray-500">
          <Users className="w-12 h-12 mx-auto mb-2 text-slate-500 dark:text-gray-600" />
          <p>لا توجد مجموعات</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {groups.map((group) => (
        <button
          key={group.id}
          onClick={() => onSelectGroup(group.id)}
          className={cn(
            "w-full p-4 text-right border-b border-slate-200 dark:border-gray-800 hover:bg-slate-100 dark:hover:bg-gray-800/50 transition-colors",
            selectedGroupId === group.id && "bg-slate-200 dark:bg-gray-800"
          )}
        >
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-semibold text-slate-900 dark:text-white truncate">{group.name}</h3>
                {group.lastMessage && (
                  <span className="text-xs text-slate-500 dark:text-gray-500">
                    {new Date(group.lastMessage.created_at).toLocaleDateString('ar')}
                  </span>
                )}
              </div>
              {group.lastMessage && (
                <p className="text-sm text-slate-600 dark:text-gray-400 truncate">
                  {group.lastMessage.text}
                </p>
              )}
              {!group.lastMessage && group.description && (
                <p className="text-sm text-slate-500 dark:text-gray-500 truncate">
                  {group.description}
                </p>
              )}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
