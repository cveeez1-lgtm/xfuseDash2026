import { useState, useEffect } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface UseSupabaseQueryOptions {
  table: string;
  select?: string;
  filter?: Record<string, any>;
  filters?: Array<{
    column: string;
    operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'ilike' | 'in';
    value: any;
  }>;
  order?: { column: string; ascending?: boolean };
  limit?: number;
  realtime?: boolean;
  realtimeEvent?: 'INSERT' | 'UPDATE' | 'DELETE' | '*';
  enabled?: boolean;
}

export interface UseSupabaseQueryResult<T> {
  data: T[] | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Custom hook for querying Supabase with optional real-time updates
 *
 * @example
 * const { data, isLoading, error, refetch } = useSupabaseQuery({
 *   table: 'clients',
 *   select: '*',
 *   filter: { status: 'active' },
 *   order: { column: 'created_at', ascending: false },
 *   realtime: true
 * });
 */
export function useSupabaseQuery<T = any>(
  options: UseSupabaseQueryOptions
): UseSupabaseQueryResult<T> {
  const supabase = createBrowserClient();
  const [data, setData] = useState<T[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      let query = supabase.from(options.table).select(options.select || '*');

      // Apply simple filters (backward compatibility)
      if (options.filter) {
        Object.entries(options.filter).forEach(([key, value]) => {
          query = query.eq(key, value);
        });
      }

      // Apply advanced filters
      if (options.filters) {
        options.filters.forEach((filter) => {
          switch (filter.operator) {
            case 'eq':
              query = query.eq(filter.column, filter.value);
              break;
            case 'neq':
              query = query.neq(filter.column, filter.value);
              break;
            case 'gt':
              query = query.gt(filter.column, filter.value);
              break;
            case 'gte':
              query = query.gte(filter.column, filter.value);
              break;
            case 'lt':
              query = query.lt(filter.column, filter.value);
              break;
            case 'lte':
              query = query.lte(filter.column, filter.value);
              break;
            case 'like':
              query = query.like(filter.column, filter.value);
              break;
            case 'ilike':
              query = query.ilike(filter.column, filter.value);
              break;
            case 'in':
              query = query.in(filter.column, filter.value);
              break;
          }
        });
      }

      // Apply ordering
      if (options.order) {
        query = query.order(options.order.column, {
          ascending: options.order.ascending ?? true,
        });
      }

      // Apply limit
      if (options.limit) {
        query = query.limit(options.limit);
      }

      const { data: result, error: queryError } = await query;

      if (queryError) {
        throw new Error(
          typeof queryError === 'string'
            ? queryError
            : queryError.message || JSON.stringify(queryError)
        );
      }

      setData(result as T[]);
    } catch (err) {
      const error = err instanceof Error
        ? err
        : new Error(String(err));
      setError(error);
      console.error('useSupabaseQuery error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Skip fetching if disabled
    if (options.enabled === false) {
      setIsLoading(false);
      return;
    }

    fetchData();

    // Setup realtime subscription if enabled
    if (options.realtime) {
      const realtimeChannel = supabase
        .channel(`${options.table}_changes`)
        .on(
          'postgres_changes' as any,
          {
            event: options.realtimeEvent || '*',
            schema: 'public',
            table: options.table,
          },
          (payload: any) => {
            // Refetch data when changes occur
            fetchData();
          }
        )
        .subscribe();

      setChannel(realtimeChannel);

      return () => {
        supabase.removeChannel(realtimeChannel);
      };
    }
  }, [
    options.table,
    options.select,
    JSON.stringify(options.filter),
    JSON.stringify(options.filters),
    JSON.stringify(options.order),
    options.limit,
    options.realtime,
    options.enabled,
  ]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
  };
}
