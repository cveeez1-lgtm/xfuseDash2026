import { TableSkeleton } from '@/components/ui/skeletons';

export default function UsersLoading() {
  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="h-8 w-40 bg-muted animate-pulse rounded mb-2" />
          <div className="h-4 w-56 bg-muted animate-pulse rounded" />
        </div>
        <div className="h-10 w-36 bg-muted animate-pulse rounded" />
      </div>
      <div className="bg-card rounded-lg border">
        <TableSkeleton rows={8} columns={6} />
      </div>
    </div>
  );
}
