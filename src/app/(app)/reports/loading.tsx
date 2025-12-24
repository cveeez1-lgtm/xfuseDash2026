import { StatsGridSkeleton, TableSkeleton } from '@/components/ui/skeletons';

export default function ReportsLoading() {
  return (
    <div className="p-6 space-y-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="h-8 w-48 bg-muted animate-pulse rounded mb-2" />
          <div className="h-4 w-64 bg-muted animate-pulse rounded" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-32 bg-muted animate-pulse rounded" />
          <div className="h-10 w-32 bg-muted animate-pulse rounded" />
        </div>
      </div>
      <StatsGridSkeleton count={4} />
      <div className="bg-card rounded-lg border">
        <TableSkeleton rows={6} columns={5} />
      </div>
    </div>
  );
}
