-- Security Definer Functions for Chat System
-- This prevents infinite recursion in RLS policies

-- Function to check if a user is a participant in a conversation
CREATE OR REPLACE FUNCTION is_conversation_participant(_user_id uuid, _conversation_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_id = _conversation_id
    AND user_id = _user_id
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION is_conversation_participant(uuid, uuid) TO authenticated;

-- Function to check if user can create conversation (is authenticated)
CREATE OR REPLACE FUNCTION can_create_conversation(_user_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM users
    WHERE id = _user_id
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

GRANT EXECUTE ON FUNCTION can_create_conversation(uuid) TO authenticated;

-- Function to get user's conversation IDs
CREATE OR REPLACE FUNCTION get_user_conversation_ids(_user_id uuid)
RETURNS TABLE(conversation_id uuid) AS $$
  SELECT DISTINCT conversation_id
  FROM conversation_participants
  WHERE user_id = _user_id;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

GRANT EXECUTE ON FUNCTION get_user_conversation_ids(uuid) TO authenticated;

-- Drop existing policies that may cause recursion
DROP POLICY IF EXISTS "Users can view participants in their conversations" ON conversation_participants;
DROP POLICY IF EXISTS "Users can view messages in their conversations" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;

-- Improved RLS Policies using Security Definer Functions

-- Policy for viewing conversation participants (no recursion)
CREATE POLICY "Users can view participants in their conversations"
ON conversation_participants FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR
  conversation_id IN (SELECT get_user_conversation_ids(auth.uid()))
);

-- Policy for viewing messages (using security definer function)
CREATE POLICY "Users can view messages in their conversations"
ON messages FOR SELECT
TO authenticated
USING (
  is_conversation_participant(auth.uid(), conversation_id)
  AND deleted_at IS NULL
);

-- Policy for sending messages (using security definer function)
CREATE POLICY "Users can send messages"
ON messages FOR INSERT
TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND is_conversation_participant(auth.uid(), conversation_id)
);

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_conversation_participants_lookup
ON conversation_participants(user_id, conversation_id);

-- Comments
COMMENT ON FUNCTION is_conversation_participant IS 'Check if user is participant in conversation (SECURITY DEFINER to avoid RLS recursion)';
COMMENT ON FUNCTION get_user_conversation_ids IS 'Get all conversation IDs for a user (SECURITY DEFINER)';
