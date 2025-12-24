'use server';

import { createServerClient } from '@/lib/supabase/server';
import type { Client } from '@/lib/types';

export async function getClients(): Promise<Client[]> {
  const supabase = await createServerClient();

  // جلب العملاء مع بيانات مسؤول المتابعة
  const { data, error } = await supabase
    .from('clients')
    .select(`
      *,
      follow_up_owner:follow_up_owner_id(id, name, email)
    `);

  if (error) {
    console.error('Error fetching clients:', error);
    return [];
  }

  return data as Client[];
}