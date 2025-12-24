'use client';

import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

// Advanced mutation options with table support
interface UseSupabaseMutationOptions<TData = any, TVariables = any> {
  // Option 1: Simple table-based mutations
  table?: string;
  // Option 2: Custom mutation function
  mutationFn?: (variables: TVariables) => Promise<TData>;
  queryKey?: string[];
  onSuccess?: (data: TData) => void | Promise<void>;
  onError?: (error: Error) => void;
  successMessage?: string;
  errorMessage?: string;
}

export interface UseMutationResult<TData = any, TError = Error, TVariables = any> {
  mutate: (variables: TVariables) => void;
  mutateAsync: (variables: TVariables) => Promise<TData>;
  isLoading: boolean;
  isPending: boolean;
  isError: boolean;
  isSuccess: boolean;
  error: TError | null;
  data: TData | undefined;
  reset: () => void;
  // Convenience methods for table-based mutations
  insert: (data: any) => Promise<any>;
  update: (id: string, data: any) => Promise<any>;
  remove: (id: string) => Promise<any>;
}

export function useSupabaseMutation<TData = any, TVariables = any>(
  options: UseSupabaseMutationOptions<TData, TVariables>
): UseMutationResult<TData, Error, TVariables> {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const supabase = createBrowserClient();

  // Create insert function for table-based mutations
  const insertFn = useCallback(async (data: any) => {
    if (!options.table) throw new Error('Table is required for insert');
    const { data: result, error } = await supabase
      .from(options.table)
      .insert(data)
      .select()
      .single();
    if (error) throw error;
    return result;
  }, [options.table, supabase]);

  // Create update function for table-based mutations
  const updateFn = useCallback(async (id: string, data: any) => {
    if (!options.table) throw new Error('Table is required for update');
    const { data: result, error } = await supabase
      .from(options.table)
      .update(data)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return result;
  }, [options.table, supabase]);

  // Create remove function for table-based mutations
  const removeFn = useCallback(async (id: string) => {
    if (!options.table) throw new Error('Table is required for remove');
    const { error } = await supabase
      .from(options.table)
      .delete()
      .eq('id', id);
    if (error) throw error;
    return { id };
  }, [options.table, supabase]);

  // Default mutation function
  const defaultMutationFn = options.mutationFn || (async (variables: any) => {
    // If it's a table-based mutation with specific action
    if (options.table && variables) {
      if (variables._action === 'insert') {
        return insertFn(variables.data);
      } else if (variables._action === 'update') {
        return updateFn(variables.id, variables.data);
      } else if (variables._action === 'remove') {
        return removeFn(variables.id);
      }
      // Default to insert for backwards compatibility
      return insertFn(variables);
    }
    throw new Error('Either mutationFn or table must be provided');
  });

  const mutation = useMutation<TData, Error, TVariables>({
    mutationFn: defaultMutationFn,
    onSuccess: async (data) => {
      if (options.queryKey) {
        await queryClient.invalidateQueries({ queryKey: options.queryKey });
      }
      // Also invalidate table-based queries
      if (options.table) {
        await queryClient.invalidateQueries({ queryKey: [options.table] });
      }
      if (options.onSuccess) {
        await options.onSuccess(data);
      }
      if (options.successMessage) {
        toast({
          title: 'نجاح',
          description: options.successMessage,
        });
      }
    },
    onError: (error) => {
      if (options.onError) {
        options.onError(error);
      }
      const errorMsg = options.errorMessage || error.message || 'حدث خطأ';
      toast({
        title: 'خطأ',
        description: errorMsg,
        variant: 'destructive',
      });
    },
  });

  // Convenience wrapper functions
  const insert = useCallback(async (data: any) => {
    const result = await insertFn(data);
    if (options.queryKey) {
      await queryClient.invalidateQueries({ queryKey: options.queryKey });
    }
    if (options.table) {
      await queryClient.invalidateQueries({ queryKey: [options.table] });
    }
    if (options.onSuccess) {
      await options.onSuccess(result);
    }
    if (options.successMessage) {
      toast({ title: 'نجاح', description: options.successMessage });
    }
    return result;
  }, [insertFn, options, queryClient, toast]);

  const update = useCallback(async (id: string, data: any) => {
    const result = await updateFn(id, data);
    if (options.queryKey) {
      await queryClient.invalidateQueries({ queryKey: options.queryKey });
    }
    if (options.table) {
      await queryClient.invalidateQueries({ queryKey: [options.table] });
    }
    if (options.onSuccess) {
      await options.onSuccess(result);
    }
    if (options.successMessage) {
      toast({ title: 'نجاح', description: options.successMessage });
    }
    return result;
  }, [updateFn, options, queryClient, toast]);

  const remove = useCallback(async (id: string) => {
    const result = await removeFn(id);
    if (options.queryKey) {
      await queryClient.invalidateQueries({ queryKey: options.queryKey });
    }
    if (options.table) {
      await queryClient.invalidateQueries({ queryKey: [options.table] });
    }
    if (options.onSuccess) {
      await options.onSuccess(result as any);
    }
    if (options.successMessage) {
      toast({ title: 'نجاح', description: options.successMessage });
    }
    return result;
  }, [removeFn, options, queryClient, toast]);

  return {
    mutate: mutation.mutate,
    mutateAsync: mutation.mutateAsync,
    isLoading: mutation.isPending,
    isPending: mutation.isPending,
    isError: mutation.isError,
    isSuccess: mutation.isSuccess,
    error: mutation.error,
    data: mutation.data,
    reset: mutation.reset,
    insert,
    update,
    remove,
  };
}
