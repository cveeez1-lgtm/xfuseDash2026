
'use client';

import type { ColumnDef } from '@tanstack/react-table';
import type { Client } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { getLifecycleStageName, getLifecycleStageVariant } from '@/lib/utils';

export const columns: ColumnDef<Client>[] = [
  {
    accessorKey: 'name',
    header: 'الاسم',
    cell: ({ row }) => {
      const client = row.original;
      const initials = client.name
        ? client.name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
        : 'N/A';

      return (
        <div className="flex items-center gap-2 sm:gap-3 min-w-[200px]">
          <Avatar className="h-8 w-8 sm:h-10 sm:w-10 shrink-0">
            <AvatarImage src={undefined} />
            <AvatarFallback className="text-xs sm:text-sm">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="font-medium text-xs sm:text-sm truncate">{client.name || 'بدون اسم'}</div>
            <div className="text-[10px] sm:text-xs text-muted-foreground truncate">{client.basic_info?.email || client.phone}</div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: 'business_name',
    header: 'اسم النشاط',
    cell: ({ row }) => {
      return <span className="text-xs sm:text-sm">{row.original.business_name || '-'}</span>;
    },
  },
  {
    accessorKey: 'lifecycle_stage',
    header: 'مرحلة العميل',
    cell: ({ row }) => {
      const stage = row.original.lifecycle_stage;
      const stageName = getLifecycleStageName(stage);
      const variant = getLifecycleStageVariant(stage);

      return (
        <Badge variant={variant} className="text-[10px] sm:text-xs whitespace-nowrap">
          {stageName}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'follow_up_owner',
    header: 'مسؤول المتابعة',
    cell: ({ row }) => {
      const owner = row.original.follow_up_owner;

      if (!owner?.name) {
        return <span className="text-xs sm:text-sm text-muted-foreground">-</span>;
      }

      const initials = owner.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

      return (
        <div className="flex items-center gap-2">
          <Avatar className="h-6 w-6 sm:h-7 sm:w-7 shrink-0">
            <AvatarFallback className="text-[10px] sm:text-xs">{initials}</AvatarFallback>
          </Avatar>
          <span className="text-xs sm:text-sm truncate max-w-[120px]">{owner.name}</span>
        </div>
      );
    },
  },
  {
    accessorKey: 'status',
    header: 'الحالة',
    cell: ({ row }) => {
      const status = row.original.status;
      let variant: 'default' | 'secondary' | 'destructive' | 'outline' = 'outline';
      if (status === 'completed') variant = 'default';
      if (status === 'in_progress') variant = 'secondary';
      return <Badge variant={variant} className="text-[10px] sm:text-xs whitespace-nowrap">{status}</Badge>;
    }
  },
  {
    accessorKey: 'transfer_status',
    header: 'حالة النقل',
     cell: ({ row }) => {
      const status = row.original.transfer_status;
      let variant: 'default' | 'secondary' | 'destructive' | 'outline' = 'outline';
      if (status === 'converted') variant = 'default';
      if (status === 'active') variant = 'secondary';
      if (status === 'bad_client') variant = 'destructive';
      return <Badge variant={variant} className="text-[10px] sm:text-xs whitespace-nowrap">{status}</Badge>;
    }
  },
    {
    accessorKey: 'registered_at',
    header: 'تاريخ التسجيل',
    cell: ({ row }) => {
      const date = new Date(row.original.registered_at);
      return (
        <span className="text-[10px] sm:text-xs text-muted-foreground whitespace-nowrap">
          {format(date, 'dd/MM/yyyy', { locale: ar })}
        </span>
      );
    },
  },
  {
    id: 'actions',
    header: 'الإجراءات',
    cell: ({ row }) => {
      const client = row.original;
      const router = useRouter();

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-7 w-7 sm:h-8 sm:w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="text-xs sm:text-sm">الإجراءات</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => navigator.clipboard.writeText(client.id)}
              className="text-xs sm:text-sm"
            >
              نسخ ID العميل
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => router.push(`/clients/${client.id}`)}
              className="text-xs sm:text-sm"
            >
              عرض تفاصيل العميل
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
