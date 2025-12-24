-- Fix infinite recursion in conversation_participants RLS policies
-- The issue: SELECT policy was querying conversation_participants from itself

-- Drop problematic policies
DROP POLICY IF EXISTS "Users can view participants in their conversations" ON conversation_participants;
DROP POLICY IF EXISTS "Users can add participants" ON conversation_participants;

-- Create non-recursive SELECT policy
-- Users can see participants if:
-- 1. They are the participant themselves, OR
-- 2. They created the conversation (check conversations table only)
CREATE POLICY "Users can view participants in their conversations"
ON conversation_participants FOR SELECT
TO authenticated
USING (
  user_id = get_current_user_id()
  OR
  EXISTS (
    SELECT 1 FROM conversations
    WHERE conversations.id = conversation_participants.conversation_id
    AND conversations.created_by = get_current_user_id()
  )
);

-- Create non-recursive INSERT policy
-- Users can add participants if they created the conversation OR adding themselves
CREATE POLICY "Users can add participants"
ON conversation_participants FOR INSERT
TO authenticated
WITH CHECK (
  user_id = get_current_user_id()
  OR
  EXISTS (
    SELECT 1 FROM conversations
    WHERE conversations.id = conversation_participants.conversation_id
    AND conversations.created_by = get_current_user_id()
  )
);

-- Add DELETE policy (was missing)
CREATE POLICY "Users can remove participants"
ON conversation_participants FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversations
    WHERE conversations.id = conversation_participants.conversation_id
    AND conversations.created_by = get_current_user_id()
  )
);

COMMENT ON POLICY "Users can view participants in their conversations" ON conversation_participants IS 
  'Fixed: Removed recursion by only checking conversations table, not conversation_participants';
