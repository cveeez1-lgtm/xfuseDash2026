import { CalendarSkeleton, StatsGridSkeleton } from '@/components/ui/skeletons';

export default function AttendanceLoading() {
  return (
    <div className="p-6 space-y-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="h-8 w-48 bg-muted animate-pulse rounded mb-2" />
          <div className="h-4 w-64 bg-muted animate-pulse rounded" />
        </div>
        <div className="h-10 w-32 bg-muted animate-pulse rounded" />
      </div>
      <StatsGridSkeleton count={4} />
      <CalendarSkeleton />
    </div>
  );
}
