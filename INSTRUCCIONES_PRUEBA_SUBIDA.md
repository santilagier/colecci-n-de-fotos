# 📋 Instrucciones para Probar la Subida de Fotos

## 🚀 Preparación Inicial

### 1. Iniciar el servidor local

Abre una terminal y ejecuta:

```bash
cd /Users/santiagolagier/viajes-fran
python3 -m http.server 8000
```

Deberías ver un mensaje como:
```
Serving HTTP on 0.0.0.0 port 8000 ...
```

### 2. Abrir la aplicación

Abre tu navegador y ve a:
```
http://localhost:8000
```

### 3. Abrir DevTools

Presiona `F12` o `Cmd+Option+I` (Mac) / `Ctrl+Shift+I` (Windows/Linux) para abrir las herramientas de desarrollador.

**Importante:** Mantén la consola abierta durante todas las pruebas para ver los logs.

---

## ✅ Prueba 1: Subida Básica de Una Foto

### Pasos:

1. **Iniciar sesión**
   - Si no estás logueado, haz clic en "Continuar con Google" o usa "Magic Link"
   - Espera a que cargue la aplicación principal

2. **Abrir modal de subida**
   - Haz clic en el botón central con el símbolo **"+"** en la barra inferior
   - Deberías ver un modal con dos opciones:
     - "Tomar Foto"
     - "Elegir de Galería"

3. **Seleccionar foto**
   - Haz clic en **"Elegir de Galería"**
   - Selecciona **UNA foto** de tu computadora
   - Haz clic en "Abrir"

4. **Confirmar subida**
   - Deberías ver un modal de confirmación con la foto en preview
   - Verifica que la foto se ve correctamente
   - Haz clic en **"Confirmar y Cargar"**

5. **Observar el proceso**
   - Deberías ver un modal de progreso con:
     - Barra de progreso
     - Contador "1 / 1 fotos"
     - Nombre del archivo

6. **Verificar resultado**
   - ✅ El modal de progreso se cierra automáticamente
   - ✅ Aparece un mensaje de éxito (toast verde)
   - ✅ La foto aparece en el timeline (pantalla principal)
   - ✅ La foto muestra fecha y ubicación

### Verificaciones en Consola:

En la consola del navegador deberías ver:
```
📤 Uploading photo to Supabase...
✅ File uploaded to Storage: [path]
✅ Photo metadata saved to DB: [id]
✅ Photo synced successfully
```

### Verificaciones en Supabase:

1. Ve a tu proyecto en Supabase: https://supabase.com/dashboard
2. **Storage:**
   - Ve a Storage → `photos`
   - Deberías ver una carpeta con tu `user_id`
   - Dentro debería estar el archivo de la foto
3. **Base de datos:**
   - Ve a Table Editor → `photos`
   - Deberías ver un nuevo registro con:
     - Tu `user_id`
     - `storage_path` apuntando al archivo
     - `date`, `location`, `lat`, `lon` (si la foto tenía EXIF)

---

## ✅ Prueba 2: Subida Múltiple de Fotos

### Pasos:

1. **Abrir modal de subida**
   - Haz clic en el botón **"+"**

2. **Seleccionar múltiples fotos**
   - Haz clic en **"Elegir de Galería"**
   - Selecciona **3-5 fotos** (usa `Ctrl` o `Cmd` + clic para seleccionar múltiples)
   - Haz clic en "Abrir"

3. **Verificar preview**
   - Deberías ver todas las fotos en el modal de confirmación
   - Deberías ver un contador como "3 fotos seleccionadas"
   - Cada foto debería tener un checkbox y un botón de editar

4. **Confirmar subida**
   - Haz clic en **"Confirmar y Cargar"**

5. **Observar progreso**
   - El modal de progreso debería mostrar:
     - "1 / 3 fotos", "2 / 3 fotos", etc.
     - Barra de progreso actualizándose
     - Nombres de archivos siendo procesados

6. **Verificar resultado**
   - ✅ Todas las fotos aparecen en el timeline
   - ✅ Mensaje de éxito muestra cantidad correcta
   - ✅ Todas las fotos están en Supabase Storage
   - ✅ Todos los registros están en la tabla `photos`

---

## ✅ Prueba 3: Seleccionar/Deseleccionar Fotos

### Pasos:

1. **Seleccionar 5 fotos** para subir
2. **En el modal de confirmación:**
   - Haz clic en algunas fotos para deseleccionarlas (el checkbox debería cambiar)
   - Observa el contador: debería mostrar "X seleccionadas"
   - Haz clic en "Seleccionar todo" para seleccionar todas
   - Deselecciona 2 fotos manualmente

3. **Confirmar subida**
   - Haz clic en **"Confirmar y Cargar"**
   - **Verificar:** Solo se suben las 3 fotos seleccionadas (no las 5)

4. **Verificar resultado**
   - ✅ Solo 3 fotos aparecen en el timeline
   - ✅ Solo 3 fotos están en Supabase

---

## ✅ Prueba 4: Foto con Datos EXIF (GPS y Fecha)

### Preparación:

Necesitas una foto tomada con el teléfono con:
- Ubicación GPS activada
- Fecha de captura

Si no tienes, puedes usar una foto de tu teléfono que hayas tomado recientemente.

### Pasos:

1. **Subir foto con EXIF**
   - Selecciona una foto que tenga datos EXIF
   - Confirma la subida

2. **Verificar en consola:**
   ```
   📸 Extracting EXIF data from: [nombre]
   ✅ GPS found: [lat], [lon]
   ```

3. **Verificar resultado:**
   - ✅ La fecha de la foto aparece correctamente en el timeline
   - ✅ La ubicación aparece (ej: "Buenos Aires, Argentina")
   - ✅ La foto aparece en el mapa (si abres la vista de mapa)
   - ✅ En Supabase, el registro tiene `lat` y `lon` correctos

---

## ✅ Prueba 5: Foto sin Datos EXIF

### Pasos:

1. **Seleccionar foto sin EXIF**
   - Usa una foto descargada de internet o editada (que no tenga EXIF)
   - O usa una captura de pantalla

2. **Subir la foto**
   - Confirma la subida

3. **Verificar modal de ubicación**
   - ✅ Debería aparecer un modal pidiendo ubicación
   - ✅ Debería mostrar la foto
   - ✅ Debería tener un campo de búsqueda

4. **Seleccionar ubicación**
   - Escribe el nombre de una ciudad (ej: "Madrid")
   - Selecciona una opción de las sugerencias
   - Haz clic en **"Confirmar ubicación"**

5. **Verificar resultado:**
   - ✅ La foto se sube correctamente
   - ✅ Aparece en el timeline con la ubicación seleccionada
   - ✅ Se usa la fecha actual como fallback
   - ✅ En Supabase, el registro tiene la ubicación seleccionada

---

## ✅ Prueba 6: Manejo de Errores (Sin Conexión)

### Pasos:

1. **Desconectar internet**
   - En DevTools, ve a la pestaña **Network**
   - Selecciona **"Offline"** en el dropdown de throttling
   - O desconecta tu WiFi/datos

2. **Intentar subir una foto**
   - Selecciona una foto
   - Confirma la subida

3. **Verificar comportamiento:**
   - ✅ Se muestra un mensaje de error o información
   - ✅ La foto se guarda localmente
   - ✅ Aparece un mensaje indicando que se guardó localmente

4. **Reconectar internet**
   - Vuelve a poner **"Online"** en DevTools
   - O reconecta tu conexión

5. **Verificar sincronización:**
   - ✅ La foto debería sincronizarse automáticamente
   - ✅ O debería aparecer un botón para reintentar
   - ✅ La foto aparece en Supabase después de sincronizar

---

## ✅ Prueba 7: Reintentar Subida Fallida

### Pasos:

1. **Simular error de red**
   - En DevTools → Network
   - Selecciona **"Slow 3G"** o **"Offline"**

2. **Intentar subir una foto**
   - Selecciona una foto
   - Confirma la subida
   - Espera a que falle

3. **Verificar modal de errores:**
   - ✅ Debería aparecer una sección de errores en el modal de progreso
   - ✅ Debería mostrar el nombre del archivo y el error
   - ✅ Debería aparecer un botón **"Reintentar subidas fallidas"**

4. **Reconectar y reintentar**
   - Vuelve a poner **"Online"**
   - Haz clic en **"Reintentar subidas fallidas"**

5. **Verificar resultado:**
   - ✅ La foto se sube correctamente
   - ✅ Aparece en el timeline
   - ✅ Está en Supabase

---

## ✅ Prueba 8: Formatos Diferentes

### Pasos:

1. **Subir foto JPG/JPEG**
   - Selecciona una foto .jpg
   - Verifica que se procesa correctamente

2. **Subir foto PNG**
   - Selecciona una foto .png
   - Verifica que se procesa correctamente

3. **Verificar resultado:**
   - ✅ Ambos formatos se procesan
   - ✅ Ambos aparecen en el timeline
   - ✅ Ambos están en Supabase Storage
   - ✅ No hay errores en la consola

---

## ✅ Prueba 9: Fotos Grandes (Compresión)

### Pasos:

1. **Seleccionar foto grande**
   - Usa una foto de más de 10 MB (si tienes)
   - O una foto de más de 500 KB

2. **Subir la foto**
   - Confirma la subida
   - Observa la consola

3. **Verificar compresión:**
   - En la consola deberías ver:
     ```
     Compressed: [tamaño original]KB → [tamaño comprimido]KB
     ```

4. **Verificar resultado:**
   - ✅ La foto se procesa sin congelar la UI
   - ✅ La foto se sube correctamente
   - ✅ La calidad sigue siendo aceptable
   - ✅ El tamaño del archivo en Storage es menor

---

## ✅ Prueba 10: Editar Foto Antes de Subir

### Pasos:

1. **Seleccionar una foto**
   - Selecciona una foto para subir
   - En el modal de confirmación, haz clic en el **icono de lápiz** en una foto

2. **Editar la foto**
   - Deberías ver el editor de fotos
   - Prueba:
     - Rotar la foto
     - Aplicar un filtro
     - Ajustar brillo/contraste
   - Haz clic en **"Aplicar"**

3. **Verificar resultado:**
   - ✅ La foto editada aparece en el preview
   - ✅ Al subir, se usa la versión editada
   - ✅ La foto editada aparece en el timeline
   - ✅ Los datos EXIF originales se preservan (GPS, fecha)

---

## 🔍 Verificaciones en Supabase

Después de cada prueba, verifica en Supabase:

### Storage:
1. Ve a **Storage** → **photos**
2. Deberías ver:
   - Una carpeta con tu `user_id`
   - Los archivos de las fotos subidas
   - Los nombres deberían ser timestamps

### Base de Datos:
1. Ve a **Table Editor** → **photos**
2. Deberías ver registros con:
   - `user_id`: Tu ID de usuario
   - `storage_path`: Path del archivo en Storage
   - `date`: Fecha de la foto
   - `location`: Ubicación
   - `lat`, `lon`: Coordenadas (si tenía GPS)
   - `country`, `country_code`: País

### Verificar URL de Foto:
1. En la tabla `photos`, copia el `storage_path`
2. Ve a **Storage** → **photos**
3. Busca el archivo
4. Haz clic derecho → **"Get public URL"** o **"Copy URL"**
5. Abre la URL en una nueva pestaña
6. ✅ La foto debería cargarse correctamente

---

## 🐛 Solución de Problemas

### Problema: La foto no aparece en el timeline

**Solución:**
1. Abre la consola del navegador
2. Busca errores en rojo
3. Verifica que `dataManager.addPhoto()` fue llamado
4. Verifica que `uiManager.renderTimeline()` se ejecutó
5. Recarga la página (F5)

### Problema: Error al subir a Supabase

**Solución:**
1. Verifica que estás logueado (sesión activa)
2. Verifica la consola para ver el error específico
3. Verifica que el bucket `photos` existe en Supabase
4. Verifica las políticas RLS en Supabase
5. Verifica que tienes permisos de escritura

### Problema: URL de foto no funciona

**Solución:**
1. Verifica que el archivo existe en Storage
2. Verifica las políticas de Storage en Supabase
3. Las URLs firmadas expiran después de 1 hora
4. Si expiró, la app debería regenerarla automáticamente

### Problema: Foto no se sincroniza después de reconectar

**Solución:**
1. Verifica que hay conexión a internet
2. Verifica que estás logueado
3. Espera unos segundos (la sincronización es automática)
4. Si no funciona, recarga la página

---

## 📊 Checklist de Verificación Final

Después de todas las pruebas, verifica:

- [ ] Se pueden subir fotos individuales
- [ ] Se pueden subir múltiples fotos
- [ ] Se pueden seleccionar/deseleccionar fotos
- [ ] Las fotos con EXIF extraen GPS y fecha correctamente
- [ ] Las fotos sin EXIF permiten seleccionar ubicación manualmente
- [ ] Las fotos se guardan en Supabase Storage
- [ ] Las fotos se guardan en la base de datos
- [ ] Las fotos aparecen en el timeline
- [ ] Las fotos se muestran correctamente (imágenes cargan)
- [ ] El manejo de errores funciona (offline)
- [ ] La sincronización automática funciona
- [ ] El reintento de subidas fallidas funciona
- [ ] La compresión de fotos grandes funciona
- [ ] El editor de fotos funciona antes de subir

---

## 🎯 Resultado Esperado

Si todas las pruebas pasan, deberías tener:

1. ✅ Fotos subidas correctamente
2. ✅ Fotos visibles en el timeline
3. ✅ Fotos guardadas en Supabase Storage
4. ✅ Registros en la tabla `photos` de Supabase
5. ✅ URLs de fotos funcionando
6. ✅ Manejo de errores funcionando
7. ✅ Sincronización automática funcionando

---

## 💡 Tips

- **Mantén la consola abierta** para ver los logs detallados
- **Usa fotos de prueba pequeñas** para pruebas rápidas
- **Verifica Supabase después de cada prueba** para confirmar que se guardó
- **Prueba en diferentes navegadores** si es posible
- **Prueba en móvil** también si tienes acceso

---

**¡Listo para probar!** 🚀

Si encuentras algún problema, revisa la consola del navegador y el documento `VERIFICACION_FLUJO_SUBIDA.md` para más detalles técnicos.

