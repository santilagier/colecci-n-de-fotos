# 🚀 Instrucciones Completas para Configurar Supabase

## ⚠️ IMPORTANTE: Ejecuta estos pasos en orden

### Paso 1: Abrir SQL Editor en Supabase

1. Ve a tu proyecto en Supabase: https://supabase.com/dashboard
2. En el menú lateral, haz clic en **"SQL Editor"** (ícono de terminal)
3. Haz clic en **"New query"** (botón verde arriba a la derecha)

### Paso 2: Ejecutar Script Completo

1. Abre el archivo: `migrations/000_COMPLETE_SETUP.sql`
2. **Copia TODO el contenido** del archivo
3. Pégalo en el SQL Editor de Supabase
4. Haz clic en **"Run"** (o presiona `Ctrl+Enter` / `Cmd+Enter`)
5. Espera a que termine (debería tomar unos segundos)

### Paso 3: Verificar que Funcionó

Después de ejecutar, deberías ver varios mensajes de éxito:

```
✅ Tabla photos creada
✅ RLS habilitado  
✅ Políticas de tabla
✅ Bucket configurado
✅ Políticas de storage
🎉 ¡Configuración completa! Todo está listo para subir fotos.
```

Si ves errores, compártelos y los corregimos.

### Paso 4: Verificar Bucket Público (Interfaz)

1. Ve a **Storage** en el menú lateral
2. Haz clic en el bucket **"photos"**
3. Ve a la pestaña **"Settings"**
4. Verifica que **"Public bucket"** esté **activado** (toggle verde)
5. Si no está activado, actívalo y guarda

### Paso 5: Verificar Políticas RLS (Interfaz)

**Para la tabla `photos`:**
1. Ve a **Table Editor** en el menú lateral
2. Haz clic en la tabla **"photos"**
3. Ve a la pestaña **"Policies"**
4. Deberías ver 4 políticas:
   - ✅ Users can view own photos
   - ✅ Users can insert own photos
   - ✅ Users can update own photos
   - ✅ Users can delete own photos

**Para Storage:**
1. Ve a **Storage** → **photos**
2. Ve a la pestaña **"Policies"**
3. Deberías ver 4 políticas:
   - ✅ Users can upload their own photos
   - ✅ Users can view their own photos
   - ✅ Users can update their own photos
   - ✅ Users can delete their own photos

### Paso 6: Configurar URL de Redirección

1. Ve a **Authentication** → **URL Configuration**
2. En **"Redirect URLs"**, agrega:
   ```
   http://localhost:3000
   http://localhost:3000/
   https://tu-dominio.vercel.app
   https://tu-dominio.vercel.app/
   ```
3. Guarda los cambios

### Paso 7: Probar

1. Recarga tu app local
2. Haz login con magic link
3. Sube una foto
4. Verifica en la consola que veas:
   ```
   📤 Uploading for user: ...
   ✅ File uploaded to Storage: ...
   ✅ Photo metadata saved to DB: ...
   ```
5. Haz refresh de la página
6. La foto debería aparecer

## 🐛 Si Algo Falla

### Error: "relation already exists"
- **Solución**: El script usa `CREATE TABLE IF NOT EXISTS`, así que está bien. Puedes ignorarlo.

### Error: "policy already exists"
- **Solución**: El script elimina políticas existentes primero. Si persiste, ejecuta solo la parte de `DROP POLICY` manualmente.

### Error: "bucket already exists"
- **Solución**: El script usa `ON CONFLICT DO UPDATE`, así que está bien. Solo actualiza la configuración.

### Error: "permission denied"
- **Solución**: Asegúrate de estar en el SQL Editor con permisos de administrador (deberías tenerlos por defecto).

## ✅ Checklist Final

- [ ] Script SQL ejecutado sin errores críticos
- [ ] Tabla `photos` existe en Table Editor
- [ ] Bucket `photos` es público (Settings → Public bucket: Enabled)
- [ ] 4 políticas RLS en tabla `photos`
- [ ] 4 políticas RLS en bucket `photos`
- [ ] URLs de redirección configuradas
- [ ] Login funciona
- [ ] Subida de fotos funciona
- [ ] Fotos persisten después de refresh

## 📞 Si Necesitas Ayuda

Comparte:
1. Los errores exactos que ves en el SQL Editor
2. Los errores en la consola del navegador (F12)
3. Screenshot de las políticas si es posible

