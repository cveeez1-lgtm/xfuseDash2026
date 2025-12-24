// Script to create first admin user
import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables!');
  console.error('NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
  console.error('SUPABASE_SERVICE_KEY:', supabaseServiceKey ? '✓' : '✗');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function createAdminUser() {
  try {
    console.log('🚀 Creating admin user...');

    // 1. Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: 'admin@xfuse.com',
      password: 'Admin@123456',
      email_confirm: true,
    });

    if (authError) {
      console.error('❌ Error creating auth user:', authError);
      return;
    }

    console.log('✅ Auth user created:', authData.user.id);

    // 2. Insert into users table
    const { data: userData, error: userError } = await supabase
      .from('users')
      .insert({
        uid: authData.user.id,
        email: 'admin@xfuse.com',
        role: 'admin',
        name: 'System Administrator',
        active: true,
        employee_id: 'EMP001',
        job_title: 'System Administrator',
        attendance_days: 0,
        absence_days: 0,
        total_late_hours: 0,
        deduction_days: 0,
        vacation_days: 0,
      })
      .select()
      .single();

    if (userError) {
      console.error('❌ Error inserting user:', userError);
      return;
    }

    console.log('✅ User inserted into users table:', userData.id);

    // 3. Insert WhatsApp templates
    const templates = [
      {
        name: 'welcome_message',
        body: 'Welcome {{1}}! We are happy to serve you at XFuse. Our team is ready to help you achieve your marketing goals.',
        category: 'marketing',
        variables: ['name'],
        language: 'en',
        created_by: userData.id,
        is_active: true,
      },
      {
        name: 'appointment_reminder',
        body: 'Reminder: You have an appointment with {{1}} on {{2}} at {{3}}.',
        category: 'utility',
        variables: ['name', 'date', 'time'],
        language: 'en',
        created_by: userData.id,
        is_active: true,
      },
      {
        name: 'followup_message',
        body: 'Hello {{1}}, we would like to follow up on your request. Do you have any questions?',
        category: 'followup',
        variables: ['name'],
        language: 'en',
        created_by: userData.id,
        is_active: true,
      },
      {
        name: 'service_proposal',
        body: 'Hello {{1}}! We offer {{2}} services at a great price. Would you like to know more?',
        category: 'marketing',
        variables: ['name', 'service'],
        language: 'en',
        created_by: userData.id,
        is_active: true,
      },
    ];

    const { data: templatesData, error: templatesError } = await supabase
      .from('whatsapp_templates')
      .insert(templates)
      .select();

    if (templatesError) {
      console.error('❌ Error inserting templates:', templatesError);
    } else {
      console.log('✅ WhatsApp templates created:', templatesData.length);
    }

    console.log('\n✨ Setup complete!');
    console.log('📧 Email: admin@xfuse.com');
    console.log('🔑 Password: Admin@123456');
    console.log('🆔 User ID:', userData.id);
    console.log('\n👉 You can now login at: http://localhost:9002/login');
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

createAdminUser();
