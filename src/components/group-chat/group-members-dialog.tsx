"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Users, UserPlus, Crown, X } from "lucide-react";
import { toast } from "sonner";

interface Member {
  id: string;
  user_id: string;
  role: string;
  joined_at: string;
  user?: {
    email: string;
    user_metadata?: {
      full_name?: string;
    };
  };
}

interface GroupMembersDialogProps {
  groupId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GroupMembersDialog({ groupId, open, onOpenChange }: GroupMembersDialogProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchEmail, setSearchEmail] = useState("");
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    if (open) {
      loadMembers();
      loadUsers();
      getCurrentUserRole();
    }
  }, [open, groupId]);

  async function getCurrentUserRole() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setCurrentUserId(user.id);

    const { data } = await supabase
      .from('group_members')
      .select('role')
      .eq('group_id', groupId)
      .eq('user_id', user.id)
      .single();

    setCurrentUserRole(data?.role || null);
  }

  async function loadMembers() {
    try {
      // Get members without join
      const { data: membersData, error } = await supabase
        .from('group_members')
        .select('*')
        .eq('group_id', groupId)
        .order('joined_at', { ascending: true });

      if (error) throw error;

      // Get user details from users table
      if (membersData && membersData.length > 0) {
        const userIds = membersData.map(m => m.user_id);

        const { data: usersData } = await supabase
          .from('users')
          .select('uid, email, display_name')
          .in('uid', userIds);

        // Map users to members
        const membersWithUsers = membersData.map(member => ({
          ...member,
          user: usersData?.find(u => u.uid === member.user_id) ? {
            email: usersData.find(u => u.uid === member.user_id)?.email,
            user_metadata: {
              full_name: usersData.find(u => u.uid === member.user_id)?.display_name
            }
          } : undefined
        }));

        setMembers(membersWithUsers);
      } else {
        setMembers([]);
      }
    } catch (error) {
      console.error('Error loading members:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadUsers() {
    try {
      // Get all users from the database
      const { data, error } = await supabase
        .from('users')
        .select('uid, email, display_name');

      if (error) throw error;

      setAllUsers(data || []);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  }

  async function handleAddMember() {
    if (!searchEmail.trim()) {
      toast.error("الرجاء إدخال البريد الإلكتروني");
      return;
    }

    try {
      // Find user by email
      const user = allUsers.find(u => u.email.toLowerCase() === searchEmail.toLowerCase().trim());

      if (!user) {
        toast.error("لم يتم العثور على المستخدم");
        return;
      }

      // Check if already a member
      const isMember = members.some(m => m.user_id === user.uid);
      if (isMember) {
        toast.error("المستخدم عضو بالفعل في المجموعة");
        return;
      }

      // Add member
      const { error } = await supabase
        .from('group_members')
        .insert({
          group_id: groupId,
          user_id: user.uid,
          role: 'member'
        });

      if (error) throw error;

      toast.success("تم إضافة العضو بنجاح");
      setSearchEmail("");
      loadMembers();
    } catch (error: any) {
      console.error('Error adding member:', error);
      toast.error(error.message || "حدث خطأ أثناء إضافة العضو");
    }
  }

  async function handleRemoveMember(memberId: string, userId: string) {
    if (userId === currentUserId) {
      toast.error("لا يمكنك إزالة نفسك من المجموعة");
      return;
    }

    try {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('id', memberId);

      if (error) throw error;

      toast.success("تم إزالة العضو بنجاح");
      loadMembers();
    } catch (error: any) {
      console.error('Error removing member:', error);
      toast.error(error.message || "حدث خطأ أثناء إزالة العضو");
    }
  }

  const getUserName = (member: Member) => {
    if (!member.user) return "مستخدم";
    const metadata = member.user.user_metadata as any;
    return metadata?.full_name || member.user.email?.split('@')[0] || "مستخدم";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#111111] border-gray-800 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Users className="w-5 h-5" />
            أعضاء المجموعة ({members.length})
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Add Member Section (only for admins) */}
          {currentUserRole === 'admin' && (
            <div className="border-b border-gray-800 pb-4">
              <div className="flex gap-2">
                <Input
                  value={searchEmail}
                  onChange={(e) => setSearchEmail(e.target.value)}
                  placeholder="البريد الإلكتروني للعضو الجديد..."
                  className="bg-[#1a1a1a] border-gray-800 text-white"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleAddMember();
                    }
                  }}
                />
                <Button
                  onClick={handleAddMember}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  <UserPlus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Members List */}
          <div className="max-h-96 overflow-y-auto space-y-2">
            {loading ? (
              <div className="text-center text-gray-500 py-4">جاري التحميل...</div>
            ) : members.length === 0 ? (
              <div className="text-center text-gray-500 py-4">لا يوجد أعضاء</div>
            ) : (
              members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-[#1a1a1a] hover:bg-[#222222] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                      <span className="text-white font-semibold">
                        {getUserName(member).charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-medium">{getUserName(member)}</span>
                        {member.role === 'admin' && (
                          <Crown className="w-4 h-4 text-yellow-500" />
                        )}
                      </div>
                      <span className="text-xs text-gray-400">{member.user?.email}</span>
                    </div>
                  </div>

                  {currentUserRole === 'admin' && member.user_id !== currentUserId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveMember(member.id, member.user_id)}
                      className="text-red-400 hover:text-red-300 hover:bg-red-950/20"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
