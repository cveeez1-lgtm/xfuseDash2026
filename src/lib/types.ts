// XFuse Marketing Management System - TypeScript Types
// Complete type definitions for all database tables

import type { z } from "zod";

// ========================================
// USER TYPES
// ========================================

export type UserRole =
  | 'admin'
  | 'moderator'
  | 'pr'
  | 'market_researcher'
  | 'creative'
  | 'content'
  | 'designer'
  | 'media_buyer'
  | 'team_leader';

// ========================================
// FOLLOW-UP TYPES
// ========================================

export type FollowUpStatus = 'new' | 'in_progress' | 'accepted' | 'rejected' | 'angry' | 'has_issue';
export type FollowUpPriority = 'low' | 'medium' | 'high' | 'vip';
export type ContactType = 'phone' | 'onsite_meeting' | 'online_meeting' | 'other';
export type EventStatus = 'scheduled' | 'completed' | 'canceled' | 'no_show' | 'rescheduled';
export type EventOutcome = 'interested' | 'not_interested' | 'need_thinking' | 'need_proposal' | 'closed_won' | 'closed_lost';

// Lifecycle Stage Types
export type LifecycleStage = 'lead' | 'follow_up' | 'consultation' | 'subscribed' | 'rejected';

// Interaction Types for Activity Log
export type InteractionType =
  | 'phone_call'
  | 'whatsapp_message'
  | 'onsite_visit'
  | 'online_meeting'
  | 'email'
  | 'other';

export interface FollowUpEvent {
  id: string;
  client_id: string;
  assigned_to_id: string;
  title: string;
  description?: string;
  status: EventStatus;
  contact_type: ContactType;
  start_at: string;
  end_at: string;
  is_all_day: boolean;
  location?: string;
  meeting_link?: string;
  requirements?: string[]; // قائمة المتطلبات
  reminder_before_minutes?: number;
  follow_up_status_snapshot?: string;
  outcome?: EventOutcome;
  outcome_notes?: string;
  created_at: string;
  updated_at: string;
  // Relations
  client?: Client;
  assigned_to?: User;
}

export interface ClientStatusHistory {
  id: string;
  client_id: string;
  old_status?: string;
  new_status: string;
  changed_by_id: string;
  reason?: string;
  changed_at: string;
  // Relations
  changed_by?: User;
}

export interface TimelineItem {
  id: string;
  event_type: 'event' | 'status_change';
  title: string;
  description?: string;
  happened_at: string;
  user_id?: string;
  user_name?: string;
  metadata?: any;
}

export interface FollowUpStats {
  total_events: number;
  scheduled_events: number;
  completed_events: number;
  canceled_events: number;
  overdue_events: number;
  conversion_rate: number;
  total_clients: number;
  new_clients: number;
  accepted_clients: number;
  rejected_clients: number;
}

export interface TeamMemberStats {
  user_id: string;
  user_name: string;
  total_events: number;
  completed_events: number;
  pending_events: number;
  overdue_events: number;
  conversion_rate: number;
}

export interface User {
  id: string;
  uid: string;
  email: string;
  role: UserRole;
  name: string;
  created_at: string;
  active: boolean;
  photo_url?: string;
  phone?: string;
  address?: string;
  courses?: string[];
  salary?: number;
  attendance_days: number;
  absence_days: number;
  total_late_hours: number;
  deduction_days: number;
  direct_manager_id?: string;
  job_title?: string;
  joined_at?: string;
  vacation_days: number;
  vacation_balance?: number;
  sick_leave_balance?: number;
  employee_id?: string;
  last_check_in_id?: string;
  updated_at: string;
}

// Simplified user type for dropdowns and lists
export type UserBasic = Pick<User, 'id' | 'name' | 'role' | 'email'>;

// ========================================
// ATTENDANCE TYPES
// ========================================

export type WorkLocation = 'office' | 'remote' | 'client_visit';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'leave';
export type LeaveType = 'sick' | 'vacation' | 'personal' | 'emergency';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';
export type AdjustmentType = 'manual_check_in' | 'manual_check_out' | 'correction' | 'override';

export interface AttendanceRecord {
  id: string;
  user_id: string;
  check_in_time: string;
  check_out_time?: string;
  date: string;
  status: 'checked_in' | 'checked_out';
  late_minutes: number;
  work_duration?: string;
  office_status?: 'verified' | 'unverified';
  created_at: string;
  updated_at: string;
}

export interface Attendance {
  id: string;
  user_id: string;
  date: string;
  check_in?: string;
  check_out?: string;
  status: AttendanceStatus;
  work_location?: WorkLocation;
  late_minutes: number;
  overtime_minutes: number;
  is_late: boolean;
  auto_checkout: boolean;
  work_hours?: string;
  regular_hours?: string;
  overtime_hours?: string;
  points: number;
  notes?: string;
  // Location fields
  check_in_latitude?: number;
  check_in_longitude?: number;
  check_in_address?: string;
  check_in_accuracy?: number;
  check_out_latitude?: number;
  check_out_longitude?: number;
  check_out_address?: string;
  check_out_accuracy?: number;
  created_at: string;
  updated_at: string;
  user?: User;
}

export interface Shift {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  check_in_window_start: string;
  check_in_window_end: string;
  check_out_time: string;
  auto_checkout_time: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserShift {
  id: string;
  user_id: string;
  shift_id: string;
  effective_from: string;
  effective_to?: string;
  created_at: string;
  shift?: Shift;
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  end_date?: string;
  description?: string;
  type?: 'religious' | 'national' | 'company' | 'other';
  is_recurring?: boolean;
  created_at: string;
  created_by?: string;
}

export interface LeaveRequest {
  id: string;
  user_id: string;
  start_date: string;
  end_date: string;
  type: LeaveType;
  reason?: string;
  status: LeaveStatus;
  days_count?: number;
  reviewed_by?: string;
  reviewed_at?: string;
  created_at: string;
  updated_at: string;
  user?: User;
  reviewer?: User;
}

export interface AttendanceAdjustment {
  id: string;
  attendance_id: string;
  adjusted_by: string;
  adjustment_type: AdjustmentType;
  reason: string;
  old_check_in?: string;
  new_check_in?: string;
  old_check_out?: string;
  new_check_out?: string;
  created_at: string;
  adjuster?: User;
}

export interface AttendancePoints {
  id: string;
  user_id: string;
  points: number;
  reason: string;
  date: string;
  created_at: string;
}

export interface AttendanceStats {
  total_hours_this_week: number;
  total_hours_last_week: number;
  total_hours_this_month: number;
  total_hours_last_month: number;
  absence_days_this_month: number;
  late_count_this_month: number;
  on_time_count_this_month: number;
  total_points: number;
  overtime_hours_this_month: number;
}

export interface AttendanceSettings {
  id: string;
  organization_id?: string;
  check_in_start_time: string;
  check_in_end_time: string;
  shift_start_time: string;
  shift_end_time: string;
  late_threshold_minutes: number;
  early_checkout_threshold_minutes: number;
  overtime_start_minutes: number;
  work_days: number[];
  auto_checkout_enabled: boolean;
  auto_checkout_time: string;
  updated_by?: string;
  updated_at?: string;
  created_at?: string;
}

export interface TeamAttendanceStats {
  punctuality_rate: number;
  absence_rate: number;
  remote_work_rate: number;
  office_work_rate: number;
  client_visit_rate: number;
  average_overtime_hours: number;
  employees_at_risk: {
    user_id: string;
    user_name: string;
    risk_type: 'excessive_overtime' | 'working_off_days' | 'frequent_absences';
    metric_value: number;
  }[];
}

export interface PayrollExportData {
  user_id: string;
  user_name: string;
  employee_id?: string;
  total_regular_hours: number;
  total_overtime_hours: number;
  total_absence_days: number;
  total_paid_leave_days: number;
  total_unpaid_leave_days: number;
  late_days: number;
  total_points: number;
  month: string;
  year: number;
}

// ========================================
// TRANSACTION TYPES
// ========================================

export interface Transaction {
  id: string;
  user_id: string;
  type: 'bonus' | 'deduction';
  amount: number;
  reason: string;
  added_by_id: string;
  added_by_name: string;
  created_at: string;
}

// ========================================
// CLIENT TYPES
// ========================================

export interface BasicInfo {
  name?: string;
  email?: string;
  address?: string;
  notes?: string;
}

export interface ImportantClientData {
  // 1️⃣ بيانات أساسية عن العميل
  client_type_category?: string;
  brand_name?: string;
  contact_position?: string;
  email?: string;
  preferred_channel?: string;
  preferred_language?: string;
  how_heard?: string;

  // 2️⃣ بيانات النشاط التجاري
  country?: string;
  city?: string;
  business_model?: string;
  project_stage?: string;
  business_description?: string;
  top_products?: string;
  average_price?: string;

  // 3️⃣ الأهداف التسويقية الرئيسية
  marketing_goal?: string;
  success_metric?: string;
  expected_timeline?: string;
  marketing_challenge?: string;

  // 4️⃣ الجمهور المستهدف
  customer_types?: string;
  age_range?: string;
  gender?: string;
  geographic_target?: string;
  income_level?: string;
  buyer_persona?: string;

  // 5️⃣ الوجود الرقمي الحالي
  has_website?: string;
  website_url?: string;
  has_ecommerce?: string;
  social_accounts?: string;
  social_links?: string;
  monthly_ad_budget?: string;
  previous_agency?: string;
  previous_agency_feedback?: string;

  // 6️⃣ الهوية البصرية والمحتوى
  has_logo?: string;
  has_brand_guide?: string;
  brand_tone?: string;
  brand_examples?: string;

  // 7️⃣ المنافسين وتميّز المشروع
  top_competitors?: string;
  competitor_links?: string;
  usp?: string;
  price_comparison?: string;

  // 8️⃣ تفاصيل تشغيلية
  branch_address?: string;
  working_hours?: string;
  has_delivery?: string;
  delivery_areas?: string;
  peak_seasons?: string;

  // 9️⃣ استلام تقرير البحث المجاني
  report_delivery_method?: string;
  best_contact_time?: string;
  data_consent?: boolean;
  additional_notes?: string;
}

export interface Appointment {
  id?: string;
  date: string;
  time: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
  notes?: string;
  created_at?: string;
}

export interface ServiceRequest {
  marketResearch: boolean;
  content: boolean;
  creative: boolean;
  ads?: boolean;
}

export interface OfferedService {
  id: string;
  name: string;
  price: number;
  duration: string;
  description?: string;
}

export interface MarketResearchFile {
  id?: string;
  fileName: string;
  fileUrl: string;
  uploadedAt: string;
  uploadedBy: string;
  uploadedByName?: string;
  category: 'creative' | 'copywriter' | 'media_buyer' | 'manager' | 'client';
  fileSize?: number;
  fileType?: string;
  notes?: string;
}

export interface CalendarEntry {
  id: string;
  date: string;
  platform: 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'tiktok' | 'youtube';
  format: 'image' | 'video' | 'carousel' | 'reel' | 'story' | 'text';
  postGoal: string;
  contentPillar: string;
  title: string;
  caption: string;
  cta?: string;
  hashtags?: string[];
  designerId?: string;
  writerId?: string;
  approvalStatus: 'pending' | 'approved' | 'rejected' | 'revision';
  mediaUrls?: string[];
  performanceMetrics?: {
    likes?: number;
    comments?: number;
    shares?: number;
    reach?: number;
    engagement?: number;
  };
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface GeneratedAsset {
  id: string;
  idea: string;
  prompt: string;
  url: string;
  aspect: '1:1' | '4:5' | '9:16' | '16:9';
  generated_at?: string;
  model?: string;
}

export interface ContentTask {
  id?: string;
  title: string;
  description?: string;
  dueDate: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  assignedTo: string;
  assignedToName?: string;
  priority?: 'low' | 'medium' | 'high';
  created_at?: string;
  completed_at?: string;
}

export interface MediaPlan {
  status: 'draft' | 'active' | 'paused' | 'completed';
  channels: string[];
  budget: number;
  objective: string;
  startDate?: string;
  endDate?: string;
  notes?: string;
}

export interface Campaign {
  id: string;
  name: string;
  platform: 'meta' | 'google' | 'tiktok' | 'snapchat' | 'twitter' | 'linkedin';
  objective: string;
  budget: number;
  dailyBudget?: number;
  startDate: string;
  endDate?: string;
  status: 'draft' | 'active' | 'paused' | 'completed' | 'cancelled';

  // Audience
  audience?: {
    age?: [number, number];
    gender?: 'all' | 'male' | 'female';
    language?: string[];
    interests?: string[];
    location?: string[];
  };

  // Creative
  creative?: {
    adType?: string;
    primaryText?: string;
    headline?: string;
    cta?: string;
    mediaUrl?: string;
  };

  // Performance
  performance?: {
    impressions?: number;
    clicks?: number;
    spend?: number;
    conversions?: number;
    cpm?: number;
    cpc?: number;
    ctr?: number;
    roas?: number;
  };

  // Advanced
  placements?: string[];
  dayparting?: any;
  frequencyCap?: number;
  abTests?: any[];
  conversionEvents?: string[];
  pixelId?: string;

  created_at?: string;
  updated_at?: string;
}

export interface CreativeAsset {
  id: string;
  title: string;
  description?: string;
  file_url: string;
  file_name: string;
  file_type: 'image' | 'video' | 'design';
  created_at: string;
  created_by?: string;
}

export interface FinalAgreement {
  approved: boolean;
  approvedAt?: string;
  approvedBy?: string;
  duration?: string;
  agreedPrice?: number;
  paymentPlan?: {
    type: 'monthly' | 'quarterly' | 'yearly' | 'one_time';
    installments?: number;
    amount?: number;
  };
  startDate?: string;
  endDate?: string;
  terms?: string;
  contractUrl?: string;
}

export interface OperationalData {
  projectManager?: string;
  teamMembers?: string[];
  startDate?: string;
  endDate?: string;
  deliverySchedule?: string;
  communicationPlan?: string;
  reportingFrequency?: 'daily' | 'weekly' | 'monthly';
}

export interface LeadInfo {
  source?: string;
  referredBy?: string;
  leadScore?: number;
  initialContact?: string;
  notes?: string;
}

export interface ScopeOfWork {
  services?: string[];
  deliverables?: string[];
  timeline?: string;
  responsibilities?: {
    client?: string[];
    agency?: string[];
  };
}

export interface KPI {
  name: string;
  target: number;
  current?: number;
  unit: string;
}

export interface AccessCredential {
  platform: string;
  username?: string;
  password?: string;
  url?: string;
  notes?: string;
  hasAccess?: boolean;
}

export interface OnboardingInfo {
  kickoffDate?: string;
  kickoffNotes?: string;
  brandGuidelines?: string;
  targetAudience?: string;
  competitors?: string[];
  uniqueSellingPoints?: string[];
  brandVoice?: string;
  dosDonts?: {
    dos?: string[];
    donts?: string[];
  };
}

export interface RiskManagement {
  identifiedRisks?: {
    risk: string;
    severity: 'low' | 'medium' | 'high';
    mitigation: string;
  }[];
  contingencyPlan?: string;
}

export interface QualityAssurance {
  reviewProcess?: string;
  approvalWorkflow?: string[];
  qualityChecklist?: string[];
  feedbackMechanism?: string;
}

export interface ClientTicket {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  createdBy: string;
  createdByName?: string;
  assignedTo?: string;
  assignedToName?: string;
  created_at: string;
  resolved_at?: string;
}

export interface ActivityLogEntry {
  id: string;
  action: string;
  performedBy: string;
  performedByName?: string;
  timestamp: string;
  details?: string;
  changes?: any;
  // For interaction entries
  interaction_type?: InteractionType;
  outcome?: EventOutcome;
  outcome_notes?: string;
}

export interface Review {
  id: string;
  rating: number;
  notes: string;
  reviewerId: string;
  reviewerName?: string;
  createdAt: string;
  department?: string;
}

export interface GeneralNote {
  id: string;
  text: string;
  userId: string;
  userName: string;
  createdAt: string;
  department: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  business_name?: string;
  business_field?: string;
  moderator_id?: string;
  social_media_links?: string;
  transfer_date?: string;
  status?: 'pending' | 'in_progress' | 'under_review' | 'completed';
  registered_by: string;
  registered_at: string;
  created_at: string;
  updated_at: string;

  // Client type
  client_type?: 'quick' | 'important';
  important_data?: ImportantClientData;

  // Follow-up fields
  follow_up_status?: FollowUpStatus;
  follow_up_priority?: FollowUpPriority;
  follow_up_owner_id?: string;
  follow_up_owner?: {
    id: string;
    name: string;
    email: string;
  };
  first_contact_at?: string;
  last_follow_up_at?: string;
  next_follow_up_at?: string;

  // Lifecycle Stage fields (NEW)
  lifecycle_stage?: LifecycleStage;
  rejection_reason?: string;
  next_follow_up_date?: string;

  // Pipeline & Deal fields (NEW)
  pipeline_stage?: PipelineStage;
  pipeline_notes?: string;

  // Nested objects
  basic_info?: BasicInfo;
  assigned_to_pr?: string;
  pr_status?: 'pending' | 'in_progress' | 'under_review' | 'completed';
  pr_appointments?: Appointment[];
  transfer_status?: 'active' | 'bad_client' | 'approved' | 'converted';
  service_requests: ServiceRequest;
  offered_services?: OfferedService[];
  market_research_files?: MarketResearchFile[];
  researcher_comments?: string;
  research_status?: 'pending' | 'in_progress' | 'completed';
  market_research_summary?: string;
  creative_status?: 'in_progress' | 'completed' | 'cancelled';
  creative_notes?: string;
  creative_assets?: CreativeAsset[];
  content_calendar?: CalendarEntry[];
  writing_responsible?: string;
  assigned_creative?: string;
  generated_assets?: GeneratedAsset[];
  content_status?: 'pending' | 'in_progress' | 'completed';
  content_tasks?: ContentTask[];
  media_buyer_id?: string;
  media_plan?: MediaPlan;
  campaigns?: Campaign[];
  final_agreement?: FinalAgreement;
  operational_data?: OperationalData;
  lead_info?: LeadInfo;
  scope_of_work?: ScopeOfWork;
  kpis?: KPI[];
  access_credentials?: AccessCredential[];
  onboarding_info?: OnboardingInfo;
  risk_management?: RiskManagement;
  quality_assurance?: QualityAssurance;
  client_tickets?: ClientTicket[];
  activity_log?: ActivityLogEntry[];
  reviews?: Review[];
  general_notes?: GeneralNote[];
}

// ========================================
// NOTIFICATION TYPES
// ========================================

export interface Notification {
  id: string;
  type: 'new_client' | 'task_assigned' | 'status_update' | 'system' | 'message' | 'reminder';
  title: string;
  message: string;
  user_id: string;  // Changed from recipient_id
  recipient_role?: string;
  is_read: boolean;  // Changed from read
  created_at: string;
  read_at?: string;
  reference_id?: string;  // Changed from related_entity_id
  reference_type?: 'client' | 'task' | 'user';  // Changed from related_entity_type
  action_url?: string;
  actor_id?: string;  // Changed from sender_id
  sender_name?: string;
  priority?: 'low' | 'normal' | 'high' | 'critical';
  state?: 'unread' | 'read' | 'archived' | 'snoozed';
  metadata?: any;
}

export interface NotificationPreferences {
  id: string;
  user_id: string;
  in_app_enabled: boolean;
  email_enabled: boolean;
  push_enabled: boolean;
  new_client_enabled: boolean;
  task_assigned_enabled: boolean;
  status_update_enabled: boolean;
  message_enabled: boolean;
  reminder_enabled: boolean;
  system_enabled: boolean;
  digest_frequency?: 'none' | 'daily' | 'weekly';
  quiet_hours_start?: string;
  quiet_hours_end?: string;
  created_at: string;
  updated_at: string;
}

// ========================================
// COURSE TYPES
// ========================================

export interface Course {
  id: string;
  name: string;
  link?: string;
  notes?: string;
  duration?: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  assigned_to: string;
  assigned_dept: string;
  created_at: string;
  created_by: string;
  started_at?: string;
  completed_at?: string;
  time_spent_seconds: number;
}

// ========================================
// ACCOUNT TYPES
// ========================================

export interface Account {
  id: string;
  email: string;
  password?: string;
  website_url: string;
  website_image_url?: string;
  subscription_duration?: string;
  subscription_price?: number;
  notes?: string;
  created_at: string;
  created_by: string;
}

// ========================================
// FINANCIAL SYSTEM TYPES
// ========================================

// Deal Stage Types
export type DealStage =
  | 'lead'          // عميل محتمل
  | 'qualified'     // عميل مؤهل
  | 'proposal'      // تم إرسال عرض سعر
  | 'negotiation'   // قيد التفاوض
  | 'won'           // تم الفوز بالصفقة
  | 'lost';         // خسارة الصفقة

export type RejectionCategory =
  | 'price'
  | 'competitor'
  | 'timing'
  | 'quality'
  | 'budget'
  | 'no_need'
  | 'other';

export type PipelineStage =
  | 'new'                   // عميل جديد
  | 'contacted'             // تم التواصل معه
  | 'gathering_info'        // قيد جمع المعلومات
  | 'awaiting_info'         // في انتظار معلومات إضافية
  | 'proposal_sent'         // تم إرسال عرض سعر
  | 'negotiation'           // قيد التفاوض
  | 'deal_agreed'           // تم الاتفاق - بانتظار الدفع
  | 'active_client'         // عميل نشط
  | 'completed'             // مكتمل
  | 'cancelled';            // ملغي/مرفوض

// صفقة العميل
export interface ClientDeal {
  id: string;
  client_id: string;
  deal_name: string;
  expected_value: number;
  currency: string;
  deal_stage?: DealStage;
  pipeline_stage: PipelineStage;
  probability?: number; // 0-100
  expected_close_date?: string;
  actual_close_date?: string;
  description?: string;
  rejection_reason?: string;
  notes?: string;
  created_by?: string;
  assigned_to?: string;
  created_at: string;
  updated_at: string;
  // Relations
  client?: Client;
  assigned_user?: User;
}

// حالة الفاتورة
export type InvoiceStatus = 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled';

// الفاتورة
export interface ClientInvoice {
  id: string;
  client_id: string;
  deal_id?: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  total_amount: number;
  paid_amount: number;
  remaining_amount: number;
  status: InvoiceStatus;
  approval_status?: 'pending_approval' | 'approved' | 'rejected';
  approved_by?: string;
  approved_at?: string;
  rejected_by?: string;
  rejected_at?: string;
  rejection_reason?: string;
  payment_screenshot_url?: string;
  payment_screenshot_uploaded_at?: string;
  payment_screenshot_uploaded_by?: string;
  payment_terms?: string;
  notes?: string;
  currency: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  // Relations
  client?: Client;
  deal?: ClientDeal;
  items?: InvoiceItem[];
  payments?: InvoicePayment[];
  attachments?: InvoiceAttachment[];
}

// تصنيف الخدمات
export type ServiceCategory =
  | 'ads'              // الإعلانات الممولة
  | 'content'          // كتابة المحتوى
  | 'design'           // التصميم
  | 'social_media'     // إدارة الصفحات
  | 'strategy'         // الاستراتيجية والبحث
  | 'video'            // إنتاج الفيديو
  | 'seo'              // تحسين محركات البحث
  | 'email_marketing'  // التسويق بالبريد
  | 'consulting'       // الاستشارات
  | 'other';           // أخرى

// بند الفاتورة
export interface InvoiceItem {
  id: string;
  invoice_id: string;
  service_id?: string;
  description: string;
  category: ServiceCategory;
  quantity: number;
  unit_price: number;
  total_price: number;
  budget_allocation?: number; // نسبة من الميزانية
  notes?: string;
  created_at: string;
}

// طريقة الدفع
export type PaymentMethod =
  | 'cash'
  | 'bank_transfer'
  | 'check'
  | 'credit_card'
  | 'paypal'
  | 'other';

// الدفعة
export interface InvoicePayment {
  id: string;
  invoice_id: string;
  payment_date: string;
  amount: number;
  payment_method: PaymentMethod;
  transaction_reference?: string;
  notes?: string;
  received_by?: string;
  created_at: string;
  created_by?: string;
  // Relations
  receiver?: User;
  attachments?: InvoiceAttachment[];
}

// نوع المرفق
export type AttachmentType =
  | 'invoice_copy'      // نسخة من الفاتورة
  | 'payment_receipt'   // إيصال دفع
  | 'screenshot'        // لقطة شاشة
  | 'contract'          // عقد
  | 'proposal'          // عرض سعر
  | 'other';            // أخرى

// مرفق الفاتورة
export interface InvoiceAttachment {
  id: string;
  invoice_id: string;
  payment_id?: string;
  file_name: string;
  file_url: string;
  file_type: string;
  file_size?: number;
  attachment_type: AttachmentType;
  uploaded_by?: string;
  uploaded_at: string;
  notes?: string;
  // Relations
  uploader?: User;
}

// حالة الخدمة
export type ServiceStatus = 'pending' | 'active' | 'paused' | 'completed' | 'cancelled';

// خدمة العميل
export interface ClientService {
  id: string;
  client_id: string;
  service_name: string;
  service_category: string;
  description?: string;
  price: number;
  duration?: string;
  status: ServiceStatus;
  start_date?: string;
  end_date?: string;
  assigned_to?: string;
  department?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  // Relations
  client?: Client;
  assigned_user?: User;
}

// نوع التذكير
export type ReminderType = 'automatic' | 'manual';
export type ReminderStatus = 'pending' | 'sent' | 'dismissed';

// تذكير الدفع
export interface PaymentReminder {
  id: string;
  invoice_id: string;
  reminder_date: string;
  reminder_type: ReminderType;
  days_before_due?: number;
  status: ReminderStatus;
  sent_at?: string;
  sent_by?: string;
  notes?: string;
  created_at: string;
  // Relations
  invoice?: ClientInvoice;
}

// إحصائيات مالية
export interface FinancialStats {
  total_deals: number;
  total_deal_value: number;
  won_deals: number;
  won_deal_value: number;
  pending_deals: number;
  pending_deal_value: number;
  total_invoices: number;
  total_invoice_value: number;
  paid_amount: number;
  pending_amount: number;
  overdue_amount: number;
  overdue_count: number;
}

// معلومات تفصيلية للفاتورة
export interface InvoiceDetails extends ClientInvoice {
  client_name: string;
  client_phone: string;
  items: InvoiceItem[];
  payments: InvoicePayment[];
  attachments: InvoiceAttachment[];
  payment_history: {
    date: string;
    amount: number;
    method: string;
    received_by_name?: string;
  }[];
}

// قائمة الخدمات المتاحة للاختيار
export const AVAILABLE_SERVICES = [
  // 1️⃣ البحث والاستراتيجية
  { id: 'market_research', name: 'بحث سوقي كامل', category: 'strategy' },
  { id: 'competitor_analysis', name: 'تحليل المنافسين', category: 'strategy' },
  { id: 'audience_analysis', name: 'تحليل الجمهور المستهدف', category: 'strategy' },
  { id: 'positioning', name: 'تحديد الـ Positioning & USP', category: 'strategy' },
  { id: 'marketing_strategy', name: 'إعداد استراتيجية تسويقية كاملة', category: 'strategy' },
  { id: 'content_plan', name: 'إعداد خطة محتوى شهرية', category: 'strategy' },

  // 2️⃣ البراندينج والمحتوى
  { id: 'brand_voice', name: 'كتابة هوية كلامية للبراند', category: 'content' },
  { id: 'copywriting', name: 'كتابة محتوى (بوستات + إعلانات)', category: 'content' },
  { id: 'video_scripts', name: 'سكريبتات فيديو / Reels / UGC', category: 'content' },
  { id: 'landing_pages', name: 'نصوص صفحات الهبوط', category: 'content' },

  // 3️⃣ إدارة السوشيال ميديا
  { id: 'social_management', name: 'إدارة حسابات السوشيال ميديا', category: 'social_media' },
  { id: 'content_calendar', name: 'تصميم حملات سوشيال ميديا', category: 'social_media' },
  { id: 'community_management', name: 'إدارة التعليقات والرسائل', category: 'social_media' },

  // 4️⃣ الإعلانات الممولة
  { id: 'meta_ads', name: 'إدارة الإعلانات الممولة (Facebook / Instagram)', category: 'ads' },
  { id: 'google_ads', name: 'إدارة إعلانات جوجل (Search / YouTube)', category: 'ads' },
  { id: 'tiktok_ads', name: 'إعلانات تيك توك / سناب / لينكدإن', category: 'ads' },

  // 5️⃣ Funnels والأتمتة
  { id: 'funnel_design', name: 'إعداد Funnel تسويقي وصفحة هبوط', category: 'strategy' },
  { id: 'whatsapp_marketing', name: 'حملات وتسويق عبر الواتساب', category: 'social_media' },
  { id: 'crm_setup', name: 'إعداد وإدارة CRM ومتابعة العملاء', category: 'strategy' },

  // 6️⃣ المحتوى المرئي
  { id: 'video_production', name: 'إنتاج محتوى فيديو/Reels (تخطيط + سكريبت)', category: 'video' },
  { id: 'ugc_marketing', name: 'UGC Marketing (التسويق بمحتوى العملاء)', category: 'video' },

  // 7️⃣ الاستشارات
  { id: 'consulting', name: 'استشارات تسويقية شهرية للبيزنس', category: 'consulting' },
] as const;


// ========================================
// CHAT TYPES
// ========================================

export interface Chat {
  id: string;
  name?: string;
  type: 'private' | 'group';
  participant_ids: string[];
  participants: {
    id: string;
    name: string;
    photo_url?: string;
  }[];
  last_message?: {
    text: string;
    sender_id: string;
    sender_name: string;
    created_at: string;
  };
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  text: string;
  sender_id: string;
  created_at: string;
}

export interface GlobalChatMessage {
  id: string;
  text: string;
  sender_id: string;
  created_at: string;
}

// ========================================
// APP SETTINGS TYPES
// ========================================

export interface AppSettings {
  id: string;
  dashboard_background_image?: string;
  dashboard_background_color?: string;
  company_name?: string;
  company_logo?: string;
  updated_at: string;
  updated_by?: string;
}

// ========================================
// UI TYPES
// ========================================

export type NavItem = {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label?: string;
  disabled?: boolean;
  badge?: number;
  roles?: UserRole[];
};

export type NavItemGroup = {
  title?: string;
  items: NavItem[];
};

// ========================================
// AUTH TYPES
// ========================================

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  photo_url?: string;
}

// ========================================
// FORM TYPES
// ========================================

export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  phone?: string;
}

// ========================================
// STATS TYPES (for Dashboard)
// ========================================

export interface DashboardStats {
  todayClients?: number;
  activeClients?: number;
  underReview?: number;
  profitShare?: number;
  todayTasks?: number;
  approvedClients?: number;
  totalClients?: number;
  pendingTasks?: number;
  completedTasks?: number;
  totalTasks?: number;
}

// ========================================
// PROFIT SHARE CONFIGURATION
// ========================================

export const PROFIT_SHARES: Record<UserRole, number> = {
  admin: 0.20,           // 20%
  moderator: 0.15,       // 15%
  pr: 0.10,              // 10%
  creative: 0.08,        // 8%
  designer: 0.08,        // 8%
  content: 0.05,         // 5%
  market_researcher: 0.05, // 5%
  media_buyer: 0.12,     // 12%
  team_leader: 0.15,     // 15%
};

// ========================================
// ROLE DISPLAY NAMES
// ========================================

export const ROLE_NAMES: Record<UserRole, string> = {
  admin: 'مدير النظام',
  moderator: 'مشرف',
  pr: 'علاقات عامة',
  market_researcher: 'باحث تسويق',
  creative: 'مبدع',
  content: 'كاتب محتوى',
  designer: 'مصمم',
  media_buyer: 'مشتري إعلانات',
  team_leader: 'قائد فريق',
};

// ========================================
// ROLE PERMISSIONS
// ========================================

export interface RolePermissions {
  canManageUsers: boolean;
  canManageClients: boolean;
  canDeleteClients: boolean;
  canManageAccounts: boolean;
  canManageSettings: boolean;
  canViewAllAttendance: boolean;
  canManageTransactions: boolean;
  canManageCourses: boolean;
  canViewReports: boolean;
  canExportData: boolean;
}

export const getRolePermissions = (role: UserRole): RolePermissions => {
  switch (role) {
    case 'admin':
      return {
        canManageUsers: true,
        canManageClients: true,
        canDeleteClients: true,
        canManageAccounts: true,
        canManageSettings: true,
        canViewAllAttendance: true,
        canManageTransactions: true,
        canManageCourses: true,
        canViewReports: true,
        canExportData: true,
      };
    case 'moderator':
    case 'team_leader':
      return {
        canManageUsers: false,
        canManageClients: true,
        canDeleteClients: true,
        canManageAccounts: false,
        canManageSettings: false,
        canViewAllAttendance: true,
        canManageTransactions: false,
        canManageCourses: true,
        canViewReports: true,
        canExportData: true,
      };
    default:
      return {
        canManageUsers: false,
        canManageClients: false,
        canDeleteClients: false,
        canManageAccounts: false,
        canManageSettings: false,
        canViewAllAttendance: false,
        canManageTransactions: false,
        canManageCourses: false,
        canViewReports: false,
        canExportData: false,
      };
  }
};

// ========================================
// DAILY REPORTS TYPES
// ========================================

export type DailyReportStatus = 'submitted' | 'auto_missing' | 'late_submission';

export type DayName = 'saturday' | 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday';

export interface DailyReport {
  id: string;
  user_id: string;
  report_date: string;
  report_content: string;
  status: DailyReportStatus;
  submitted_at: string;
  submission_day?: DayName;
  is_late: boolean;
  notes?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  review_notes?: string;
  created_at: string;
  updated_at: string;
  // Relations
  user?: User;
  reviewer?: User;
}

export interface DailyReportStats {
  user_id: string;
  user_name: string;
  user_role: string;
  employee_id?: string;
  total_reports: number;
  submitted_reports: number;
  missing_reports: number;
  late_submissions: number;
  submission_rate: number;
  last_report_date?: string;
  this_month_submitted: number;
  this_month_missing: number;
}

export interface DailyReportFormData {
  report_date: string;
  report_content: string;
  notes?: string;
}
