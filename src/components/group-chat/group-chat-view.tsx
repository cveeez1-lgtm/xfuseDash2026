"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { GroupMessageList } from "./group-message-list";
import { GroupMessageInput } from "./group-message-input";
import { GroupMembersDialog } from "./group-members-dialog";
import { Button } from "@/components/ui/button";
import { Users, Settings } from "lucide-react";

interface GroupChatViewProps {
  groupId: string;
}

interface GroupInfo {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  memberCount: number;
}

export function GroupChatView({ groupId }: GroupChatViewProps) {
  const [groupInfo, setGroupInfo] = useState<GroupInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshMessagesKey, setRefreshMessagesKey] = useState(0);
  const [showMembersDialog, setShowMembersDialog] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    loadGroupInfo();
  }, [groupId]);

  async function loadGroupInfo() {
    try {
      // Get group details
      const { data: group, error: groupError } = await supabase
        .from('group_conversations')
        .select('*')
        .eq('id', groupId)
        .single();

      if (groupError) throw groupError;

      // Get member count
      const { count, error: countError } = await supabase
        .from('group_members')
        .select('*', { count: 'exact', head: true })
        .eq('group_id', groupId);

      if (countError) throw countError;

      setGroupInfo({
        ...group,
        memberCount: count || 0
      });
    } catch (error) {
      console.error('Error loading group info:', error);
    } finally {
      setLoading(false);
    }
  }

  const handleMessageSent = () => {
    setRefreshMessagesKey(prev => prev + 1);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-slate-600 dark:text-gray-500">جاري التحميل...</div>
      </div>
    );
  }

  if (!groupInfo) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-slate-600 dark:text-gray-500">لم يتم العثور على المجموعة</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0a0a0a]">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-gray-800 p-4 bg-white dark:bg-[#111111]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{groupInfo.name}</h2>
              <p className="text-sm text-slate-600 dark:text-gray-400">
                {groupInfo.memberCount} {groupInfo.memberCount === 1 ? 'عضو' : 'أعضاء'}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowMembersDialog(true)}
            className="border-slate-300 dark:border-gray-700 text-slate-700 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-800"
          >
            <Users className="w-4 h-4 ml-2" />
            الأعضاء
          </Button>
        </div>
        {groupInfo.description && (
          <p className="text-sm text-slate-600 dark:text-gray-400 mt-2">{groupInfo.description}</p>
        )}
      </div>

      {/* Messages */}
      <GroupMessageList groupId={groupId} refreshKey={refreshMessagesKey} />

      {/* Input */}
      <GroupMessageInput groupId={groupId} onMessageSent={handleMessageSent} />

      {/* Members Dialog */}
      <GroupMembersDialog
        groupId={groupId}
        open={showMembersDialog}
        onOpenChange={setShowMembersDialog}
      />
    </div>
  );
}
