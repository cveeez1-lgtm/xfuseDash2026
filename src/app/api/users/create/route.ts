import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();

    // Check if user is authenticated and is admin
    const {
      data: { user: currentUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !currentUser) {
      return NextResponse.json(
        { error: 'غير مصرح', message: 'يجب تسجيل الدخول' },
        { status: 401 }
      );
    }

    // Check if current user is admin
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('uid', currentUser.id)
      .single();

    if (userError || userData?.role !== 'admin') {
      return NextResponse.json(
        { error: 'غير مصرح', message: 'يجب أن تكون مديراً لإضافة مستخدمين' },
        { status: 403 }
      );
    }

    // Get request body
    const body = await request.json();
    const { email, password, full_name, phone, role, avatar_url } = body;

    // Validate required fields
    if (!email || !password || !full_name || !role) {
      return NextResponse.json(
        { error: 'بيانات ناقصة', message: 'جميع الحقول مطلوبة' },
        { status: 400 }
      );
    }

    // Create Supabase Admin Client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    if (!supabaseServiceKey) {
      return NextResponse.json(
        { error: 'خطأ في الإعدادات', message: 'Service role key غير موجود' },
        { status: 500 }
      );
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Create auth user
    const { data: authData, error: createError } =
      await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name,
          phone,
        },
      });

    if (createError) {
      return NextResponse.json(
        { error: 'فشل إنشاء المستخدم', message: createError.message },
        { status: 400 }
      );
    }

    // Create user profile in users table using admin client
    const { error: profileError } = await adminClient.from('users').insert({
      uid: authData.user.id,
      email,
      name: full_name,
      phone: phone || null,
      role,
      photo_url: avatar_url || null,
      active: true,
    });

    if (profileError) {
      // Rollback: delete auth user
      await adminClient.auth.admin.deleteUser(authData.user.id);

      return NextResponse.json(
        { error: 'فشل إنشاء الملف الشخصي', message: profileError.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'تم إنشاء المستخدم بنجاح',
        user: {
          id: authData.user.id,
          email,
          full_name,
          phone,
          role,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'خطأ في الخادم', message: error.message },
      { status: 500 }
    );
  }
}
