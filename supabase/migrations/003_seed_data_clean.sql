-- XFuse Marketing Management System - Seed Data
-- Migration: 003_seed_data_clean.sql
-- Created: 2025-11-11

-- ========================================
-- SEED APP SETTINGS (if not exists)
-- ========================================

INSERT INTO app_settings (company_name, dashboard_background_color)
SELECT 'XFuse Marketing', '#3F51B5'
WHERE NOT EXISTS (SELECT 1 FROM app_settings);

-- ========================================
-- NOTE: WhatsApp Templates and Users
-- ========================================
-- WhatsApp templates will be inserted after creating the first admin user
-- Follow these steps:
--
-- 1. Create your first admin user via Supabase Auth UI
-- 2. Then run this query to add user to users table:
--
-- INSERT INTO users (uid, email, role, name, active, employee_id, job_title)
-- VALUES (
--   'YOUR_AUTH_UID',
--   'admin@xfuse.com',
--   'admin',
--   'System Administrator',
--   true,
--   'EMP001',
--   'System Administrator'
-- );
--
