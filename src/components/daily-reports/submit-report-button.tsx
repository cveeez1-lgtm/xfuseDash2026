'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { FileText, CheckCircle } from 'lucide-react';
import { SubmitReportDialog } from './submit-report-dialog';
import { useDailyReports } from '@/hooks/use-daily-reports';
import { createBrowserClient } from '@/lib/supabase/client';
import { Badge } from '@/components/ui/badge';

interface SubmitReportButtonProps {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  onSuccess?: () => void;
}

export function SubmitReportButton({
  variant = 'default',
  size = 'default',
  className,
  onSuccess: onSuccessProp,
}: SubmitReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [userName, setUserName] = useState('الموظف');
  const [todayReport, setTodayReport] = useState<any>(null);
  const [isFriday, setIsFriday] = useState(false);
  const { checkTodayReport } = useDailyReports();
  const supabase = createBrowserClient();

  useEffect(() => {
    // Check if today is Friday
    const today = new Date();
    setIsFriday(today.getDay() === 5);

    // Get user name
    const fetchUserName = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (authUser) {
        const { data: userData } = await supabase
          .from('users')
          .select('name')
          .eq('uid', authUser.id)
          .single();

        if (userData) {
          setUserName(userData.name);
        }
      }
    };

    fetchUserName();
  }, [supabase]);

  useEffect(() => {
    // Check if today's report is submitted
    const checkReport = async () => {
      const report = await checkTodayReport();
      setTodayReport(report);
    };

    checkReport();
  }, [checkTodayReport, open]);

  const handleSuccess = () => {
    // Refresh the report status
    checkTodayReport().then(setTodayReport);
    // Call parent's onSuccess if provided
    onSuccessProp?.();
  };

  // If Friday, show different message
  if (isFriday) {
    return (
      <Button variant="outline" size={size} className={className} disabled>
        <FileText className="ml-2 h-4 w-4" />
        اليوم جمعة
      </Button>
    );
  }

  // If already submitted today
  if (todayReport && todayReport.status === 'submitted') {
    return (
      <Button
        variant="outline"
        size={size}
        className={className}
        onClick={() => setOpen(true)}
      >
        <CheckCircle className="ml-2 h-4 w-4 text-green-600" />
        تم التسليم اليوم
        <Badge variant="secondary" className="mr-2">
          تحديث
        </Badge>
      </Button>
    );
  }

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={() => setOpen(true)}
      >
        <FileText className="ml-2 h-4 w-4" />
        تسليم التقرير اليومي
      </Button>

      <SubmitReportDialog
        open={open}
        onOpenChange={setOpen}
        userName={userName}
        onSuccess={handleSuccess}
      />
    </>
  );
}
