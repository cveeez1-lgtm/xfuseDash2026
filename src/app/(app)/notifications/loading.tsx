import { NotificationSkeleton } from '@/components/ui/skeletons';

export default function NotificationsLoading() {
  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="h-8 w-36 bg-muted animate-pulse rounded mb-2" />
          <div className="h-4 w-52 bg-muted animate-pulse rounded" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-24 bg-muted animate-pulse rounded" />
          <div className="h-10 w-24 bg-muted animate-pulse rounded" />
        </div>
      </div>
      <NotificationSkeleton count={8} />
    </div>
  );
}
