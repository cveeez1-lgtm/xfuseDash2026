import { useState, useEffect, useCallback } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import type { NotificationPreferences } from '@/lib/types';
import { toast } from '@/hooks/use-toast';

export interface UseNotificationPreferencesResult {
  preferences: NotificationPreferences | null;
  isLoading: boolean;
  error: Error | null;
  updatePreferences: (updates: Partial<NotificationPreferences>) => Promise<boolean>;
  refetch: () => Promise<void>;
}

export function useNotificationPreferences(userId: string): UseNotificationPreferencesResult {
  const supabase = createBrowserClient();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchPreferences = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (fetchError) {
        // If no preferences exist, create default ones
        if (fetchError.code === 'PGRST116') {
          const { data: newPrefs, error: insertError } = await supabase
            .from('notification_preferences')
            .insert([{ user_id: userId }])
            .select()
            .single();

          if (insertError) throw insertError;
          setPreferences(newPrefs);
        } else {
          throw fetchError;
        }
      } else {
        setPreferences(data);
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      console.error('Error fetching notification preferences:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId, supabase]);

  const updatePreferences = useCallback(async (updates: Partial<NotificationPreferences>) => {
    try {
      const { error: updateError } = await supabase
        .from('notification_preferences')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (updateError) throw updateError;

      // Optimistic update
      setPreferences(prev => prev ? { ...prev, ...updates } : null);

      toast({
        title: 'نجح',
        description: 'تم حفظ التفضيلات بنجاح',
      });

      return true;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('Error updating notification preferences:', error);
      
      toast({
        title: 'خطأ',
        description: 'فشل حفظ التفضيلات',
        variant: 'destructive',
      });

      return false;
    }
  }, [userId, supabase]);

  useEffect(() => {
    fetchPreferences();
  }, [fetchPreferences]);

  return {
    preferences,
    isLoading,
    error,
    updatePreferences,
    refetch: fetchPreferences,
  };
}
