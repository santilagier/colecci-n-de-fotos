-- ==========================================
-- MAKE BUCKET PUBLIC FOR PERMANENT URLS (VERSIÓN MEJORADA)
-- ==========================================
-- Esta migración hace el bucket público para URLs permanentes
-- Las políticas RLS siguen protegiendo el acceso

-- Primero verifica si el bucket existe
DO $$
BEGIN
    -- Verificar si el bucket existe
    IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'photos') THEN
        -- Actualizar el bucket existente
        UPDATE storage.buckets
        SET public = true
        WHERE id = 'photos';
        
        RAISE NOTICE 'Bucket "photos" actualizado a público';
    ELSE
        -- Crear el bucket si no existe
        INSERT INTO storage.buckets (id, name, public)
        VALUES ('photos', 'photos', true);
        
        RAISE NOTICE 'Bucket "photos" creado como público';
    END IF;
END $$;

-- Verificar el cambio
SELECT 
    id, 
    name, 
    public, 
    created_at,
    CASE 
        WHEN public THEN '✅ Bucket es público - URLs permanentes habilitadas'
        ELSE '❌ Bucket es privado - URLs expiran'
    END as status
FROM storage.buckets 
WHERE id = 'photos';

