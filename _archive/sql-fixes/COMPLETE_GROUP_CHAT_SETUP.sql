-- Complete Group Chat Setup - النظام الكامل
-- 1. الكل يشوف كل المجموعات
-- 2. الكل يقدر يبعت ويقرأ في كل المجموعات
-- 3. كل المستخدمين يتم إضافتهم تلقائياً لأي مجموعة جديدة

-- ==========================================
-- PART 1: Drop Existing Policies
-- ==========================================

DROP POLICY IF EXISTS "Users can view groups they are members of" ON public.group_conversations;
DROP POLICY IF EXISTS "Users can create groups" ON public.group_conversations;
DROP POLICY IF EXISTS "Group admins can update groups" ON public.group_conversations;
DROP POLICY IF EXISTS "Group admins can delete groups" ON public.group_conversations;
DROP POLICY IF EXISTS "Everyone can view all groups" ON public.group_conversations;
DROP POLICY IF EXISTS "Everyone can create groups" ON public.group_conversations;
DROP POLICY IF EXISTS "Everyone can update groups" ON public.group_conversations;
DROP POLICY IF EXISTS "Everyone can delete groups" ON public.group_conversations;

DROP POLICY IF EXISTS "Users can view members of their groups" ON public.group_members;
DROP POLICY IF EXISTS "Group admins can add members" ON public.group_members;
DROP POLICY IF EXISTS "Group admins can remove members" ON public.group_members;
DROP POLICY IF EXISTS "Everyone can view all members" ON public.group_members;
DROP POLICY IF EXISTS "Everyone can add members" ON public.group_members;
DROP POLICY IF EXISTS "Everyone can update members" ON public.group_members;
DROP POLICY IF EXISTS "Everyone can remove members" ON public.group_members;

DROP POLICY IF EXISTS "Group members can view messages" ON public.group_messages;
DROP POLICY IF EXISTS "Group members can send messages" ON public.group_messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON public.group_messages;
DROP POLICY IF EXISTS "Users can delete their own messages" ON public.group_messages;
DROP POLICY IF EXISTS "Everyone can view all messages" ON public.group_messages;
DROP POLICY IF EXISTS "Everyone can send messages" ON public.group_messages;
DROP POLICY IF EXISTS "Everyone can update messages" ON public.group_messages;
DROP POLICY IF EXISTS "Everyone can delete messages" ON public.group_messages;

DROP POLICY IF EXISTS "Group members can upload media" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view group chat media" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own media" ON storage.objects;
DROP POLICY IF EXISTS "Everyone can upload media" ON storage.objects;
DROP POLICY IF EXISTS "Everyone can view media" ON storage.objects;
DROP POLICY IF EXISTS "Everyone can update media" ON storage.objects;
DROP POLICY IF EXISTS "Everyone can delete media" ON storage.objects;

-- ==========================================
-- PART 2: Create Tables
-- ==========================================

CREATE TABLE IF NOT EXISTS public.group_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    avatar_url TEXT,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.group_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.group_conversations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(group_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.group_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.group_conversations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    message_text TEXT,
    message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'audio', 'file')),
    media_url TEXT,
    media_type TEXT,
    media_size INTEGER,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==========================================
-- PART 3: Create Indexes
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON public.group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_group_id ON public.group_messages(group_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_created_at ON public.group_messages(created_at DESC);

-- ==========================================
-- PART 4: Enable RLS
-- ==========================================

ALTER TABLE public.group_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_messages ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- PART 5: Open Policies (Everyone Can Do Everything)
-- ==========================================

-- group_conversations
CREATE POLICY "Everyone can view all groups"
    ON public.group_conversations FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Everyone can create groups"
    ON public.group_conversations FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Everyone can update groups"
    ON public.group_conversations FOR UPDATE
    TO authenticated
    USING (true);

CREATE POLICY "Everyone can delete groups"
    ON public.group_conversations FOR DELETE
    TO authenticated
    USING (true);

-- group_members
CREATE POLICY "Everyone can view all members"
    ON public.group_members FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Everyone can add members"
    ON public.group_members FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Everyone can update members"
    ON public.group_members FOR UPDATE
    TO authenticated
    USING (true);

CREATE POLICY "Everyone can remove members"
    ON public.group_members FOR DELETE
    TO authenticated
    USING (true);

-- group_messages
CREATE POLICY "Everyone can view all messages"
    ON public.group_messages FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Everyone can send messages"
    ON public.group_messages FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "Everyone can update messages"
    ON public.group_messages FOR UPDATE
    TO authenticated
    USING (true);

CREATE POLICY "Everyone can delete messages"
    ON public.group_messages FOR DELETE
    TO authenticated
    USING (true);

-- ==========================================
-- PART 6: Functions and Triggers
-- ==========================================

-- Function to update updated_at
CREATE OR REPLACE FUNCTION update_group_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop old triggers
DROP TRIGGER IF EXISTS update_group_conversations_updated_at ON public.group_conversations;
DROP TRIGGER IF EXISTS update_group_messages_updated_at ON public.group_messages;

-- Create triggers
CREATE TRIGGER update_group_conversations_updated_at
    BEFORE UPDATE ON public.group_conversations
    FOR EACH ROW
    EXECUTE FUNCTION update_group_updated_at();

CREATE TRIGGER update_group_messages_updated_at
    BEFORE UPDATE ON public.group_messages
    FOR EACH ROW
    EXECUTE FUNCTION update_group_updated_at();

-- ==========================================
-- PART 7: Auto Add All Users to Groups
-- ==========================================

-- Function to add all users to a new group
CREATE OR REPLACE FUNCTION auto_add_all_users_to_group()
RETURNS TRIGGER AS $$
BEGIN
  -- Add all existing users to the new group
  INSERT INTO public.group_members (group_id, user_id, role)
  SELECT
    NEW.id,
    uid::uuid,
    CASE
      WHEN uid::uuid = NEW.created_by THEN 'admin'
      ELSE 'member'
    END
  FROM public.users
  ON CONFLICT (group_id, user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS trigger_auto_add_users_to_group ON public.group_conversations;

-- Create trigger on group creation
CREATE TRIGGER trigger_auto_add_users_to_group
  AFTER INSERT ON public.group_conversations
  FOR EACH ROW
  EXECUTE FUNCTION auto_add_all_users_to_group();

-- Function to add new users to all existing groups
CREATE OR REPLACE FUNCTION auto_add_new_user_to_all_groups()
RETURNS TRIGGER AS $$
BEGIN
  -- Add the new user to all existing groups
  INSERT INTO public.group_members (group_id, user_id, role)
  SELECT
    id,
    NEW.uid::uuid,
    'member'
  FROM public.group_conversations
  ON CONFLICT (group_id, user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS trigger_auto_add_user_to_groups ON public.users;

-- Create trigger on user creation
CREATE TRIGGER trigger_auto_add_user_to_groups
  AFTER INSERT ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION auto_add_new_user_to_all_groups();

-- ==========================================
-- PART 8: Add Existing Users to Existing Groups
-- ==========================================

-- Add all existing users to all existing groups (one-time operation)
INSERT INTO public.group_members (group_id, user_id, role)
SELECT
  gc.id as group_id,
  u.uid::uuid as user_id,
  CASE
    WHEN u.uid::uuid = gc.created_by THEN 'admin'
    ELSE 'member'
  END as role
FROM public.group_conversations gc
CROSS JOIN public.users u
ON CONFLICT (group_id, user_id) DO NOTHING;

-- ==========================================
-- PART 9: Storage Bucket
-- ==========================================

-- Create storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('group-chat-media', 'group-chat-media', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Everyone can upload media"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'group-chat-media');

CREATE POLICY "Everyone can view media"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (bucket_id = 'group-chat-media');

CREATE POLICY "Everyone can update media"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id = 'group-chat-media');

CREATE POLICY "Everyone can delete media"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'group-chat-media');
