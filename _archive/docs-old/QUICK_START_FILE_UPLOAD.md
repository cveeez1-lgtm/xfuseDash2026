# Quick Start: File Upload Feature for Creative Ideas 📸🎥

## What's New?

A new file upload section has been added to the **Creative tab** in the Add Idea Dialog, allowing you to upload images and videos directly.

---

## Quick Setup (2 Steps)

### Step 1: Apply Database Migration

Open **Supabase Dashboard** → **SQL Editor** and run:

```sql
-- Add uploaded_files column to creative_ideas table
ALTER TABLE creative_ideas
ADD COLUMN IF NOT EXISTS uploaded_files JSONB DEFAULT NULL;

-- Add comment
COMMENT ON COLUMN creative_ideas.uploaded_files IS 'Array of uploaded files (images/videos) with metadata: [{url, path, type, name, size, uploaded_at}]';

-- Create index
CREATE INDEX IF NOT EXISTS idx_creative_ideas_uploaded_files
ON creative_ideas USING GIN (uploaded_files);
```

### Step 2: Use the Feature

1. Go to `/creative` page
2. Click "Add New" or edit existing idea
3. **Select a client first** (required!)
4. Go to "الإبداع" (Creative) tab
5. Scroll down to "رفع الصور والفيديوهات" section
6. Click "رفع ملفات" (Upload Files)
7. Select images/videos (multiple supported)
8. Save the idea

---

## Features

✅ **Multiple file upload** - Upload several files at once
✅ **Supported types** - Images (PNG, JPEG, GIF, WebP) & Videos (MP4, WebM, MOV)
✅ **Max size** - 100MB per file
✅ **File management** - View, download, and delete uploaded files
✅ **Secure storage** - Files stored in Supabase Storage
✅ **Progress indicator** - Real-time upload progress

---

## File Storage Path

```
creative-assets/
└── clients/
    └── {client_id}/
        └── ideas/
            ├── {timestamp}_{random}.jpg
            └── {timestamp}_{random}.mp4
```

---

## Data Structure

Files are stored as JSONB array in `uploaded_files` column:

```json
[
  {
    "url": "https://xxx.supabase.co/storage/v1/object/public/creative-assets/clients/xxx/ideas/123.jpg",
    "path": "clients/xxx/ideas/123.jpg",
    "type": "image/jpeg",
    "name": "my-image.jpg",
    "size": 245760,
    "uploaded_at": "2025-01-21T10:30:00.000Z"
  }
]
```

---

## Modified Files

1. **src/components/creative/add-idea-dialog.tsx** - Added file upload UI and logic
2. **supabase/migrations/054_add_uploaded_files_to_creative_ideas.sql** - Database migration

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "يجب اختيار العميل أولاً" | Select client first in Planning tab |
| "File size is too large" | Max 100MB per file |
| "File type not supported" | Only images & videos are supported |
| Upload not visible | Scroll down in Creative tab |
| Save error | Apply the migration first |

---

**That's it! Enjoy the new feature! 🚀**
