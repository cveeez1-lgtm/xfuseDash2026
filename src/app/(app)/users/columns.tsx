'use client';

import { ColumnDef } from '@tanstack/react-table';
import { User } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Edit, Trash2, UserCheck, UserX } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

const roleLabels: Record<string, string> = {
  admin: 'مدير',
  moderator: 'مشرف',
  pr: 'علاقات عامة',
  market_researcher: 'باحث تسويقي',
  creative: 'كريتيف',
  content: 'صانع محتوى',
  designer: 'مصمم',
  media_buyer: 'ميديا باير',
  team_leader: 'قائد فريق',
};

const roleColors: Record<string, 'default' | 'destructive' | 'outline' | 'secondary'> = {
  admin: 'destructive',
  moderator: 'destructive',
  pr: 'default',
  market_researcher: 'secondary',
  creative: 'secondary',
  content: 'secondary',
  designer: 'secondary',
  media_buyer: 'default',
  team_leader: 'outline',
};

export const columns: ColumnDef<User>[] = [
  {
    accessorKey: 'name',
    header: 'الاسم',
    cell: ({ row }) => {
      const user = row.original;
      const initials = user.name
        ? user.name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
        : 'N/A';

      return (
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarImage src={user.photo_url || undefined} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium">{user.name || 'بدون اسم'}</div>
            <div className="text-sm text-muted-foreground">{user.email}</div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: 'role',
    header: 'الدور',
    cell: ({ row }) => {
      const role = row.getValue('role') as string;
      return (
        <Badge variant={roleColors[role] || 'outline'}>
          {roleLabels[role] || role}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'phone',
    header: 'رقم الجوال',
    cell: ({ row }) => {
      const phone = row.getValue('phone') as string;
      return phone ? (
        <a
          href={`tel:${phone}`}
          className="text-primary hover:underline"
          dir="ltr"
        >
          {phone}
        </a>
      ) : (
        <span className="text-muted-foreground">-</span>
      );
    },
  },
  {
    accessorKey: 'active',
    header: 'الحالة',
    cell: ({ row }) => {
      const active = row.getValue('active') as boolean;
      return (
        <Badge variant={active ? 'default' : 'secondary'}>
          {active ? (
            <>
              <UserCheck className="ml-1 h-3 w-3" />
              نشط
            </>
          ) : (
            <>
              <UserX className="ml-1 h-3 w-3" />
              معطل
            </>
          )}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'created_at',
    header: 'تاريخ الانضمام',
    cell: ({ row }) => {
      const date = new Date(row.getValue('created_at'));
      return (
        <span className="text-sm text-muted-foreground">
          {format(date, 'dd MMMM yyyy', { locale: ar })}
        </span>
      );
    },
  },
  {
    id: 'actions',
    cell: ({ row, table }) => {
      const user = row.original;
      const meta = table.options.meta as any;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">فتح القائمة</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>الإجراءات</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => meta?.onEdit?.(user)}>
              <Edit className="ml-2 h-4 w-4" />
              تعديل
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => meta?.onToggleStatus?.(user)}
              className={
                user.active ? 'text-orange-600' : 'text-green-600'
              }
            >
              {user.active ? (
                <>
                  <UserX className="ml-2 h-4 w-4" />
                  تعطيل الحساب
                </>
              ) : (
                <>
                  <UserCheck className="ml-2 h-4 w-4" />
                  تفعيل الحساب
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => meta?.onDelete?.(user)}
              className="text-red-600"
            >
              <Trash2 className="ml-2 h-4 w-4" />
              حذف
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
