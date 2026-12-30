-- ==========================================
-- SETUP COMPLETO DE SUPABASE PARA VIAJES FRAN
-- ==========================================
-- Este script configura TODO lo necesario para que funcione la subida de fotos
-- Ejecuta este script completo en el SQL Editor de Supabase
-- 
-- INSTRUCCIONES:
-- 1. Ve a Supabase Dashboard → SQL Editor
-- 2. Haz clic en "New query"
-- 3. Copia y pega TODO este script
-- 4. Haz clic en "Run" (o Ctrl+Enter)
-- 5. Verifica que todos los mensajes digan "Success"

-- ==========================================
-- PASO 1: CREAR TABLA PHOTOS
-- ==========================================

-- Crear tabla de fotos si no existe
CREATE TABLE IF NOT EXISTS photos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  location TEXT,
  lat DOUBLE PRECISION,
  lon DOUBLE PRECISION,
  date TEXT,
  note_title TEXT,
  note_description TEXT,
  country TEXT,
  country_code TEXT,
  storage_path TEXT,
  thumb_path TEXT,
  is_favorite BOOLEAN DEFAULT false,
  milestone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear índice para búsquedas por usuario
CREATE INDEX IF NOT EXISTS idx_photos_user_id ON photos(user_id);
CREATE INDEX IF NOT EXISTS idx_photos_created_at ON photos(created_at DESC);

-- ==========================================
-- PASO 2: HABILITAR RLS Y CREAR POLÍTICAS
-- ==========================================

-- Habilitar Row Level Security
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

-- Eliminar políticas existentes si existen (para evitar duplicados)
DROP POLICY IF EXISTS "Users can view own photos" ON photos;
DROP POLICY IF EXISTS "Users can insert own photos" ON photos;
DROP POLICY IF EXISTS "Users can update own photos" ON photos;
DROP POLICY IF EXISTS "Users can delete own photos" ON photos;

-- Política: Los usuarios solo ven sus propias fotos
CREATE POLICY "Users can view own photos"
ON photos FOR SELECT
USING (auth.uid() = user_id);

-- Política: Los usuarios solo pueden insertar sus propias fotos
CREATE POLICY "Users can insert own photos"
ON photos FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Política: Los usuarios solo pueden actualizar sus propias fotos
CREATE POLICY "Users can update own photos"
ON photos FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Política: Los usuarios solo pueden borrar sus propias fotos
CREATE POLICY "Users can delete own photos"
ON photos FOR DELETE
USING (auth.uid() = user_id);

-- ==========================================
-- PASO 3: CONFIGURAR STORAGE BUCKET
-- ==========================================

-- Crear bucket de fotos (público para URLs permanentes)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('photos', 'photos', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO UPDATE 
SET public = true,
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

-- ==========================================
-- PASO 4: POLÍTICAS DE STORAGE
-- ==========================================

-- Eliminar políticas existentes de storage
DROP POLICY IF EXISTS "Users can upload their own photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own photos" ON storage.objects;

-- Política: Los usuarios pueden subir fotos a su propia carpeta
CREATE POLICY "Users can upload their own photos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'photos' AND
  (auth.uid())::text = (storage.foldername(name))[1]
);

-- Política: Los usuarios pueden ver sus propias fotos
CREATE POLICY "Users can view their own photos"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'photos' AND
  (auth.uid())::text = (storage.foldername(name))[1]
);

-- Política: Los usuarios pueden actualizar sus propias fotos
CREATE POLICY "Users can update their own photos"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'photos' AND
  (auth.uid())::text = (storage.foldername(name))[1]
)
WITH CHECK (
  bucket_id = 'photos' AND
  (auth.uid())::text = (storage.foldername(name))[1]
);

-- Política: Los usuarios pueden borrar sus propias fotos
CREATE POLICY "Users can delete their own photos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'photos' AND
  (auth.uid())::text = (storage.foldername(name))[1]
);

-- ==========================================
-- PASO 5: VERIFICACIÓN
-- ==========================================

-- Verificar que la tabla existe
SELECT 
    '✅ Tabla photos creada' AS status,
    COUNT(*) AS total_photos
FROM photos;

-- Verificar que RLS está habilitado
SELECT 
    '✅ RLS habilitado' AS status,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename = 'photos';

-- Verificar políticas de la tabla
SELECT 
    '✅ Políticas de tabla' AS status,
    policyname,
    cmd
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename = 'photos';

-- Verificar bucket
SELECT 
    '✅ Bucket configurado' AS status,
    id,
    name,
    public,
    file_size_limit
FROM storage.buckets 
WHERE id = 'photos';

-- Verificar políticas de storage
SELECT 
    '✅ Políticas de storage' AS status,
    policyname,
    cmd
FROM pg_policies 
WHERE schemaname = 'storage' 
AND tablename = 'objects'
AND policyname LIKE '%photos%';

-- ==========================================
-- MENSAJE FINAL
-- ==========================================
SELECT '🎉 ¡Configuración completa! Todo está listo para subir fotos.' AS mensaje_final;

