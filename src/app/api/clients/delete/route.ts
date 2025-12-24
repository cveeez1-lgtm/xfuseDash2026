import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerClient();

    // Check if user is authenticated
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
        { error: 'غير مصرح', message: 'يجب أن تكون مديراً لحذف العملاء' },
        { status: 403 }
      );
    }

    // Get client ID from request body
    const body = await request.json();
    const { clientId } = body;

    if (!clientId) {
      return NextResponse.json(
        { error: 'بيانات ناقصة', message: 'معرف العميل مطلوب' },
        { status: 400 }
      );
    }

    // Delete the client
    const { error: deleteError } = await supabase
      .from('clients')
      .delete()
      .eq('id', clientId);

    if (deleteError) {
      console.error('Error deleting client:', deleteError);
      return NextResponse.json(
        { error: 'فشل حذف العميل', message: deleteError.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'تم حذف العميل بنجاح',
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error deleting client:', error);
    return NextResponse.json(
      { error: 'خطأ في الخادم', message: error.message },
      { status: 500 }
    );
  }
}
