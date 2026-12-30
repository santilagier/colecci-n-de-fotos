# Guía de Debugging: Errores al Subir/Cargar Fotos

## Cómo Obtener el Error Exacto

1. **Abre la consola del navegador:**
   - Presiona `F12` o `Ctrl+Shift+I` (Windows/Linux)
   - O `Cmd+Option+I` (Mac)
   - Ve a la pestaña **"Console"**

2. **Busca mensajes de error:**
   - Busca líneas que empiecen con `❌` o `Error`
   - Copia el mensaje completo

3. **Revisa la pestaña Network (Red):**
   - Ve a la pestaña **"Network"** en las herramientas de desarrollador
   - Filtra por **"Img"** o **"XHR"**
   - Busca peticiones que fallen (en rojo)
   - Haz clic en ellas para ver el error

## Errores Comunes y Soluciones

### Error 403 Forbidden

**Mensaje:** `403 Forbidden` o `new row violates row-level security policy`

**Causa:** Las políticas RLS están bloqueando el acceso

**Solución:**
1. Verifica que estás autenticado (sesión activa)
2. Verifica las políticas RLS en Supabase:
   - Ve a **Storage** → **photos** → **Policies**
   - Asegúrate de que existe la política "Users can view their own photos"
3. Verifica que el `user_id` en la base de datos coincide con tu `auth.uid()`

### Error 404 Not Found

**Mensaje:** `404 Not Found` o `The resource was not found`

**Causa:** 
- La URL de la foto es incorrecta
- El archivo no existe en Storage
- El bucket no es público

**Solución:**
1. Verifica que el bucket es público:
   - **Storage** → **photos** → **Settings** → **Public bucket: Enabled**
2. Verifica que el `storage_path` en la base de datos es correcto
3. Verifica que el archivo existe en Storage:
   - **Storage** → **photos** → Busca el archivo

### Error de CORS

**Mensaje:** `CORS policy` o `Access-Control-Allow-Origin`

**Causa:** Problema de configuración de CORS en Supabase

**Solución:**
- Esto es raro en Supabase, pero verifica que tu dominio esté permitido
- Contacta con soporte de Supabase si persiste

### Error: "No user ID available"

**Mensaje:** `📷 No user ID available, cannot fetch photos`

**Causa:** No hay sesión activa o el usuario no está autenticado

**Solución:**
1. Verifica que estás logueado
2. Recarga la página
3. Si estás en modo desarrollo, verifica `DEV_USER_ID` en la configuración

### Error: "Storage upload error"

**Mensaje:** `❌ Storage upload error`

**Causa:** Problema al subir el archivo a Storage

**Solución:**
1. Verifica que el bucket existe: **Storage** → Debe existir `photos`
2. Verifica las políticas de INSERT:
   - **Storage** → **photos** → **Policies**
   - Debe existir "Users can upload their own photos"
3. Verifica que tienes espacio en Supabase
4. Verifica el tamaño del archivo (límites de Supabase)

### Error: "Database insert error"

**Mensaje:** `❌ Database insert error`

**Causa:** Problema al insertar en la base de datos

**Solución:**
1. Verifica que la tabla `photos` existe
2. Verifica las políticas RLS de la tabla:
   - **Table Editor** → **photos** → **Policies**
   - Debe existir "Users can insert own photos"
3. Verifica que todos los campos requeridos están presentes

## Pasos de Verificación Rápida

1. ✅ **Bucket es público:**
   - Storage → photos → Settings → Public bucket: Enabled

2. ✅ **Políticas RLS de Storage:**
   - Storage → photos → Policies
   - Debe tener: "Users can view their own photos"
   - Debe tener: "Users can upload their own photos"

3. ✅ **Políticas RLS de Tabla:**
   - Table Editor → photos → Policies
   - Debe tener: "Users can view own photos"
   - Debe tener: "Users can insert own photos"

4. ✅ **Sesión activa:**
   - Abre consola (F12)
   - Busca: `🔄 Session found` o `🔓 No active session`

5. ✅ **Archivo existe:**
   - Storage → photos → Busca tu archivo por user_id

## Información para Compartir

Si necesitas ayuda, comparte:

1. **El error completo de la consola** (copia y pega)
2. **Screenshot de la consola** si es posible
3. **Qué estabas haciendo** cuando ocurrió el error:
   - ¿Subiendo una foto?
   - ¿Cargando fotos al hacer refresh?
   - ¿Ambas?

4. **Estado de Supabase:**
   - ¿El bucket es público? (Sí/No)
   - ¿Estás autenticado? (Sí/No)
   - ¿Existen las políticas RLS? (Sí/No)

