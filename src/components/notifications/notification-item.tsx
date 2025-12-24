'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCheck, Trash2, ExternalLink, Archive, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';
import type { Notification } from '@/lib/types';
import { TYPE_ICONS, TYPE_LABELS, PRIORITY_COLORS, PRIORITY_LABELS } from '@/lib/constants/notification-constants';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreVertical } from 'lucide-react';

interface NotificationItemProps {
  notification: Notification;
  onClick?: (notification: Notification) => void;
  onMarkAsRead?: (notificationId: string) => void;
  onDelete?: (notificationId: string) => void;
  onArchive?: (notificationId: string) => void;
  onSnooze?: (notificationId: string, minutes: number) => void;
  compact?: boolean;
}

export function NotificationItem({
  notification,
  onClick,
  onMarkAsRead,
  onDelete,
  onArchive,
  onSnooze,
  compact = false,
}: NotificationItemProps) {
  const priority = notification.priority || 'normal';
  const state = notification.state || (notification.is_read ? 'read' : 'unread');

  const handleClick = () => {
    if (!notification.is_read && onMarkAsRead) {
      onMarkAsRead(notification.id);
    }
    if (onClick) {
      onClick(notification);
    }
  };

  const handleMarkAsRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onMarkAsRead) {
      onMarkAsRead(notification.id);
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete(notification.id);
    }
  };

  const handleArchive = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onArchive) {
      onArchive(notification.id);
    }
  };

  const handleSnooze = (e: React.MouseEvent, minutes: number) => {
    e.stopPropagation();
    if (onSnooze) {
      onSnooze(notification.id, minutes);
    }
  };

  if (compact) {
    return (
      <div
        className={`flex items-start gap-2 p-3 cursor-pointer hover:bg-accent/50 transition-colors ${
          !notification.is_read ? 'bg-accent/30' : ''
        }`}
        onClick={handleClick}
      >
        <span className="text-lg flex-shrink-0">{TYPE_ICONS[notification.type] || '🔔'}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium text-sm leading-tight line-clamp-1">{notification.title}</p>
            {!notification.is_read && (
              <div className="h-2 w-2 rounded-full bg-blue-500 flex-shrink-0 mt-1" />
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{notification.message}</p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(notification.created_at), {
                addSuffix: true,
                locale: ar,
              })}
            </span>
            {notification.action_url && <ExternalLink className="h-3 w-3 text-muted-foreground" />}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`p-4 cursor-pointer hover:bg-accent/50 transition-colors ${
        !notification.is_read ? 'border-l-4 border-l-blue-500 bg-accent/30' : ''
      } ${state === 'archived' ? 'opacity-60' : ''}`}
      onClick={handleClick}
    >
      <div className="flex items-start gap-4">
        {/* Icon */}
        <div className="text-3xl flex-shrink-0">{TYPE_ICONS[notification.type] || '🔔'}</div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-base">{notification.title}</h3>
              <Badge variant="outline" className="text-xs">
                {TYPE_LABELS[notification.type] || notification.type}
              </Badge>
              {priority !== 'normal' && (
                <Badge variant="secondary" className={`text-xs ${PRIORITY_COLORS[priority]}`}>
                  {PRIORITY_LABELS[priority]}
                </Badge>
              )}
              {!notification.is_read && <div className="h-2 w-2 rounded-full bg-blue-500" />}
              {state === 'archived' && (
                <Badge variant="outline" className="text-xs">
                  مؤرشف
                </Badge>
              )}
              {state === 'snoozed' && (
                <Badge variant="outline" className="text-xs">
                  مؤجل
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {!notification.is_read && onMarkAsRead && (
                <Button size="sm" variant="ghost" onClick={handleMarkAsRead}>
                  <CheckCheck className="h-4 w-4" />
                </Button>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="ghost" onClick={(e) => e.stopPropagation()}>
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {!notification.is_read && onMarkAsRead && (
                    <DropdownMenuItem onClick={handleMarkAsRead}>
                      <CheckCheck className="ml-2 h-4 w-4" />
                      تحديد كمقروء
                    </DropdownMenuItem>
                  )}
                  {onArchive && state !== 'archived' && (
                    <DropdownMenuItem onClick={handleArchive}>
                      <Archive className="ml-2 h-4 w-4" />
                      أرشفة
                    </DropdownMenuItem>
                  )}
                  {onSnooze && state !== 'snoozed' && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={(e) => handleSnooze(e, 60)}>
                        <Clock className="ml-2 h-4 w-4" />
                        تأجيل ساعة
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={(e) => handleSnooze(e, 1440)}>
                        <Clock className="ml-2 h-4 w-4" />
                        تأجيل يوم
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={(e) => handleSnooze(e, 10080)}>
                        <Clock className="ml-2 h-4 w-4" />
                        تأجيل أسبوع
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  {onDelete && (
                    <DropdownMenuItem onClick={handleDelete} className="text-red-600">
                      <Trash2 className="ml-2 h-4 w-4" />
                      حذف
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <p className="text-sm text-muted-foreground mb-2">{notification.message}</p>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {formatDistanceToNow(new Date(notification.created_at), {
                addSuffix: true,
                locale: ar,
              })}
            </span>
            {notification.sender_name && <span>من: {notification.sender_name}</span>}
            {notification.action_url && (
              <div className="flex items-center gap-1">
                <ExternalLink className="h-3 w-3" />
                <span>اضغط للانتقال</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
