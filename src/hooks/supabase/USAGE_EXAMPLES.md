# Supabase Custom Hooks - أمثلة الاستخدام

هذا الملف يحتوي على أمثلة شاملة لاستخدام الـ Custom Hooks الخاصة بـ Supabase.

## 📚 الفهرس

1. [useSupabaseQuery](#usesupbasequery) - للاستعلامات وجلب البيانات
2. [useSupabaseMutation](#usesupbasemutation) - للإدخال والتحديث والحذف
3. [useFileUpload](#usefileupload) - لرفع الملفات

---

## 1. useSupabaseQuery

### الاستخدام الأساسي

```tsx
import { useSupabaseQuery } from '@/hooks/supabase';

function ClientsList() {
  const { data: clients, isLoading, error, refetch } = useSupabaseQuery({
    table: 'clients',
    select: '*',
  });

  if (isLoading) return <div>جاري التحميل...</div>;
  if (error) return <div>خطأ: {error.message}</div>;

  return (
    <div>
      {clients?.map((client) => (
        <div key={client.id}>{client.name}</div>
      ))}
      <button onClick={refetch}>تحديث</button>
    </div>
  );
}
```

### استعلام مع تصفية

```tsx
const { data: activeClients } = useSupabaseQuery({
  table: 'clients',
  select: '*',
  filter: { status: 'active' }, // فقط العملاء النشطين
});
```

### استعلام مع ترتيب وحد أقصى

```tsx
const { data: recentClients } = useSupabaseQuery({
  table: 'clients',
  select: 'id, name, created_at',
  order: { column: 'created_at', ascending: false },
  limit: 10, // أحدث 10 عملاء
});
```

### استعلام مع تحديثات Real-time

```tsx
const { data: notifications, isLoading } = useSupabaseQuery({
  table: 'notifications',
  select: '*',
  filter: { recipient_id: userId },
  order: { column: 'created_at', ascending: false },
  realtime: true, // تحديثات فورية
  realtimeEvent: 'INSERT', // فقط عند الإدخال
});
```

### استعلام مع استخدام TypeScript

```tsx
interface Client {
  id: string;
  name: string;
  phone: string;
  status: 'active' | 'inactive';
}

const { data, isLoading, error } = useSupabaseQuery<Client>({
  table: 'clients',
  select: '*',
});

// data سيكون من نوع Client[] | null
```

---

## 2. useSupabaseMutation

### الاستخدام الأساسي - إضافة

```tsx
import { useSupabaseMutation } from '@/hooks/supabase';

function AddClientForm() {
  const { insert, isLoading } = useSupabaseMutation({
    table: 'clients',
    successMessage: 'تم إضافة العميل بنجاح',
    onSuccess: () => {
      // إعادة جلب البيانات أو التنقل
      router.push('/clients');
    },
  });

  const handleSubmit = async (formData) => {
    try {
      const newClient = await insert({
        name: formData.name,
        phone: formData.phone,
        status: 'active',
      });
      console.log('Client created:', newClient);
    } catch (error) {
      // الخطأ سيتم عرضه تلقائياً في Toast
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
      <button type="submit" disabled={isLoading}>
        {isLoading ? 'جاري الحفظ...' : 'حفظ'}
      </button>
    </form>
  );
}
```

### تحديث بيانات

```tsx
const { update, isLoading } = useSupabaseMutation({
  table: 'clients',
  successMessage: 'تم التحديث بنجاح',
  onSuccess: () => refetch(), // إعادة جلب البيانات
});

const handleUpdate = async (clientId: string, updates: any) => {
  await update(clientId, {
    name: 'اسم جديد',
    status: 'inactive',
  });
};
```

### حذف بيانات

```tsx
const { remove, isLoading } = useSupabaseMutation({
  table: 'clients',
  successMessage: 'تم الحذف بنجاح',
  onSuccess: () => refetch(),
});

const handleDelete = async (clientId: string) => {
  if (confirm('هل أنت متأكد؟')) {
    await remove(clientId);
  }
};
```

### استخدام بدون Toast تلقائي

```tsx
const { insert, update, remove } = useSupabaseMutation({
  table: 'clients',
  showToast: false, // تعطيل Toast التلقائي
  onSuccess: (data) => {
    // معالجة مخصصة
    console.log('Success:', data);
  },
  onError: (error) => {
    // معالجة أخطاء مخصصة
    console.error('Error:', error);
  },
});
```

### مثال متكامل - نموذج تعديل

```tsx
function EditClientDialog({ clientId, initialData }) {
  const { update, isLoading, error } = useSupabaseMutation({
    table: 'clients',
    successMessage: 'تم تحديث بيانات العميل',
    onSuccess: () => {
      setOpen(false);
      refetch();
    },
  });

  const form = useForm({
    defaultValues: initialData,
  });

  const onSubmit = async (data) => {
    await update(clientId, data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {/* Form fields */}
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'جاري الحفظ...' : 'حفظ التغييرات'}
        </Button>
      </form>
    </Dialog>
  );
}
```

---

## 3. useFileUpload

### الاستخدام الأساسي

```tsx
import { useFileUpload } from '@/hooks/supabase';

function AvatarUpload() {
  const { upload, isUploading, progress } = useFileUpload({
    bucket: 'avatars',
    path: 'users',
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/png', 'image/jpeg'],
    onSuccess: (url, path) => {
      console.log('File uploaded:', url);
    },
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const result = await upload(file);
    if (result) {
      console.log('Public URL:', result.url);
      console.log('File path:', result.path);
    }
  };

  return (
    <div>
      <input
        type="file"
        onChange={handleFileChange}
        disabled={isUploading}
        accept="image/png,image/jpeg"
      />
      {isUploading && (
        <div>
          <progress value={progress} max="100" />
          <span>{progress}%</span>
        </div>
      )}
    </div>
  );
}
```

### رفع ملفات PDF للعملاء

```tsx
const { upload, remove, isUploading, progress } = useFileUpload({
  bucket: 'client-documents',
  path: `clients/${clientId}`,
  maxSize: 10 * 1024 * 1024, // 10MB
  allowedTypes: ['application/pdf'],
  onSuccess: async (url, path) => {
    // حفظ رابط الملف في قاعدة البيانات
    await supabase.from('client_documents').insert({
      client_id: clientId,
      file_url: url,
      file_path: path,
      type: 'contract',
    });
  },
});
```

### رفع صور إبداعية (Creative Assets)

```tsx
const { upload, getPublicUrl, isUploading, progress } = useFileUpload({
  bucket: 'creative-assets',
  path: `campaigns/${campaignId}`,
  maxSize: 50 * 1024 * 1024, // 50MB
  allowedTypes: [
    'image/png',
    'image/jpeg',
    'video/mp4',
  ],
  onSuccess: (url) => {
    toast({ title: 'تم رفع الملف بنجاح' });
  },
});
```

### مكون كامل لرفع الصور مع معاينة

```tsx
function ImageUploader({ onUploadComplete }) {
  const [preview, setPreview] = useState<string | null>(null);

  const { upload, remove, isUploading, progress, error } = useFileUpload({
    bucket: 'creative-assets',
    path: 'images',
    maxSize: 5 * 1024 * 1024,
    allowedTypes: ['image/png', 'image/jpeg', 'image/webp'],
    onSuccess: (url, path) => {
      onUploadComplete?.(url, path);
    },
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload
    const result = await upload(file);
    if (result) {
      setPreview(result.url);
    }
  };

  const handleRemove = async () => {
    if (preview) {
      await remove(preview);
      setPreview(null);
    }
  };

  return (
    <div>
      {preview ? (
        <div>
          <img src={preview} alt="Preview" className="w-32 h-32 object-cover" />
          <Button onClick={handleRemove} variant="destructive">
            حذف
          </Button>
        </div>
      ) : (
        <div>
          <input
            type="file"
            onChange={handleFileSelect}
            disabled={isUploading}
            accept="image/*"
          />
        </div>
      )}

      {isUploading && (
        <div className="mt-2">
          <Progress value={progress} />
          <p className="text-sm text-muted-foreground">
            جاري الرفع... {progress}%
          </p>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-600">{error.message}</p>
      )}
    </div>
  );
}
```

### Drag & Drop مع رفع متعدد

```tsx
function MultiFileUpload() {
  const [files, setFiles] = useState<File[]>([]);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);

  const { upload, isUploading, progress } = useFileUpload({
    bucket: 'client-documents',
    path: 'uploads',
    showToast: false,
  });

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles((prev) => [...prev, ...droppedFiles]);
  };

  const uploadAll = async () => {
    const urls: string[] = [];

    for (const file of files) {
      const result = await upload(file);
      if (result) {
        urls.push(result.url);
      }
    }

    setUploadedUrls(urls);
    toast({ title: `تم رفع ${urls.length} ملف` });
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      className="border-2 border-dashed p-8 rounded-lg"
    >
      <p>اسحب الملفات هنا أو انقر للاختيار</p>

      <div className="mt-4">
        {files.map((file, i) => (
          <div key={i} className="flex items-center gap-2">
            <span>{file.name}</span>
            <span className="text-sm text-muted-foreground">
              ({(file.size / 1024).toFixed(2)} KB)
            </span>
          </div>
        ))}
      </div>

      {files.length > 0 && (
        <Button onClick={uploadAll} disabled={isUploading}>
          {isUploading ? `جاري الرفع... ${progress}%` : 'رفع الملفات'}
        </Button>
      )}
    </div>
  );
}
```

---

## 🔗 دمج الـ Hooks معاً

### مثال: إضافة عميل مع صورة شخصية

```tsx
function AddClientWithAvatar() {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const { insert: createClient, isLoading: isSaving } = useSupabaseMutation({
    table: 'clients',
    successMessage: 'تم إضافة العميل بنجاح',
    onSuccess: () => router.push('/clients'),
  });

  const { upload: uploadAvatar, isUploading } = useFileUpload({
    bucket: 'avatars',
    path: 'clients',
    onSuccess: (url) => setAvatarUrl(url),
  });

  const handleSubmit = async (formData) => {
    await createClient({
      name: formData.name,
      phone: formData.phone,
      avatar_url: avatarUrl,
    });
  };

  const isSubmitting = isSaving || isUploading;

  return (
    <form onSubmit={handleSubmit}>
      {/* Avatar upload */}
      <input
        type="file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) uploadAvatar(file);
        }}
        disabled={isSubmitting}
      />

      {/* Other fields */}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'جاري الحفظ...' : 'إضافة عميل'}
      </Button>
    </form>
  );
}
```

### مثال: صفحة كاملة مع جلب وتحديث وحذف

```tsx
function ClientsManagement() {
  const {
    data: clients,
    isLoading,
    error,
    refetch,
  } = useSupabaseQuery({
    table: 'clients',
    select: '*',
    order: { column: 'created_at', ascending: false },
    realtime: true,
  });

  const { insert, update, remove, isLoading: isMutating } = useSupabaseMutation({
    table: 'clients',
    onSuccess: () => refetch(),
  });

  const { upload } = useFileUpload({
    bucket: 'avatars',
    path: 'clients',
  });

  const handleAddClient = async (data) => {
    await insert(data);
  };

  const handleUpdateClient = async (id, data) => {
    await update(id, data);
  };

  const handleDeleteClient = async (id) => {
    if (confirm('هل أنت متأكد؟')) {
      await remove(id);
    }
  };

  if (isLoading) return <Loading />;
  if (error) return <Error message={error.message} />;

  return (
    <div>
      <h1>إدارة العملاء</h1>

      {/* Add form */}
      <AddClientForm onSubmit={handleAddClient} />

      {/* Clients list */}
      {clients?.map((client) => (
        <ClientCard
          key={client.id}
          client={client}
          onUpdate={(data) => handleUpdateClient(client.id, data)}
          onDelete={() => handleDeleteClient(client.id)}
        />
      ))}
    </div>
  );
}
```

---

## ⚡ نصائح الأداء

1. **استخدم Real-time بحذر**: فقط للبيانات التي تحتاج تحديثات فورية
2. **استخدم limit**: عند عرض قوائم طويلة
3. **استخدم select محدد**: بدلاً من `*` لتقليل حجم البيانات
4. **استخدم showToast: false**: إذا كنت تريد معالجة مخصصة للنجاح/الخطأ

## 🔒 أمان

جميع الـ Hooks تستخدم:
- Row Level Security (RLS) من Supabase
- التحقق من المصادقة تلقائياً
- التحقق من أنواع الملفات وأحجامها

## 📝 ملاحظات

- جميع الـ Hooks هي **Client Components** فقط (تستخدم 'use client')
- يجب استخدامها داخل مكونات React
- تتطلب Supabase Client مهيأ بشكل صحيح
