-- Fix Group Chat Migration - Drop and Recreate Policies
-- Run this if you get "policy already exists" errors

-- Drop existing policies if they exist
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

-- Create group_conversations table
CREATE TABLE IF NOT EXISTS public.group_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    avatar_url TEXT,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create group_members table
CREATE TABLE IF NOT EXISTS public.group_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.group_conversations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(group_id, user_id)
);

-- Create group_messages table with media support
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON public.group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_group_id ON public.group_messages(group_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_created_at ON public.group_messages(created_at DESC);

-- Enable RLS
ALTER TABLE public.group_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for group_conversations
CREATE POLICY "Users can view groups they are members of"
    ON public.group_conversations FOR SELECT
    USING (
        id IN (
            SELECT group_id FROM public.group_members
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create groups"
    ON public.group_conversations FOR INSERT
    WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Group admins can update groups"
    ON public.group_conversations FOR UPDATE
    USING (
        id IN (
            SELECT group_id FROM public.group_members
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Group admins can delete groups"
    ON public.group_conversations FOR DELETE
    USING (
        id IN (
            SELECT group_id FROM public.group_members
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

-- RLS Policies for group_members
CREATE POLICY "Users can view members of their groups"
    ON public.group_members FOR SELECT
    USING (
        group_id IN (
            SELECT group_id FROM public.group_members
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Group admins can add members"
    ON public.group_members FOR INSERT
    WITH CHECK (
        group_id IN (
            SELECT group_id FROM public.group_members
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Group admins can remove members"
    ON public.group_members FOR DELETE
    USING (
        group_id IN (
            SELECT group_id FROM public.group_members
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

-- RLS Policies for group_messages
CREATE POLICY "Group members can view messages"
    ON public.group_messages FOR SELECT
    USING (
        group_id IN (
            SELECT group_id FROM public.group_members
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Group members can send messages"
    ON public.group_messages FOR INSERT
    WITH CHECK (
        auth.uid() = user_id AND
        group_id IN (
            SELECT group_id FROM public.group_members
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own messages"
    ON public.group_messages FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own messages"
    ON public.group_messages FOR DELETE
    USING (auth.uid() = user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_group_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers if they exist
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

-- Create storage bucket for group chat media
INSERT INTO storage.buckets (id, name, public)
VALUES ('group-chat-media', 'group-chat-media', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for group chat media
CREATE POLICY "Group members can upload media"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'group-chat-media' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Anyone can view group chat media"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'group-chat-media');

CREATE POLICY "Users can delete their own media"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'group-chat-media' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );
