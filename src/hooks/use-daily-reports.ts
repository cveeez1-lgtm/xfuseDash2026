'use client';

import { useState, useCallback } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import type { DailyReport, DailyReportFormData, DailyReportStats } from '@/lib/types';
import { format } from 'date-fns';

export function useDailyReports() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createBrowserClient();

  // Submit daily report
  const submitReport = useCallback(async (data: DailyReportFormData) => {
    try {
      setIsLoading(true);
      setError(null);

      // Get current user
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) throw new Error('غير مصرح');

      // Get user details
      const { data: userData } = await supabase
        .from('users')
        .select('id')
        .eq('uid', authUser.id)
        .single();

      if (!userData) throw new Error('المستخدم غير موجود');

      // Get day name
      const reportDate = new Date(data.report_date);
      const dayNumber = reportDate.getDay(); // 0=Sunday, 6=Saturday

      // Check if Friday (5)
      if (dayNumber === 5) {
        throw new Error('لا يمكن تسليم تقرير يوم الجمعة');
      }

      const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const submissionDay = dayNames[dayNumber];

      // Check if report already exists
      const { data: existingReport } = await supabase
        .from('daily_reports')
        .select('id')
        .eq('user_id', userData.id)
        .eq('report_date', data.report_date)
        .single();

      if (existingReport) {
        // Update existing report
        const { error: updateError } = await supabase
          .from('daily_reports')
          .update({
            report_content: data.report_content,
            notes: data.notes,
            status: 'submitted',
            submitted_at: new Date().toISOString(),
            submission_day: submissionDay,
            is_late: format(new Date(), 'yyyy-MM-dd') !== data.report_date,
          })
          .eq('id', existingReport.id);

        if (updateError) throw updateError;
      } else {
        // Insert new report
        const { error: insertError } = await supabase
          .from('daily_reports')
          .insert({
            user_id: userData.id,
            report_date: data.report_date,
            report_content: data.report_content,
            notes: data.notes,
            status: 'submitted',
            submission_day: submissionDay,
            is_late: format(new Date(), 'yyyy-MM-dd') !== data.report_date,
          });

        if (insertError) throw insertError;
      }

      return { success: true };
    } catch (err: any) {
      console.error('Error submitting report:', err);
      setError(err.message || 'فشل تسليم التقرير');
      return { success: false, error: err.message };
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  // Check if user submitted today's report
  const checkTodayReport = useCallback(async () => {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return null;

      const { data: userData } = await supabase
        .from('users')
        .select('id')
        .eq('uid', authUser.id)
        .single();

      if (!userData) return null;

      const today = format(new Date(), 'yyyy-MM-dd');

      const { data } = await supabase
        .from('daily_reports')
        .select('*')
        .eq('user_id', userData.id)
        .eq('report_date', today)
        .single();

      return data;
    } catch (err) {
      return null;
    }
  }, [supabase]);

  // Get user reports
  const getUserReports = useCallback(async (userId?: string, limit = 30) => {
    try {
      setIsLoading(true);
      setError(null);

      let query = supabase
        .from('daily_reports')
        .select('*')
        .order('report_date', { ascending: false })
        .limit(limit);

      if (userId) {
        query = query.eq('user_id', userId);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) {
        console.error('Error in getUserReports:', fetchError);
        throw fetchError;
      }

      return { data, error: null };
    } catch (err: any) {
      console.error('Error fetching reports:', err);
      setError(err.message);
      return { data: null, error: err.message };
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  // Get reports stats
  const getReportsStats = useCallback(async (userId?: string) => {
    try {
      setIsLoading(true);
      setError(null);

      let query = supabase
        .from('daily_reports_stats')
        .select('*');

      if (userId) {
        query = query.eq('user_id', userId);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) {
        console.error('Error in getReportsStats:', fetchError);
        throw fetchError;
      }

      return { data, error: null };
    } catch (err: any) {
      console.error('Error fetching stats:', err);
      setError(err.message);
      return { data: null, error: err.message };
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  return {
    submitReport,
    checkTodayReport,
    getUserReports,
    getReportsStats,
    isLoading,
    error,
  };
}
