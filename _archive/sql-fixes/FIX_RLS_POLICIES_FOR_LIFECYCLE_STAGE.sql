-- Fix RLS Policies for Lifecycle Stage Update
-- Run this in Supabase SQL Editor

-- ========================================
-- تحقق من السياسات الحالية
-- ========================================

SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'clients'
ORDER BY policyname;

-- ========================================
-- إضافة/تحديث سياسة UPDATE للعملاء
-- ========================================

-- حذف السياسة القديمة إن وجدت
DROP POLICY IF EXISTS "Users can update their assigned clients" ON clients;
DROP POLICY IF EXISTS "Allow update for authorized users" ON clients;

-- إنشاء سياسة جديدة تسمح بالتحديث
CREATE POLICY "Allow lifecycle_stage update for authorized roles"
ON clients
FOR UPDATE
USING (
  -- يمكن للمستخدم تحديث العميل إذا:
  auth.uid() IN (
    SELECT uid FROM users
    WHERE id IN (
      -- Admin, Moderator, PR, Team Leader
      SELECT id FROM users WHERE role IN ('admin', 'moderator', 'pr', 'team_leader')
      UNION
      -- أو المستخدم المسؤول عن العميل
      SELECT clients.registered_by FROM clients WHERE clients.id = clients.id
      UNION
      SELECT clients.assigned_to_pr FROM clients WHERE clients.id = clients.id
      UNION
      SELECT clients.moderator_id FROM clients WHERE clients.id = clients.id
      UNION
      SELECT clients.follow_up_owner_id FROM clients WHERE clients.id = clients.id
    )
  )
)
WITH CHECK (
  -- نفس الشرط للتحقق بعد التحديث
  auth.uid() IN (
    SELECT uid FROM users
    WHERE id IN (
      SELECT id FROM users WHERE role IN ('admin', 'moderator', 'pr', 'team_leader')
      UNION
      SELECT clients.registered_by FROM clients WHERE clients.id = clients.id
      UNION
      SELECT clients.assigned_to_pr FROM clients WHERE clients.id = clients.id
      UNION
      SELECT clients.moderator_id FROM clients WHERE clients.id = clients.id
      UNION
      SELECT clients.follow_up_owner_id FROM clients WHERE clients.id = clients.id
    )
  )
);

-- ========================================
-- أو استخدم سياسة أبسط (للاختبار فقط)
-- ========================================

-- إذا أردت السماح لجميع المستخدمين المصرح لهم بالتحديث:
/*
DROP POLICY IF EXISTS "Allow lifecycle_stage update for authorized roles" ON clients;

CREATE POLICY "Allow all authenticated users to update clients"
ON clients
FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');
*/

-- ========================================
-- تحقق من تطبيق السياسة
-- ========================================

SELECT * FROM pg_policies WHERE tablename = 'clients' AND policyname LIKE '%lifecycle%';
