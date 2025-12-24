'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@/lib/types';

interface AuthUser {
  id: string;
  email?: string;
}

// ========================================
// Auth Hook - Get current authenticated user
// ========================================
export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      try {
        const { data: { user: authUser } } = await supabase.auth.getUser();
        if (authUser) {
          setUser({ id: authUser.id, email: authUser.email });

          const { data: profile } = await supabase
            .from('users')
            .select('*')
            .eq('uid', authUser.id)
            .single();
          
          setUserProfile(profile);
        }
      } catch (error) {
        console.error('Error fetching user:', error);
      } finally {
        setLoading(false);
      }
    };

    getUser();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event: string, session: { user?: { id: string; email?: string } } | null) => {
        setUser(session?.user ? { id: session.user.id, email: session.user.email } : null);
        
        if (session?.user) {
          const { data: profile } = await supabase
            .from('users')
            .select('*')
            .eq('uid', session.user.id)
            .single();
          
          setUserProfile(profile);
        } else {
          setUserProfile(null);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]);

  return {
    user,
    userProfile,
    loading,
    isAuthenticated: !!user,
  };
}

// ========================================
// Users Hook - Get all users
// ========================================
export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const supabase = createClient();

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { data, error: fetchError } = await supabase
        .from('users')
        .select('*')
        .order('name', { ascending: true });

      if (fetchError) throw fetchError;
      setUsers(data || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل في تحميل المستخدمين';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Filter by role
  const getUsersByRole = useCallback((role: string) => {
    return users.filter(user => user.role === role);
  }, [users]);

  // Get active users only
  const activeUsers = users.filter(user => user.active);

  return {
    users,
    activeUsers,
    loading,
    error,
    fetchUsers,
    getUsersByRole,
  };
}

// ========================================
// Clients Hook - Get all clients
// ========================================
interface Client {
  id: string;
  name: string;
  phone?: string;
  business_name?: string;
  business_field?: string;
  status?: string;
  created_at: string;
  updated_at?: string;
}

export function useClients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const supabase = createClient();

  const fetchClients = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { data, error: fetchError } = await supabase
        .from('clients')
        .select('id, name, phone, business_name, business_field, status, created_at')
        .order('name', { ascending: true });

      if (fetchError) throw fetchError;
      setClients(data || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل في تحميل العملاء';
      setError(message);
      console.error('Error fetching clients:', err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  // Filter by status
  const getClientsByStatus = useCallback((status: string) => {
    return clients.filter(client => client.status === status);
  }, [clients]);

  return {
    clients,
    loading,
    error,
    fetchClients,
    getClientsByStatus,
  };
}
