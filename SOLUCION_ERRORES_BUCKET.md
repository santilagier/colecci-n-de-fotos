# Solución de Errores al Hacer el Bucket Público

## Errores Comunes y Soluciones

### Error 1: "permission denied for table storage.buckets"

**Causa**: No tienes permisos para modificar directamente la tabla `storage.buckets`.

**Solución**: Usa la interfaz de Supabase en lugar de SQL:

1. Ve a **Storage** en el menú lateral
2. Haz clic en el bucket `photos`
3. Ve a la pestaña **Settings** (Configuración)
4. Busca la opción **"Public bucket"** o **"Bucket público"**
5. Activa el toggle
6. Guarda los cambios

### Error 2: "relation storage.buckets does not exist"

**Causa**: Estás usando una versión antigua de Supabase o el esquema no está disponible.

**Solución**: Usa la interfaz de Supabase (mismo proceso que Error 1).

### Error 3: "bucket does not exist"

**Causa**: El bucket `photos` no ha sido creado todavía.

**Solución**: Primero crea el bucket:

1. Ve a **Storage** en el menú lateral
2. Haz clic en **"New bucket"** o **"Nuevo bucket"**
3. Nombre: `photos`
4. **IMPORTANTE**: Activa **"Public bucket"** desde el inicio
5. Haz clic en **"Create bucket"**

### Error 4: Cualquier otro error SQL

**Solución**: Usa la interfaz de Supabase (más fácil y confiable):

1. Ve a **Storage** → **photos** → **Settings**
2. Activa **"Public bucket"**
3. Guarda

## Método Recomendado: Interfaz de Supabase

**Este es el método más fácil y evita errores SQL:**

1. **Abre Supabase Dashboard**
2. **Ve a Storage** (en el menú lateral)
3. **Haz clic en el bucket `photos`**
4. **Ve a la pestaña "Settings"** o **"Configuración"**
5. **Busca "Public bucket"** o **"Bucket público"**
6. **Activa el toggle** (debe quedar en verde/activado)
7. **Guarda los cambios**

## Verificación

Después de hacer el bucket público:

1. Ve a **Storage** → **photos** → **Settings**
2. Deberías ver **"Public bucket: Enabled"** o **"Bucket público: Habilitado"**
3. Prueba subiendo una foto en la app
4. Haz refresh - la foto debería aparecer

## Nota Importante

Si ya tienes fotos subidas, después de hacer el bucket público:
- Las nuevas fotos tendrán URLs permanentes
- Las fotos antiguas también funcionarán con URLs públicas
- No necesitas re-subir las fotos existentes

