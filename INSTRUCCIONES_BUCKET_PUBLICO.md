# Instrucciones: Hacer el Bucket Público para URLs Permanentes

## Problema Resuelto

Las fotos se subían correctamente a Supabase, pero al hacer refresh se perdían porque:
- El bucket era privado y se usaban URLs públicas que no funcionaban
- Las signed URLs expiran después de 1 hora, no son permanentes

## Solución Implementada

**Bucket público con políticas RLS** - Esto permite:
- ✅ URLs públicas permanentes que nunca expiran
- ✅ Seguridad mediante RLS (solo el usuario puede ver sus propias fotos)
- ✅ Las fotos se guardan permanentemente en la app

## Pasos para Aplicar en Supabase

### Opción 1: Usar la migración SQL (Recomendado)

1. Ve a tu proyecto en Supabase
2. Abre el **SQL Editor**
3. Ejecuta la migración `migrations/003_make_bucket_public.sql`:

```sql
-- Update bucket to be public (allows permanent URLs that never expire)
UPDATE storage.buckets
SET public = true
WHERE id = 'photos';
```

4. Verifica que el cambio se aplicó:

```sql
SELECT id, name, public, created_at 
FROM storage.buckets 
WHERE id = 'photos';
```

Deberías ver `public = true`

### Opción 2: Usar la interfaz de Supabase

1. Ve a **Storage** en el menú lateral
2. Haz clic en el bucket `photos`
3. Ve a la pestaña **Settings**
4. Activa el toggle **"Public bucket"**
5. Guarda los cambios

## Verificación

Después de hacer el bucket público:

1. **Sube una foto** en la app
2. **Haz refresh** de la página
3. **La foto debería aparecer** correctamente
4. Las URLs serán permanentes y nunca expirarán

## Seguridad

⚠️ **Importante**: Aunque el bucket es público, las políticas RLS siguen protegiendo los archivos:

- Los usuarios solo pueden ver fotos en su propia carpeta (`{user_id}/`)
- Las políticas RLS verifican que `auth.uid()` coincida con el folder
- Si alguien intenta acceder a una foto de otro usuario, recibirá un error 403

## Cambios en el Código

El código ya está actualizado para usar URLs públicas permanentes:

- `js/modules/supabase-sync.js`: Genera URLs públicas en lugar de signed URLs
- `migrations/002_storage_policies.sql`: Actualizado para crear bucket público
- `migrations/003_make_bucket_public.sql`: Nueva migración para actualizar bucket existente

## Notas

- Si ya tienes fotos subidas con el bucket privado, necesitarás hacer el bucket público para que funcionen
- Las nuevas fotos subidas después de este cambio tendrán URLs permanentes
- Las fotos antiguas también funcionarán una vez que el bucket sea público

