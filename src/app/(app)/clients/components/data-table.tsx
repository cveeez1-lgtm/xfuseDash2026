
'use client';

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  getPaginationRowModel,
  getFilteredRowModel,
  type ColumnDef,
  type ColumnFiltersState,
  getSortedRowModel,
  type SortingState,
} from '@tanstack/react-table';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useState, useMemo } from 'react';
import { AddClientDialog } from '@/components/clients/add-client-dialog-updated';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { LifecycleStage } from '@/lib/types';

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
}

export function DataTable<TData, TValue>({
  columns,
  data,
}: DataTableProps<TData, TValue>) {
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([{ id: 'registered_at', desc: true }]); // Default: الأحدث أولاً
  const [lifecycleFilter, setLifecycleFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<string>('newest');

  // فلترة البيانات حسب المرحلة والتاريخ
  const filteredData = useMemo(() => {
    let filtered = [...data] as any[];

    // فلتر المرحلة
    if (lifecycleFilter !== 'all') {
      filtered = filtered.filter((item) => item.lifecycle_stage === lifecycleFilter);
    }

    // فلتر التاريخ
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (dateFilter === 'today') {
      filtered = filtered.filter((item) => {
        const itemDate = new Date(item.registered_at);
        const itemDay = new Date(itemDate.getFullYear(), itemDate.getMonth(), itemDate.getDate());
        return itemDay.getTime() === today.getTime();
      });
    } else if (dateFilter === 'last7') {
      const last7Days = new Date(today);
      last7Days.setDate(last7Days.getDate() - 7);
      filtered = filtered.filter((item) => new Date(item.registered_at) >= last7Days);
    } else if (dateFilter === 'last30') {
      const last30Days = new Date(today);
      last30Days.setDate(last30Days.getDate() - 30);
      filtered = filtered.filter((item) => new Date(item.registered_at) >= last30Days);
    }

    // ترتيب حسب التاريخ
    filtered.sort((a, b) => {
      const dateA = new Date(a.registered_at).getTime();
      const dateB = new Date(b.registered_at).getTime();
      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });

    return filtered;
  }, [data, lifecycleFilter, dateFilter, sortOrder]);

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    state: {
      sorting,
      columnFilters,
    },
  });

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* شريط البحث والإضافة */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
        <Input
          placeholder="ابحث بالاسم أو الهاتف..."
          value={(table.getColumn("name")?.getFilterValue() as string) ?? ""}
          onChange={(event) =>
            table.getColumn("name")?.setFilterValue(event.target.value)
          }
          className="w-full sm:max-w-sm"
        />
        <AddClientDialog />
      </div>

      {/* فلاتر المرحلة (Tabs) */}
      <Tabs value={lifecycleFilter} onValueChange={setLifecycleFilter} className="w-full">
        <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 h-auto gap-1">
          <TabsTrigger value="all" className="text-xs sm:text-sm py-2">
            الكل
          </TabsTrigger>
          <TabsTrigger value="lead" className="text-xs sm:text-sm py-2">
            عميل محتمل
          </TabsTrigger>
          <TabsTrigger value="follow_up" className="text-xs sm:text-sm py-2">
            تحت المتابعة
          </TabsTrigger>
          <TabsTrigger value="subscribed" className="text-xs sm:text-sm py-2">
            مشترك
          </TabsTrigger>
          <TabsTrigger value="consultation" className="text-xs sm:text-sm py-2">
            استشارة
          </TabsTrigger>
          <TabsTrigger value="rejected" className="text-xs sm:text-sm py-2">
            مرفوض
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* فلاتر التاريخ والترتيب */}
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
        <Select value={dateFilter} onValueChange={setDateFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="فلتر التاريخ" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الفترات</SelectItem>
            <SelectItem value="today">اليوم فقط</SelectItem>
            <SelectItem value="last7">آخر 7 أيام</SelectItem>
            <SelectItem value="last30">آخر 30 يوم</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortOrder} onValueChange={setSortOrder}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="الترتيب" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">الأحدث أولاً</SelectItem>
            <SelectItem value="oldest">الأقدم أولاً</SelectItem>
          </SelectContent>
        </Select>

        {/* عداد النتائج */}
        <div className="flex items-center text-xs sm:text-sm text-muted-foreground">
          <span className="font-medium">{filteredData.length}</span>
          <span className="mr-1">نتيجة</span>
        </div>
      </div>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id} className="whitespace-nowrap">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="whitespace-nowrap">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  لا توجد نتائج.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-4 py-2 sm:py-4">
        <div className="text-xs sm:text-sm text-muted-foreground text-center sm:text-right">
          عرض {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} إلى {Math.min((table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize, table.getFilteredRowModel().rows.length)} من {table.getFilteredRowModel().rows.length} نتيجة
        </div>
        <div className="flex items-center justify-center sm:justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="flex-1 sm:flex-none"
          >
            السابق
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="flex-1 sm:flex-none"
          >
            التالي
          </Button>
        </div>
      </div>
    </div>
  );
}
