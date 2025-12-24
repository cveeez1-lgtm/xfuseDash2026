'use client';

import { useState } from 'react';
import { Client, User, CreativeAsset } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Calendar as CalendarIcon, Plus, Image as ImageIcon, FileText, Trash2, Download } from 'lucide-react';
import { useFileUpload } from '@/hooks/supabase/use-file-upload';
import { useSupabaseMutation } from '@/hooks/supabase/use-supabase-mutation';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';

interface CreativeSectionProps {
  client: Client;
  currentUser: User;
  onUpdate?: () => void;
}

export function CreativeSection({ client, currentUser, onUpdate }: CreativeSectionProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [fileType, setFileType] = useState<'image' | 'video' | 'design'>('image');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const canEdit =
    currentUser.role === 'admin' ||
    currentUser.role === 'moderator' ||
    currentUser.role === 'creative' ||
    currentUser.role === 'designer' ||
    client.assigned_creative === currentUser.id;

  const { upload, isUploading, progress } = useFileUpload({
    bucket: 'creative-assets',
    path: `clients/${client.id}`,
  });

  const { update, isLoading } = useSupabaseMutation({
    table: 'clients',
    successMessage: 'تم إضافة الملف الإبداعي بنجاح',
    onSuccess: () => {
      setIsDialogOpen(false);
      resetForm();
      onUpdate?.();
    },
  });

  const assets: CreativeAsset[] = client.creative_assets || [];

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setFileType('image');
    setSelectedFile(null);
    setPreview(null);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);

      // Generate preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        setPreview(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !title) return;

    try {
      const result = await upload(selectedFile);

      if (result) {
        const newAsset: CreativeAsset = {
          id: crypto.randomUUID(),
          title,
          description,
          file_url: result.url,
          file_name: selectedFile.name,
          file_type: fileType,
          created_at: new Date().toISOString(),
          created_by: currentUser.id,
        };

        const updatedAssets = [...assets, newAsset];
        await update(client.id, { creative_assets: updatedAssets });
      }
    } catch (error) {
      console.error('Error uploading creative asset:', error);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    const updatedAssets = assets.filter((a) => a.id !== assetId);
    await update(client.id, { creative_assets: updatedAssets });
    onUpdate?.();
  };

  const getFileTypeIcon = (type: string) => {
    switch (type) {
      case 'image':
        return <ImageIcon className="h-10 w-10 text-muted-foreground" />;
      case 'video':
        return <FileText className="h-10 w-10 text-muted-foreground" />;
      default:
        return <FileText className="h-10 w-10 text-muted-foreground" />;
    }
  };

  const getFileTypeAccept = () => {
    switch (fileType) {
      case 'image':
        return 'image/*';
      case 'video':
        return 'video/*';
      case 'design':
        return '.psd,.ai,.fig,.sketch';
      default:
        return '*';
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>القسم الإبداعي</CardTitle>
            <CardDescription>التصاميم والأصول الإبداعية</CardDescription>
          </div>
          {canEdit && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="ml-2 h-4 w-4" />
                  إضافة تصميم
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>إضافة ملف إبداعي</DialogTitle>
                  <DialogDescription>
                    ارفع تصاميم، صور، أو مقاطع فيديو
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">العنوان</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="عنوان التصميم..."
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="type">نوع الملف</Label>
                    <Select
                      value={fileType}
                      onValueChange={(value: any) => setFileType(value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="image">صورة</SelectItem>
                        <SelectItem value="video">فيديو</SelectItem>
                        <SelectItem value="design">ملف تصميم</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="file">الملف</Label>
                    <Input
                      id="file"
                      type="file"
                      accept={getFileTypeAccept()}
                      onChange={handleFileSelect}
                    />
                    {selectedFile && (
                      <p className="text-sm text-muted-foreground">
                        {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                      </p>
                    )}
                  </div>

                  {preview && (
                    <div className="rounded-lg border overflow-hidden">
                      <img src={preview} alt="Preview" className="w-full h-48 object-cover" />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="description">الوصف (اختياري)</Label>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="وصف التصميم..."
                      rows={3}
                    />
                  </div>

                  {isUploading && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>جاري الرفع...</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <Button
                    onClick={handleUpload}
                    disabled={!selectedFile || !title || isUploading || isLoading}
                    className="w-full"
                  >
                    {isUploading ? 'جاري الرفع...' : 'رفع الملف'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {assets.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
            <ImageIcon className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p className="text-sm font-medium">لا توجد تصاميم بعد</p>
            <p className="text-xs mt-1">قم برفع التصاميم والأصول الإبداعية هنا</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {assets.map((asset) => (
              <Card key={asset.id} className="overflow-hidden group">
                <div className="relative">
                  {asset.file_type === 'image' ? (
                    <img
                      src={asset.file_url}
                      alt={asset.title}
                      className="w-full h-48 object-cover"
                    />
                  ) : (
                    <div className="w-full h-48 bg-muted flex items-center justify-center">
                      {getFileTypeIcon(asset.file_type)}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors" />
                  <div className="absolute top-2 left-2">
                    <Badge variant="secondary" className="backdrop-blur-sm bg-background/80">
                      {asset.file_type === 'image' && 'صورة'}
                      {asset.file_type === 'video' && 'فيديو'}
                      {asset.file_type === 'design' && 'تصميم'}
                    </Badge>
                  </div>
                  <div className="absolute bottom-2 right-2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="icon"
                        variant="secondary"
                        className="h-8 w-8"
                        asChild
                      >
                        <a href={asset.file_url} download>
                          <Download className="h-4 w-4" />
                        </a>
                      </Button>
                      {canEdit && (
                        <Button
                          size="icon"
                          variant="destructive"
                          className="h-8 w-8"
                          onClick={() => handleDeleteAsset(asset.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                  </div>
                </div>
                <CardContent className="p-4">
                  <h4 className="font-semibold mb-1 truncate">{asset.title}</h4>
                  {asset.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                      {asset.description}
                    </p>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(asset.created_at), 'dd MMM yyyy', { locale: ar })}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
