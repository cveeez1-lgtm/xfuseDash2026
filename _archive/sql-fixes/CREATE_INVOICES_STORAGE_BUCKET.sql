-- ============================================================
-- إنشاء Storage Bucket للفواتير
-- ============================================================
-- انسخ والصق في Supabase SQL Editor
-- ============================================================

-- إنشاء Bucket للفواتير
INSERT INTO storage.buckets (id, name, public)
VALUES ('invoices', 'invoices', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies للفواتير
CREATE POLICY "Users can upload invoice files"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'invoices' AND
        auth.role() = 'authenticated'
    );

CREATE POLICY "Anyone can view invoice files"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'invoices');

CREATE POLICY "Users can delete their own invoice files"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'invoices' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

-- التحقق من النتيجة
SELECT id, name, public FROM storage.buckets WHERE id = 'invoices';

-- ============================================================
-- ✅ النتيجة المتوقعة:
-- ============================================================
-- 1. ✅ Bucket: invoices
-- 2. ✅ Public: true
-- 3. ✅ 3 Policies
-- ============================================================
