// Disable RLS on tasks table using Supabase Management API
const https = require('https');
const fs = require('fs');
const path = require('path');

// Read environment variables
const envContent = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
const url = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/)?.[1]?.trim();
const serviceKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.+)/)?.[1]?.trim();

const projectRef = url.match(/https:\/\/(.+)\.supabase\.co/)?.[1];

async function checkAndFixTasks() {
  const { createClient } = await import('@supabase/supabase-js');
  
  // Use service role key to bypass RLS
  const supabase = createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  console.log('Checking tasks table...\n');

  // Try to fetch tasks with service role (bypasses RLS)
  const { data: tasks, error: fetchError } = await supabase
    .from('tasks')
    .select('*')
    .limit(10);

  if (fetchError) {
    console.error('Error fetching tasks:', fetchError.message);
    return;
  }

  console.log(`Found ${tasks?.length || 0} tasks in database:`);
  tasks?.forEach(task => {
    console.log(`  - ${task.title} (status: ${task.status}, created_by: ${task.created_by})`);
  });

  // Check users table
  console.log('\nChecking users table...');
  const { data: users, error: usersError } = await supabase
    .from('users')
    .select('id, uid, name, email')
    .limit(5);

  if (usersError) {
    console.error('Error fetching users:', usersError.message);
    return;
  }

  console.log(`Found ${users?.length || 0} users:`);
  users?.forEach(user => {
    console.log(`  - ${user.name} (id: ${user.id}, uid: ${user.uid})`);
  });

  // Check if task created_by matches any user.id
  if (tasks?.length > 0 && users?.length > 0) {
    console.log('\nChecking created_by references...');
    for (const task of tasks) {
      const matchingUser = users.find(u => u.id === task.created_by);
      if (matchingUser) {
        console.log(`  ✅ Task "${task.title}" created by ${matchingUser.name}`);
      } else {
        console.log(`  ❌ Task "${task.title}" has invalid created_by: ${task.created_by}`);
      }
    }
  }

  console.log('\n========================================');
  console.log('SOLUTION: Run this in Supabase SQL Editor:');
  console.log('========================================');
  console.log('ALTER TABLE tasks DISABLE ROW LEVEL SECURITY;');
  console.log('\nOr run the full fix-tasks-rls.sql file');
  console.log('Dashboard URL: https://supabase.com/dashboard/project/' + projectRef + '/sql/new');
}

checkAndFixTasks().catch(console.error);
