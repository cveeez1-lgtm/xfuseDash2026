-- XFuse Marketing Management System - Complete Database Schema
-- Migration: 001_initial_schema.sql
-- Created: 2025-11-11

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================
-- TABLES
-- ========================================

-- 1. Users Table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  uid TEXT UNIQUE NOT NULL,              -- من Supabase Auth
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'moderator', 'pr', 'market_researcher', 'creative', 'content', 'designer', 'media_buyer', 'team_leader')),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  active BOOLEAN DEFAULT true,
  photo_url TEXT,
  phone TEXT,
  address TEXT,
  courses TEXT[],
  salary NUMERIC,
  attendance_days INTEGER DEFAULT 0,
  absence_days INTEGER DEFAULT 0,
  total_late_hours NUMERIC DEFAULT 0,
  deduction_days INTEGER DEFAULT 0,
  direct_manager_id UUID REFERENCES users(id),
  job_title TEXT,
  joined_at TIMESTAMPTZ,
  vacation_days INTEGER DEFAULT 0,
  employee_id TEXT UNIQUE,
  last_check_in_id UUID,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Attendance Records Table
CREATE TABLE attendance_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  check_in_time TIMESTAMPTZ NOT NULL,
  check_out_time TIMESTAMPTZ,
  date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('checked_in', 'checked_out')),
  late_minutes INTEGER DEFAULT 0,
  work_duration TEXT,
  office_status TEXT CHECK (office_status IN ('verified', 'unverified')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_attendance_user_id ON attendance_records(user_id);
CREATE INDEX idx_attendance_date ON attendance_records(date);

-- 3. Transactions Table (المعاملات المالية)
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('bonus', 'deduction')),
  amount NUMERIC NOT NULL,
  reason TEXT NOT NULL,
  added_by_id UUID NOT NULL REFERENCES users(id),
  added_by_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Clients Table - أهم جدول في النظام
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  business_name TEXT,
  business_field TEXT,
  moderator_id UUID REFERENCES users(id),
  social_media_links TEXT,
  transfer_date TIMESTAMPTZ,
  status TEXT CHECK (status IN ('pending', 'in_progress', 'under_review', 'completed')),
  registered_by UUID NOT NULL REFERENCES users(id),
  registered_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Basic Info (JSON)
  basic_info JSONB,

  -- PR Fields
  assigned_to_pr UUID REFERENCES users(id),
  pr_status TEXT CHECK (pr_status IN ('pending', 'in_progress', 'under_review', 'completed')),
  pr_appointments JSONB,
  transfer_status TEXT CHECK (transfer_status IN ('active', 'bad_client', 'approved', 'converted')),

  -- Service Requests
  service_requests JSONB NOT NULL DEFAULT '{"marketResearch": false, "content": false, "creative": false}'::jsonb,
  offered_services JSONB,

  -- Market Research
  market_research_files JSONB,
  researcher_comments TEXT,
  research_status TEXT CHECK (research_status IN ('pending', 'in_progress', 'completed')),
  market_research_summary TEXT,

  -- Creative
  creative_status TEXT CHECK (creative_status IN ('in_progress', 'completed', 'cancelled')),
  creative_notes TEXT,
  content_calendar JSONB,
  writing_responsible UUID REFERENCES users(id),
  assigned_creative UUID REFERENCES users(id),
  generated_assets JSONB,

  -- Content
  content_status TEXT CHECK (content_status IN ('pending', 'in_progress', 'completed')),
  content_tasks JSONB,

  -- Media Buyer
  media_buyer_id UUID REFERENCES users(id),
  media_plan JSONB,
  campaigns JSONB,

  -- Agreement & Onboarding (All JSON)
  final_agreement JSONB,
  operational_data JSONB,
  lead_info JSONB,
  scope_of_work JSONB,
  kpis JSONB,
  access_credentials JSONB,
  onboarding_info JSONB,
  risk_management JSONB,
  quality_assurance JSONB,
  client_tickets JSONB,
  activity_log JSONB,

  -- Reviews & Notes
  reviews JSONB,
  general_notes JSONB
);

CREATE INDEX idx_clients_registered_by ON clients(registered_by);
CREATE INDEX idx_clients_assigned_to_pr ON clients(assigned_to_pr);
CREATE INDEX idx_clients_transfer_status ON clients(transfer_status);
CREATE INDEX idx_clients_status ON clients(status);

-- 5. Notifications Table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL CHECK (type IN ('new_client', 'task_assigned', 'status_update', 'system')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_role TEXT,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  read_at TIMESTAMPTZ,
  related_entity_id UUID,
  related_entity_type TEXT CHECK (related_entity_type IN ('client', 'task', 'user')),
  action_url TEXT,
  sender_id UUID REFERENCES users(id),
  sender_name TEXT,
  metadata JSONB
);

CREATE INDEX idx_notifications_recipient_id ON notifications(recipient_id);
CREATE INDEX idx_notifications_read ON notifications(read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- 6. Courses Table
CREATE TABLE courses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  link TEXT,
  notes TEXT,
  duration TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'in_progress', 'completed')),
  priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
  assigned_to UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_dept TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES users(id),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  time_spent_seconds INTEGER DEFAULT 0
);

-- 7. Accounts Table (حسابات المواقع)
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL,
  password TEXT,
  website_url TEXT NOT NULL,
  website_image_url TEXT,
  subscription_duration TEXT,
  subscription_price NUMERIC,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES users(id)
);

-- 8. Chats Table
CREATE TABLE chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT,
  type TEXT NOT NULL CHECK (type IN ('private', 'group')),
  participant_ids UUID[] NOT NULL,
  participants JSONB NOT NULL,
  last_message JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_chats_participant_ids ON chats USING GIN(participant_ids);

-- 11. Chat Messages Table
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  sender_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_chat_id ON chat_messages(chat_id);
CREATE INDEX idx_chat_messages_created_at ON chat_messages(created_at DESC);

-- 12. Global Chat Messages Table
CREATE TABLE global_chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  text TEXT NOT NULL,
  sender_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_global_chat_messages_created_at ON global_chat_messages(created_at DESC);

-- 13. App Settings Table
CREATE TABLE app_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dashboard_background_image TEXT,
  dashboard_background_color TEXT,
  company_name TEXT,
  company_logo TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES users(id)
);

-- Insert default settings
INSERT INTO app_settings (id, company_name) VALUES (uuid_generate_v4(), 'XFuse');

-- ========================================
-- FUNCTIONS & TRIGGERS
-- ========================================

-- Function: Update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attendance_updated_at BEFORE UPDATE ON attendance_records
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chats_updated_at BEFORE UPDATE ON chats
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_app_settings_updated_at BEFORE UPDATE ON app_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function: Auto-create notification on new client
CREATE OR REPLACE FUNCTION notify_new_client()
RETURNS TRIGGER AS $$
BEGIN
  -- إشعار للـ PR المعين
  IF NEW.assigned_to_pr IS NOT NULL THEN
    INSERT INTO notifications (
      type,
      title,
      message,
      recipient_id,
      related_entity_id,
      related_entity_type,
      action_url,
      sender_id,
      sender_name
    )
    VALUES (
      'new_client',
      'عميل جديد',
      'تم تعيين عميل جديد لك: ' || NEW.name,
      NEW.assigned_to_pr,
      NEW.id,
      'client',
      '/clients/' || NEW.id,
      NEW.registered_by,
      (SELECT name FROM users WHERE id = NEW.registered_by)
    );
  END IF;

  -- إشعار للـ Admins
  INSERT INTO notifications (
    type,
    title,
    message,
    recipient_id,
    related_entity_id,
    related_entity_type,
    action_url,
    sender_id,
    sender_name
  )
  SELECT
    'new_client',
    'عميل جديد في النظام',
    'تم إضافة عميل جديد: ' || NEW.name,
    u.id,
    NEW.id,
    'client',
    '/clients/' || NEW.id,
    NEW.registered_by,
    (SELECT name FROM users WHERE id = NEW.registered_by)
  FROM users u
  WHERE u.role = 'admin' AND u.active = true;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_notify_new_client
  AFTER INSERT ON clients
  FOR EACH ROW EXECUTE FUNCTION notify_new_client();

-- Function: Notify on status change
CREATE OR REPLACE FUNCTION notify_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- إشعار عند تغيير transfer_status
  IF OLD.transfer_status IS DISTINCT FROM NEW.transfer_status THEN
    -- إشعار للـ PR المعين
    IF NEW.assigned_to_pr IS NOT NULL THEN
      INSERT INTO notifications (
        type,
        title,
        message,
        recipient_id,
        related_entity_id,
        related_entity_type,
        action_url
      )
      VALUES (
        'status_update',
        'تحديث حالة العميل',
        'تم تحديث حالة العميل ' || NEW.name || ' إلى: ' || NEW.transfer_status,
        NEW.assigned_to_pr,
        NEW.id,
        'client',
        '/clients/' || NEW.id
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_notify_status_change
  AFTER UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION notify_status_change();

-- ========================================
-- COMMENTS (للتوثيق)
-- ========================================

COMMENT ON TABLE users IS 'جدول المستخدمين - يحتوي على 9 أدوار مختلفة';
COMMENT ON TABLE clients IS 'جدول العملاء - الجدول الأساسي في النظام';
COMMENT ON TABLE notifications IS 'جدول الإشعارات - يدعم Real-time updates';
COMMENT ON TABLE attendance_records IS 'جدول الحضور والانصراف';

-- ========================================
-- SUCCESS MESSAGE
-- ========================================

DO $$
BEGIN
  RAISE NOTICE '✅ Database schema created successfully!';
  RAISE NOTICE '📊 Total tables: 13';
  RAISE NOTICE '🔒 RLS policies will be created next';
END $$;
