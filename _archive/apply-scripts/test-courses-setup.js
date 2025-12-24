const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testSetup() {
  console.log('\n🔍 Testing Courses System Setup...\n');

  // 1. Test courses table
  console.log('1️⃣ Testing courses table...');
  const { data: courses, error: coursesError } = await supabase
    .from('courses')
    .select('*')
    .limit(1);

  if (coursesError) {
    console.log('   ❌ courses table error:', coursesError.message);
  } else {
    console.log('   ✅ courses table exists');
  }

  // 2. Test course_enrollments table
  console.log('\n2️⃣ Testing course_enrollments table...');
  const { data: enrollments, error: enrollmentsError } = await supabase
    .from('course_enrollments')
    .select('*')
    .limit(1);

  if (enrollmentsError) {
    console.log('   ❌ course_enrollments table error:', enrollmentsError.message);
  } else {
    console.log('   ✅ course_enrollments table exists');
  }

  // 3. Test storage bucket
  console.log('\n3️⃣ Testing storage bucket...');
  const { data: buckets, error: bucketsError } = await supabase
    .storage
    .listBuckets();

  if (!bucketsError) {
    const bucket = buckets.find(b => b.name === 'course_images');
    if (bucket) {
      console.log('   ✅ course_images bucket exists');
    } else {
      console.log('   ❌ course_images bucket NOT found');
      console.log('   Available buckets:', buckets.map(b => b.name).join(', '));
    }
  } else {
    console.log('   ❌ Error listing buckets:', bucketsError.message);
  }

  // 4. Test current user
  console.log('\n4️⃣ Getting current user info...');
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (user) {
    console.log('   ✅ Auth user found:', user.id);

    const { data: userData, error: dbError } = await supabase
      .from('users')
      .select('id, name, role, uid')
      .eq('uid', user.id)
      .single();

    if (userData) {
      console.log('   ✅ User in database:');
      console.log('      Name:', userData.name);
      console.log('      Role:', userData.role);
      console.log('      UID:', userData.uid);
      console.log('      ID:', userData.id);
    } else {
      console.log('   ❌ User not found in database');
      if (dbError) console.log('      Error:', dbError.message);
    }
  } else {
    console.log('   ⚠️  No authenticated user (use service key)');
  }

  console.log('\n========================================\n');
}

testSetup().catch(console.error);
