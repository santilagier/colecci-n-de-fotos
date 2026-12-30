# Configurar Redirección en Supabase

## Problema

El magic link te redirige a Vercel en lugar de localhost cuando trabajas localmente.

## Solución

Necesitas configurar las URLs de redirección en Supabase para que funcionen tanto en localhost como en producción.

### Pasos:

1. **Ve a Supabase Dashboard**
   - Abre tu proyecto en Supabase

2. **Ve a Authentication → URL Configuration**
   - En el menú lateral, busca **Authentication**
   - Haz clic en **URL Configuration**

3. **Agrega las URLs de redirección:**
   
   **Para desarrollo (localhost):**
   ```
   http://localhost:3000
   http://localhost:3000/
   http://127.0.0.1:3000
   http://127.0.0.1:3000/
   ```
   
   **Para producción (Vercel):**
   ```
   https://tu-dominio.vercel.app
   https://tu-dominio.vercel.app/
   ```
   
   O si quieres permitir cualquier subdominio de Vercel:
   ```
   https://*.vercel.app
   ```

4. **Guarda los cambios**

## Nota Importante

- Puedes agregar múltiples URLs separadas por comas
- Las URLs deben coincidir exactamente (incluyendo el puerto para localhost)
- Si usas un puerto diferente a 3000, ajusta las URLs

## Verificación

Después de configurar:
1. Solicita un nuevo magic link
2. Haz clic en el enlace del email
3. Deberías ser redirigido a la URL correcta (localhost si estás en local, Vercel si estás en producción)

