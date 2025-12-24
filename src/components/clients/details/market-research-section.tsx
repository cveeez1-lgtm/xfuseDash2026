
'use client';

import { useState } from 'react';
import { Client, User, MarketResearchFile } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { FileText, Upload, Download, Trash2, Eye } from 'lucide-react';
import { useFileUpload } from '@/hooks/supabase/use-file-upload';
import { useSupabaseMutation } from '@/hooks/supabase/use-supabase-mutation';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';

interface MarketResearchSectionProps {
  client: Client;
  currentUser: User;
  onUpdate?: () => void;
}

export function MarketResearchSection({ client, currentUser, onUpdate }: MarketResearchSectionProps) {
  // This component is now deprecated as its content has been moved to a dedicated page.
  // This file can be removed in a future cleanup.
  return null;
}
