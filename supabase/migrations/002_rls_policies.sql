-- XFuse Marketing Management System - Row Level Security Policies
-- Migration: 002_rls_policies.sql
-- Created: 2025-11-11

-- ========================================
-- ENABLE RLS ON ALL TABLES
-- ========================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE global_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

-- ========================================
-- HELPER FUNCTIONS
-- ========================================

-- Check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users
    WHERE uid = auth.uid()
    AND role = 'admin'
    AND active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if user is moderator or admin
CREATE OR REPLACE FUNCTION is_moderator_or_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users
    WHERE uid = auth.uid()
    AND role IN ('admin', 'moderator', 'team_leader')
    AND active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get current user ID (UUID from users table)
CREATE OR REPLACE FUNCTION get_current_user_id()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT id FROM users WHERE uid = auth.uid() LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- USERS TABLE POLICIES
-- ========================================

-- SELECT: All authenticated users can view all users
CREATE POLICY "users_select_authenticated"
  ON users FOR SELECT
  TO authenticated
  USING (true);

-- INSERT: Only admins can create users
CREATE POLICY "users_insert_admin"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

-- UPDATE: Users can update their own profile, admins can update anyone
CREATE POLICY "users_update_own_or_admin"
  ON users FOR UPDATE
  TO authenticated
  USING (uid = auth.uid() OR is_admin())
  WITH CHECK (uid = auth.uid() OR is_admin());

-- DELETE: Only admins
CREATE POLICY "users_delete_admin"
  ON users FOR DELETE
  TO authenticated
  USING (is_admin());

-- ========================================
-- ATTENDANCE RECORDS POLICIES
-- ========================================

-- SELECT: Users can see their own records, admins see all
CREATE POLICY "attendance_select_own_or_admin"
  ON attendance_records FOR SELECT
  TO authenticated
  USING (
    user_id = get_current_user_id() OR is_admin()
  );

-- INSERT: Users can create their own records
CREATE POLICY "attendance_insert_own"
  ON attendance_records FOR INSERT
  TO authenticated
  WITH CHECK (user_id = get_current_user_id());

-- UPDATE: Users can update their own records, admins can update any
CREATE POLICY "attendance_update_own_or_admin"
  ON attendance_records FOR UPDATE
  TO authenticated
  USING (user_id = get_current_user_id() OR is_admin())
  WITH CHECK (user_id = get_current_user_id() OR is_admin());

-- DELETE: Only admins
CREATE POLICY "attendance_delete_admin"
  ON attendance_records FOR DELETE
  TO authenticated
  USING (is_admin());

-- ========================================
-- TRANSACTIONS POLICIES
-- ========================================

-- SELECT: Users can see their own transactions, admins see all
CREATE POLICY "transactions_select_own_or_admin"
  ON transactions FOR SELECT
  TO authenticated
  USING (user_id = get_current_user_id() OR is_admin());

-- INSERT: Only admins can create transactions
CREATE POLICY "transactions_insert_admin"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

-- UPDATE: Only admins
CREATE POLICY "transactions_update_admin"
  ON transactions FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- DELETE: Only admins
CREATE POLICY "transactions_delete_admin"
  ON transactions FOR DELETE
  TO authenticated
  USING (is_admin());

-- ========================================
-- CLIENTS POLICIES
-- ========================================

-- SELECT: All authenticated users can view clients
CREATE POLICY "clients_select_authenticated"
  ON clients FOR SELECT
  TO authenticated
  USING (true);

-- INSERT: All authenticated users can create clients
CREATE POLICY "clients_insert_authenticated"
  ON clients FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- UPDATE: All authenticated users can update clients
CREATE POLICY "clients_update_authenticated"
  ON clients FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- DELETE: Only admins and moderators can delete
CREATE POLICY "clients_delete_moderator_or_admin"
  ON clients FOR DELETE
  TO authenticated
  USING (is_moderator_or_admin());

-- ========================================
-- NOTIFICATIONS POLICIES
-- ========================================

-- SELECT: Users can only see their own notifications
CREATE POLICY "notifications_select_own"
  ON notifications FOR SELECT
  TO authenticated
  USING (recipient_id = get_current_user_id());

-- INSERT: Anyone can create notifications (for system/triggers)
CREATE POLICY "notifications_insert_authenticated"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- UPDATE: Users can only update their own notifications (mark as read)
CREATE POLICY "notifications_update_own"
  ON notifications FOR UPDATE
  TO authenticated
  USING (recipient_id = get_current_user_id())
  WITH CHECK (recipient_id = get_current_user_id());

-- DELETE: Users can delete their own, admins can delete any
CREATE POLICY "notifications_delete_own_or_admin"
  ON notifications FOR DELETE
  TO authenticated
  USING (recipient_id = get_current_user_id() OR is_admin());

-- ========================================
-- COURSES POLICIES
-- ========================================

-- SELECT: All authenticated users
CREATE POLICY "courses_select_authenticated"
  ON courses FOR SELECT
  TO authenticated
  USING (true);

-- INSERT: Admins and moderators
CREATE POLICY "courses_insert_moderator_or_admin"
  ON courses FOR INSERT
  TO authenticated
  WITH CHECK (is_moderator_or_admin());

-- UPDATE: Assigned user can update (progress), admins can update any
CREATE POLICY "courses_update_assigned_or_admin"
  ON courses FOR UPDATE
  TO authenticated
  USING (assigned_to = get_current_user_id() OR is_admin())
  WITH CHECK (assigned_to = get_current_user_id() OR is_admin());

-- DELETE: Only admins
CREATE POLICY "courses_delete_admin"
  ON courses FOR DELETE
  TO authenticated
  USING (is_admin());

-- ========================================
-- ACCOUNTS POLICIES
-- ========================================

-- SELECT: All authenticated users
CREATE POLICY "accounts_select_authenticated"
  ON accounts FOR SELECT
  TO authenticated
  USING (true);

-- INSERT: Only admins
CREATE POLICY "accounts_insert_admin"
  ON accounts FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

-- UPDATE: Only admins
CREATE POLICY "accounts_update_admin"
  ON accounts FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- DELETE: Only admins
CREATE POLICY "accounts_delete_admin"
  ON accounts FOR DELETE
  TO authenticated
  USING (is_admin());

-- ========================================
-- CHATS POLICIES
-- ========================================

-- SELECT: Only participants can see the chat
CREATE POLICY "chats_select_participants"
  ON chats FOR SELECT
  TO authenticated
  USING (get_current_user_id() = ANY(participant_ids));

-- INSERT: All authenticated users can create chats
CREATE POLICY "chats_insert_authenticated"
  ON chats FOR INSERT
  TO authenticated
  WITH CHECK (get_current_user_id() = ANY(participant_ids));

-- UPDATE: Only participants can update
CREATE POLICY "chats_update_participants"
  ON chats FOR UPDATE
  TO authenticated
  USING (get_current_user_id() = ANY(participant_ids))
  WITH CHECK (get_current_user_id() = ANY(participant_ids));

-- DELETE: Only admins or participants can delete
CREATE POLICY "chats_delete_participants_or_admin"
  ON chats FOR DELETE
  TO authenticated
  USING (get_current_user_id() = ANY(participant_ids) OR is_admin());

-- ========================================
-- CHAT MESSAGES POLICIES
-- ========================================

-- SELECT: Only if user is participant in the chat
CREATE POLICY "chat_messages_select_participants"
  ON chat_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM chats
      WHERE chats.id = chat_messages.chat_id
      AND get_current_user_id() = ANY(chats.participant_ids)
    )
  );

-- INSERT: Only if user is participant
CREATE POLICY "chat_messages_insert_participants"
  ON chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM chats
      WHERE chats.id = chat_messages.chat_id
      AND get_current_user_id() = ANY(chats.participant_ids)
    )
  );

-- UPDATE: Only sender can update their own messages
CREATE POLICY "chat_messages_update_own"
  ON chat_messages FOR UPDATE
  TO authenticated
  USING (sender_id = get_current_user_id())
  WITH CHECK (sender_id = get_current_user_id());

-- DELETE: Only sender or admin
CREATE POLICY "chat_messages_delete_own_or_admin"
  ON chat_messages FOR DELETE
  TO authenticated
  USING (sender_id = get_current_user_id() OR is_admin());

-- ========================================
-- GLOBAL CHAT MESSAGES POLICIES
-- ========================================

-- SELECT: All authenticated users
CREATE POLICY "global_chat_messages_select_authenticated"
  ON global_chat_messages FOR SELECT
  TO authenticated
  USING (true);

-- INSERT: All authenticated users
CREATE POLICY "global_chat_messages_insert_authenticated"
  ON global_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- UPDATE: Only sender can update
CREATE POLICY "global_chat_messages_update_own"
  ON global_chat_messages FOR UPDATE
  TO authenticated
  USING (sender_id = get_current_user_id())
  WITH CHECK (sender_id = get_current_user_id());

-- DELETE: Only sender or admin
CREATE POLICY "global_chat_messages_delete_own_or_admin"
  ON global_chat_messages FOR DELETE
  TO authenticated
  USING (sender_id = get_current_user_id() OR is_admin());

-- ========================================
-- APP SETTINGS POLICIES
-- ========================================

-- SELECT: Everyone can view settings (even unauthenticated for public pages)
CREATE POLICY "app_settings_select_all"
  ON app_settings FOR SELECT
  TO public
  USING (true);

-- INSERT: Only admins (should only be one row anyway)
CREATE POLICY "app_settings_insert_admin"
  ON app_settings FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

-- UPDATE: Only admins
CREATE POLICY "app_settings_update_admin"
  ON app_settings FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- DELETE: Only admins
CREATE POLICY "app_settings_delete_admin"
  ON app_settings FOR DELETE
  TO authenticated
  USING (is_admin());

-- ========================================
-- SUCCESS MESSAGE
-- ========================================

DO $$
BEGIN
  RAISE NOTICE '✅ RLS Policies created successfully!';
  RAISE NOTICE '🔒 All tables are now secured';
  RAISE NOTICE '👥 Role-based access control enabled';
END $$;
