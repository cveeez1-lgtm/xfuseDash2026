'use server';

import { createServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function login(formData: z.infer<typeof loginSchema>) {
  const supabase = await createServerClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: formData.email,
    password: formData.password,
  });

  if (error) {
    throw new Error(error.message);
  }

  if (!data.session) {
    throw new Error('فشل في إنشاء الجلسة');
  }

  // Revalidate cache to ensure fresh session data
  revalidatePath('/', 'layout');
  revalidatePath('/dashboard', 'layout');

  // Redirect to dashboard
  redirect('/dashboard');
}

export async function logout() {
  const supabase = await createServerClient();
  await supabase.auth.signOut();
  return redirect('/login');
}
