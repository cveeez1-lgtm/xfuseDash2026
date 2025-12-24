-- XFuse Marketing Management System - Row Level Security Policies
-- Migration: 002_rls_policies_clean.sql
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
    WHERE uid = auth.uid()::text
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
    WHERE uid = auth.uid()::text
    AND role IN ('admin', 'moderator', 'team_leader')
    AND active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get current user ID (UUID from users table)
CREATE OR REPLACE FUNCTION get_current_user_id()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT id FROM users WHERE uid = auth.uid()::text LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- USERS TABLE POLICIES
-- ========================================

DROP POLICY IF EXISTS "users_select_authenticated" ON users;
CREATE POLICY "users_select_authenticated"
  ON users FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "users_insert_admin" ON users;
CREATE POLICY "users_insert_admin"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "users_update_own_or_admin" ON users;
CREATE POLICY "users_update_own_or_admin"
  ON users FOR UPDATE
  TO authenticated
  USING (uid = auth.uid()::text OR is_admin())
  WITH CHECK (uid = auth.uid()::text OR is_admin());

DROP POLICY IF EXISTS "users_delete_admin" ON users;
CREATE POLICY "users_delete_admin"
  ON users FOR DELETE
  TO authenticated
  USING (is_admin());

-- ========================================
-- ATTENDANCE RECORDS POLICIES
-- ========================================

DROP POLICY IF EXISTS "attendance_select_own_or_admin" ON attendance_records;
CREATE POLICY "attendance_select_own_or_admin"
  ON attendance_records FOR SELECT
  TO authenticated
  USING (user_id = get_current_user_id() OR is_admin());

DROP POLICY IF EXISTS "attendance_insert_own" ON attendance_records;
CREATE POLICY "attendance_insert_own"
  ON attendance_records FOR INSERT
  TO authenticated
  WITH CHECK (user_id = get_current_user_id());

DROP POLICY IF EXISTS "attendance_update_own_or_admin" ON attendance_records;
CREATE POLICY "attendance_update_own_or_admin"
  ON attendance_records FOR UPDATE
  TO authenticated
  USING (user_id = get_current_user_id() OR is_admin())
  WITH CHECK (user_id = get_current_user_id() OR is_admin());

DROP POLICY IF EXISTS "attendance_delete_admin" ON attendance_records;
CREATE POLICY "attendance_delete_admin"
  ON attendance_records FOR DELETE
  TO authenticated
  USING (is_admin());

-- ========================================
-- TRANSACTIONS POLICIES
-- ========================================

DROP POLICY IF EXISTS "transactions_select_own_or_admin" ON transactions;
CREATE POLICY "transactions_select_own_or_admin"
  ON transactions FOR SELECT
  TO authenticated
  USING (user_id = get_current_user_id() OR is_admin());

DROP POLICY IF EXISTS "transactions_insert_admin" ON transactions;
CREATE POLICY "transactions_insert_admin"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "transactions_update_admin" ON transactions;
CREATE POLICY "transactions_update_admin"
  ON transactions FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "transactions_delete_admin" ON transactions;
CREATE POLICY "transactions_delete_admin"
  ON transactions FOR DELETE
  TO authenticated
  USING (is_admin());

-- ========================================
-- CLIENTS POLICIES
-- ========================================

DROP POLICY IF EXISTS "clients_select_authenticated" ON clients;
CREATE POLICY "clients_select_authenticated"
  ON clients FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "clients_insert_authenticated" ON clients;
CREATE POLICY "clients_insert_authenticated"
  ON clients FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "clients_update_authenticated" ON clients;
CREATE POLICY "clients_update_authenticated"
  ON clients FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "clients_delete_moderator_or_admin" ON clients;
CREATE POLICY "clients_delete_moderator_or_admin"
  ON clients FOR DELETE
  TO authenticated
  USING (is_moderator_or_admin());

-- ========================================
-- NOTIFICATIONS POLICIES
-- ========================================

DROP POLICY IF EXISTS "notifications_select_own" ON notifications;
CREATE POLICY "notifications_select_own"
  ON notifications FOR SELECT
  TO authenticated
  USING (recipient_id = get_current_user_id());

DROP POLICY IF EXISTS "notifications_insert_authenticated" ON notifications;
CREATE POLICY "notifications_insert_authenticated"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "notifications_update_own" ON notifications;
CREATE POLICY "notifications_update_own"
  ON notifications FOR UPDATE
  TO authenticated
  USING (recipient_id = get_current_user_id())
  WITH CHECK (recipient_id = get_current_user_id());

DROP POLICY IF EXISTS "notifications_delete_own_or_admin" ON notifications;
CREATE POLICY "notifications_delete_own_or_admin"
  ON notifications FOR DELETE
  TO authenticated
  USING (recipient_id = get_current_user_id() OR is_admin());

-- ========================================
-- COURSES POLICIES
-- ========================================

DROP POLICY IF EXISTS "courses_select_authenticated" ON courses;
CREATE POLICY "courses_select_authenticated"
  ON courses FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "courses_insert_moderator_or_admin" ON courses;
CREATE POLICY "courses_insert_moderator_or_admin"
  ON courses FOR INSERT
  TO authenticated
  WITH CHECK (is_moderator_or_admin());

DROP POLICY IF EXISTS "courses_update_assigned_or_admin" ON courses;
CREATE POLICY "courses_update_assigned_or_admin"
  ON courses FOR UPDATE
  TO authenticated
  USING (assigned_to = get_current_user_id() OR is_admin())
  WITH CHECK (assigned_to = get_current_user_id() OR is_admin());

DROP POLICY IF EXISTS "courses_delete_admin" ON courses;
CREATE POLICY "courses_delete_admin"
  ON courses FOR DELETE
  TO authenticated
  USING (is_admin());

-- ========================================
-- ACCOUNTS POLICIES
-- ========================================

DROP POLICY IF EXISTS "accounts_select_authenticated" ON accounts;
CREATE POLICY "accounts_select_authenticated"
  ON accounts FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "accounts_insert_admin" ON accounts;
CREATE POLICY "accounts_insert_admin"
  ON accounts FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "accounts_update_admin" ON accounts;
CREATE POLICY "accounts_update_admin"
  ON accounts FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "accounts_delete_admin" ON accounts;
CREATE POLICY "accounts_delete_admin"
  ON accounts FOR DELETE
  TO authenticated
  USING (is_admin());

-- ========================================
-- CHATS POLICIES
-- ========================================

DROP POLICY IF EXISTS "chats_select_participants" ON chats;
CREATE POLICY "chats_select_participants"
  ON chats FOR SELECT
  TO authenticated
  USING (get_current_user_id() = ANY(participant_ids));

DROP POLICY IF EXISTS "chats_insert_authenticated" ON chats;
CREATE POLICY "chats_insert_authenticated"
  ON chats FOR INSERT
  TO authenticated
  WITH CHECK (get_current_user_id() = ANY(participant_ids));

DROP POLICY IF EXISTS "chats_update_participants" ON chats;
CREATE POLICY "chats_update_participants"
  ON chats FOR UPDATE
  TO authenticated
  USING (get_current_user_id() = ANY(participant_ids))
  WITH CHECK (get_current_user_id() = ANY(participant_ids));

DROP POLICY IF EXISTS "chats_delete_participants_or_admin" ON chats;
CREATE POLICY "chats_delete_participants_or_admin"
  ON chats FOR DELETE
  TO authenticated
  USING (get_current_user_id() = ANY(participant_ids) OR is_admin());

-- ========================================
-- CHAT MESSAGES POLICIES
-- ========================================

DROP POLICY IF EXISTS "chat_messages_select_participants" ON chat_messages;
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

DROP POLICY IF EXISTS "chat_messages_insert_participants" ON chat_messages;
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

DROP POLICY IF EXISTS "chat_messages_update_own" ON chat_messages;
CREATE POLICY "chat_messages_update_own"
  ON chat_messages FOR UPDATE
  TO authenticated
  USING (sender_id = get_current_user_id())
  WITH CHECK (sender_id = get_current_user_id());

DROP POLICY IF EXISTS "chat_messages_delete_own_or_admin" ON chat_messages;
CREATE POLICY "chat_messages_delete_own_or_admin"
  ON chat_messages FOR DELETE
  TO authenticated
  USING (sender_id = get_current_user_id() OR is_admin());

-- ========================================
-- GLOBAL CHAT MESSAGES POLICIES
-- ========================================

DROP POLICY IF EXISTS "global_chat_messages_select_authenticated" ON global_chat_messages;
CREATE POLICY "global_chat_messages_select_authenticated"
  ON global_chat_messages FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "global_chat_messages_insert_authenticated" ON global_chat_messages;
CREATE POLICY "global_chat_messages_insert_authenticated"
  ON global_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "global_chat_messages_update_own" ON global_chat_messages;
CREATE POLICY "global_chat_messages_update_own"
  ON global_chat_messages FOR UPDATE
  TO authenticated
  USING (sender_id = get_current_user_id())
  WITH CHECK (sender_id = get_current_user_id());

DROP POLICY IF EXISTS "global_chat_messages_delete_own_or_admin" ON global_chat_messages;
CREATE POLICY "global_chat_messages_delete_own_or_admin"
  ON global_chat_messages FOR DELETE
  TO authenticated
  USING (sender_id = get_current_user_id() OR is_admin());

-- ========================================
-- APP SETTINGS POLICIES
-- ========================================

DROP POLICY IF EXISTS "app_settings_select_all" ON app_settings;
CREATE POLICY "app_settings_select_all"
  ON app_settings FOR SELECT
  TO public
  USING (true);

DROP POLICY IF EXISTS "app_settings_insert_admin" ON app_settings;
CREATE POLICY "app_settings_insert_admin"
  ON app_settings FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "app_settings_update_admin" ON app_settings;
CREATE POLICY "app_settings_update_admin"
  ON app_settings FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "app_settings_delete_admin" ON app_settings;
CREATE POLICY "app_settings_delete_admin"
  ON app_settings FOR DELETE
  TO authenticated
  USING (is_admin());
