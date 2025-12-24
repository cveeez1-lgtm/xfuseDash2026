// Check if notifications table exists
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const env = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
const url = env.match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/)?.[1]?.trim();
const key = env.match(/SUPABASE_SERVICE_ROLE_KEY=(.+)/)?.[1]?.trim();

const supabase = createClient(url, key);

async function checkNotifications() {
  console.log('Checking notifications table...');
  
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .limit(1);
  
  if (error) {
    console.log('Error:', error.message);
    console.log('\nThe notifications table does not exist or has issues.');
    console.log('Please run sql/notifications-system.sql in Supabase SQL Editor.');
  } else {
    console.log('Notifications table exists!');
    console.log('Sample data:', data);
  }
}

checkNotifications();
