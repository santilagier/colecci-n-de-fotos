# ⚡ Quick Start - Prueba Rápida de Subida

## 🚀 Inicio Rápido (3 pasos)

```bash
# 1. Iniciar servidor
cd /Users/santiagolagier/viajes-fran
python3 -m http.server 8000

# 2. Abrir navegador
# Ve a: http://localhost:8000

# 3. Abrir DevTools
# Presiona F12
```

## ✅ Prueba Básica (5 minutos)

1. **Login** → "Continuar con Google"
2. **Clic en botón "+"** (centro, barra inferior)
3. **"Elegir de Galería"** → Selecciona 1 foto
4. **"Confirmar y Cargar"**
5. **Verificar:**
   - ✅ Foto aparece en timeline
   - ✅ Consola muestra: "✅ Photo metadata saved to DB"
   - ✅ En Supabase Storage → `photos` → ver archivo
   - ✅ En Supabase Table Editor → `photos` → ver registro

## 🔍 Verificaciones Rápidas

### En el Navegador:
- ✅ Foto visible en timeline
- ✅ Fecha y ubicación mostradas
- ✅ Imagen carga correctamente

### En la Consola (F12):
```
📤 Uploading photo to Supabase...
✅ File uploaded to Storage: [path]
✅ Photo metadata saved to DB: [id]
```

### En Supabase Dashboard:
1. **Storage** → `photos` → Ver archivo
2. **Table Editor** → `photos` → Ver registro con todos los campos

## 📋 Pruebas Adicionales

Para pruebas completas, ver: `INSTRUCCIONES_PRUEBA_SUBIDA.md`

- Prueba 2: Múltiples fotos
- Prueba 3: Seleccionar/deseleccionar
- Prueba 4: Foto con EXIF (GPS)
- Prueba 5: Foto sin EXIF
- Prueba 6: Manejo de errores (offline)
- Prueba 7: Reintentar subida fallida
- Prueba 8: Formatos diferentes (JPG, PNG)
- Prueba 9: Fotos grandes (compresión)
- Prueba 10: Editar foto antes de subir

## 🐛 Problemas Comunes

**Foto no aparece:**
- Verifica consola (F12) para errores
- Recarga página (F5)
- Verifica que estás logueado

**Error al subir:**
- Verifica sesión activa
- Verifica bucket `photos` existe en Supabase
- Verifica políticas RLS

**URL no funciona:**
- URLs expiran después de 1 hora
- Verifica políticas de Storage
- La app regenera automáticamente

---

**Documento completo:** `INSTRUCCIONES_PRUEBA_SUBIDA.md`

