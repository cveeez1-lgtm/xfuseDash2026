-- Group Chat System - Open Access (No Restrictions)
-- الكل يقدر يشوف كل المجموعات ويكتب ويقرأ

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view groups they are members of" ON public.group_conversations;
DROP POLICY IF EXISTS "Users can create groups" ON public.group_conversations;
DROP POLICY IF EXISTS "Group admins can update groups" ON public.group_conversations;
DROP POLICY IF EXISTS "Group admins can delete groups" ON public.group_conversations;

DROP POLICY IF EXISTS "Users can view members of their groups" ON public.group_members;
DROP POLICY IF EXISTS "Group admins can add members" ON public.group_members;
DROP POLICY IF EXISTS "Group admins can remove members" ON public.group_members;

DROP POLICY IF EXISTS "Group members can view messages" ON public.group_messages;
DROP POLICY IF EXISTS "Group members can send messages" ON public.group_messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON public.group_messages;
DROP POLICY IF EXISTS "Users can delete their own messages" ON public.group_messages;

DROP POLICY IF EXISTS "Group members can upload media" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view group chat media" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own media" ON storage.objects;

-- Create tables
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

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON public.group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_group_id ON public.group_messages(group_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_created_at ON public.group_messages(created_at DESC);

-- Enable RLS
ALTER TABLE public.group_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_messages ENABLE ROW LEVEL SECURITY;

-- OPEN POLICIES - الكل يقدر يعمل كل حاجة

-- group_conversations - كل المستخدمين يشوفوا كل المجموعات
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
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Everyone can delete groups"
    ON public.group_conversations FOR DELETE
    TO authenticated
    USING (true);

-- group_members - الكل يقدر يشوف ويضيف ويحذف أعضاء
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
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Everyone can remove members"
    ON public.group_members FOR DELETE
    TO authenticated
    USING (true);

-- group_messages - الكل يقدر يقرأ ويكتب ويعدل ويحذف رسائل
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
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Everyone can delete messages"
    ON public.group_messages FOR DELETE
    TO authenticated
    USING (true);

-- Create function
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

-- Storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('group-chat-media', 'group-chat-media', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies - الكل يقدر يرفع ويشوف ويحذف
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
