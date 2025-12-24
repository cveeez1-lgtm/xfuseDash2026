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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FileText, Upload, Download, Trash2, Eye } from 'lucide-react';
import { useFileUpload } from '@/hooks/supabase/use-file-upload';
import { useSupabaseMutation } from '@/hooks/supabase/use-supabase-mutation';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';

// Minimal client type for market research
type MarketResearchClient = Pick<Client, 'id' | 'name' | 'market_research_files'>;

interface MarketResearchViewProps {
  clients: MarketResearchClient[];
  currentUser: User;
}

export function MarketResearchView({ clients: initialClients, currentUser }: MarketResearchViewProps) {
  const [clients, setClients] = useState(initialClients);
  const [selectedClientId, setSelectedClientId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [notes, setNotes] = useState('');
  const [uploadClientId, setUploadClientId] = useState<string>('');
  const { toast } = useToast();

  const canEdit =
    currentUser.role === 'admin' ||
    currentUser.role === 'moderator' ||
    currentUser.role === 'market_researcher';

  // ⭐ السماح بكل أنواع الملفات
  const { uploadMultiple, isUploading, progress } = useFileUpload({
    bucket: 'client-documents',
    path: `market-research/${uploadClientId}`,
    maxSize: 500 * 1024 * 1024,
    allowedTypes: [], // يسمح لكل الأنواع
    multiple: true,
  });

  const { update, isLoading } = useSupabaseMutation({
    table: 'clients',
    onSuccess: (updatedClient) => {
      setClients((prevClients) =>
        prevClients.map((c) => (c.id === updatedClient.id ? { ...c, ...updatedClient } : c))
      );
      setIsDialogOpen(false);
      setSelectedFiles([]);
      setNotes('');
      setUploadClientId('');
    },
  });

  // ★ دالة اختيار الملفات
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setSelectedFiles(Array.from(e.target.files));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0 || !uploadClientId) return;

    const client = clients.find((c) => c.id === uploadClientId);
    if (!client) return;

    try {
      const results = await uploadMultiple(selectedFiles);
      const newFiles: MarketResearchFile[] = [];

      results.forEach((result, index) => {
        if (result) {
          const newFile: MarketResearchFile = {
            id: crypto.randomUUID(),
            fileName: selectedFiles[index].name,
            fileUrl: result.url,
            fileSize: selectedFiles[index].size,
            uploadedBy: currentUser.uid,
            uploadedAt: new Date().toISOString(),
            uploadedByName: currentUser.name,
            category: 'manager',
            fileType: selectedFiles[index].type,

            // ⭐ تخزين الملاحظات بدون undefined
            notes: notes,
          };
          newFiles.push(newFile);
        }
      });

      if (newFiles.length > 0) {
        const updatedFiles = [...(client.market_research_files || []), ...newFiles];
        await update(client.id, { market_research_files: updatedFiles });
        toast({ title: 'نجح', description: `تم رفع ${newFiles.length} ملف بنجاح` });
      }
    } catch (error) {
      console.error('Error uploading files:', error);
      toast({ title: 'خطأ', description: 'فشل رفع الملفات', variant: 'destructive' });
    }
  };

  const handleDeleteFile = async (clientId: string, fileId?: string) => {
    if (!fileId) return;

    const client = clients.find((c) => c.id === clientId);
    if (!client) return;

    try {
      const updatedFiles = (client.market_research_files || []).filter((f) => f.id !== fileId);
      await update(clientId, { market_research_files: updatedFiles });
      toast({ title: 'نجح', description: 'تم حذف الملف بنجاح' });
    } catch (error) {
      console.error('Error deleting file:', error);
      toast({ title: 'خطأ', description: 'فشل حذف الملف', variant: 'destructive' });
    }
  };

  const filteredClients = clients.filter(client => {
    const matchesClient = selectedClientId === 'all' || client.id === selectedClientId;
    const matchesSearch = searchQuery === '' || client.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesClient && matchesSearch;
  });

  return (
    <div className="space-y-6">

      {/* ⭐ قسم الفلاتر والأكشنز */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row items-center gap-4">
          <div className="flex-1 w-full sm:w-auto">
            <Input
              placeholder="ابحث باسم العميل..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-sm"
            />
          </div>

          <div className="flex-1 w-full sm:w-auto">
            <Select value={selectedClientId} onValueChange={setSelectedClientId}>
              <SelectTrigger>
                <SelectValue placeholder="اختر العميل" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل العملاء</SelectItem>
                {initialClients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {canEdit && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full sm:w-auto">
                  <Upload className="ml-2 h-4 w-4" />
                  رفع ملف
                </Button>
              </DialogTrigger>

              <DialogContent>
                <DialogHeader>
                  <DialogTitle>رفع ملف بحث سوق</DialogTitle>
                  <DialogDescription>اختر الملفات والعميل المرتبط بها.</DialogDescription>
                </DialogHeader>

                <div className="space-y-4">

                  <div className="space-y-2">
                    <Label htmlFor="upload-client">العميل</Label>
                    <Select value={uploadClientId} onValueChange={setUploadClientId}>
                      <SelectTrigger id="upload-client">
                        <SelectValue placeholder="اختر العميل" />
                      </SelectTrigger>
                      <SelectContent>
                        {initialClients.map((client) => (
                          <SelectItem key={client.id} value={client.id}>
                            {client.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="file">الملفات</Label>
                    <Input id="file" type="file" onChange={handleFileSelect} multiple />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">ملاحظات (اختياري)</Label>
                    <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
                  </div>

                  <Button
                    onClick={handleUpload}
                    disabled={!uploadClientId || selectedFiles.length === 0 || isUploading || isLoading}
                    className="w-full"
                  >
                    {isUploading ? `جاري الرفع... ${progress}%` : `رفع ${selectedFiles.length} ملف`}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </CardContent>
      </Card>

      {/* ⭐ قائمة الملفات */}
      <div className="space-y-4">

        {filteredClients.map((client) => (
          (client.market_research_files && client.market_research_files.length > 0) && (
            <Card key={client.id}>
              <CardHeader>
                <CardTitle>{client.name}</CardTitle>
                <CardDescription>{client.market_research_files.length} ملف</CardDescription>
              </CardHeader>

              <CardContent className="space-y-3">
                {client.market_research_files.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-start justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-start gap-3 flex-1">
                      <FileText className="h-5 w-5 mt-0.5 text-primary" />

                      <div className="flex-1 min-w-0">

                        {/* ⭐ اسم الملف */}
                        <p className="text-sm font-medium truncate">{file.fileName}</p>

                        {/* ⭐ عرض الملاحظات */}
                        {file.notes && (
                          <p className="text-xs mt-1 text-purple-300">
                            الملاحظات: {file.notes}
                          </p>
                        )}

                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          {file.fileSize && <span>{(file.fileSize / 1024).toFixed(1)} KB</span>}
                          <span>
                            {formatDistanceToNow(new Date(file.uploadedAt), { locale: ar, addSuffix: true })}
                          </span>
                        </div>

                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button size="icon" variant="ghost" onClick={() => window.open(file.fileUrl, '_blank')}>
                        <Eye className="h-4 w-4" />
                      </Button>

                      <Button size="icon" variant="ghost" asChild>
                        <a href={file.fileUrl} download>
                          <Download className="h-4 w-4" />
                        </a>
                      </Button>

                      {canEdit && (
                        <Button size="icon" variant="ghost" onClick={() => handleDeleteFile(client.id, file.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>

                  </div>
                ))}
              </CardContent>
            </Card>
          )
        ))}

        {filteredClients.every(c => !c.market_research_files || c.market_research_files.length === 0) && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="h-12 w-12 mb-4 opacity-20" />
              <p className="text-muted-foreground">لا توجد ملفات بحث سوق متاحة لهذا العميل.</p>
            </CardContent>
          </Card>
        )}

      </div>
    </div>
  );
}
