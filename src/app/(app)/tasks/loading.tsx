import { TableSkeleton } from '@/components/ui/skeletons';

export default function TasksLoading() {
  return (
    <div className="flex flex-col h-full">
      {/* Header Skeleton */}
      <div className="border-b p-6">
        <div className="flex flex-col gap-4">
          {/* Title */}
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <div className="h-8 w-48 bg-muted animate-pulse rounded" />
              <div className="h-4 w-64 bg-muted animate-pulse rounded" />
            </div>
            <div className="h-10 w-32 bg-muted animate-pulse rounded" />
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-4 border rounded-lg">
                <div className="flex justify-between items-center">
                  <div className="space-y-2">
                    <div className="h-4 w-20 bg-muted animate-pulse rounded" />
                    <div className="h-8 w-12 bg-muted animate-pulse rounded" />
                  </div>
                  <div className="h-12 w-12 bg-muted animate-pulse rounded-full" />
                </div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex gap-4">
            <div className="h-10 w-64 bg-muted animate-pulse rounded" />
            <div className="h-10 w-32 bg-muted animate-pulse rounded" />
            <div className="h-10 w-40 bg-muted animate-pulse rounded" />
          </div>
        </div>
      </div>

      {/* Kanban Skeleton */}
      <div className="flex-1 overflow-hidden p-4">
        <div className="flex gap-4 h-full">
          {[1, 2, 3, 4].map((col) => (
            <div key={col} className="w-80 flex-shrink-0 bg-muted/30 rounded-lg">
              {/* Column Header */}
              <div className="p-3 border-b flex items-center gap-2">
                <div className="h-3 w-3 bg-muted animate-pulse rounded-full" />
                <div className="h-5 w-24 bg-muted animate-pulse rounded" />
              </div>
              
              {/* Cards */}
              <div className="p-2 space-y-2">
                {[1, 2, 3].map((card) => (
                  <div key={card} className="p-3 border rounded-lg bg-background space-y-3">
                    <div className="h-4 w-full bg-muted animate-pulse rounded" />
                    <div className="h-3 w-3/4 bg-muted animate-pulse rounded" />
                    <div className="flex justify-between items-center pt-2 border-t">
                      <div className="h-3 w-16 bg-muted animate-pulse rounded" />
                      <div className="h-6 w-6 bg-muted animate-pulse rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
