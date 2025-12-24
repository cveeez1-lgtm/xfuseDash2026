import { ChatSkeleton } from '@/components/ui/skeletons';

export default function GroupChatLoading() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="h-8 w-40 bg-muted animate-pulse rounded mb-2" />
        <div className="h-4 w-56 bg-muted animate-pulse rounded" />
      </div>
      <ChatSkeleton />
    </div>
  );
}
