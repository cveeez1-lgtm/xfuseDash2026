"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface CreateGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGroupCreated: (groupId: string) => void;
}

export function CreateGroupDialog({ open, onOpenChange, onGroupCreated }: CreateGroupDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  async function handleCreate() {
    if (!name.trim()) {
      toast.error("الرجاء إدخال اسم المجموعة");
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("يجب تسجيل الدخول");

      // Create group
      const { data: group, error: groupError } = await supabase
        .from('group_conversations')
        .insert({
          name: name.trim(),
          description: description.trim(),
          created_by: user.id
        })
        .select()
        .single();

      if (groupError) throw groupError;

      // Add creator as admin member
      const { error: memberError } = await supabase
        .from('group_members')
        .insert({
          group_id: group.id,
          user_id: user.id,
          role: 'admin'
        });

      if (memberError) throw memberError;

      toast.success("تم إنشاء المجموعة بنجاح");
      onGroupCreated(group.id);
      onOpenChange(false);
      setName("");
      setDescription("");
    } catch (error: any) {
      console.error('Error creating group:', error);
      toast.error(error.message || "حدث خطأ أثناء إنشاء المجموعة");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white dark:bg-[#111111] border-slate-300 dark:border-gray-800">
        <DialogHeader>
          <DialogTitle className="text-slate-900 dark:text-white">إنشاء مجموعة جديدة</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="name" className="text-slate-900 dark:text-white">اسم المجموعة</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="اسم المجموعة..."
              className="bg-slate-50 dark:bg-[#1a1a1a] border-slate-300 dark:border-gray-800 text-slate-900 dark:text-white"
              disabled={loading}
            />
          </div>

          <div>
            <Label htmlFor="description" className="text-slate-900 dark:text-white">الوصف (اختياري)</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="وصف المجموعة..."
              className="bg-slate-50 dark:bg-[#1a1a1a] border-slate-300 dark:border-gray-800 text-slate-900 dark:text-white min-h-[100px]"
              disabled={loading}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="border-slate-300 dark:border-gray-700 text-slate-700 dark:text-gray-300"
            >
              إلغاء
            </Button>
            <Button
              onClick={handleCreate}
              disabled={loading}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              {loading ? "جاري الإنشاء..." : "إنشاء"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
