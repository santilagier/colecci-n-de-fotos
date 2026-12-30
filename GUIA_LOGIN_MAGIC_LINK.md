# Guía: Login con Magic Link

## ✅ Mejoras Implementadas

1. **Mejor manejo del callback**: Detecta cuando vuelves del email y procesa el login automáticamente
2. **Limpieza de URL**: Elimina los tokens de la URL después del login
3. **Mejor feedback**: Mensajes más claros sobre qué hacer
4. **Manejo de errores**: Muestra errores específicos si algo falla

## 🔧 Verificación en Supabase

Para que el magic link funcione, verifica en Supabase:

### 1. Email Provider Habilitado

1. Ve a **Authentication** → **Providers**
2. Busca **Email**
3. Asegúrate de que está **habilitado** (toggle activado)
4. Verifica estas opciones:
   - ✅ **Enable Email provider**: Activado
   - ✅ **Enable Email Confirmations**: Activado (recomendado)
   - ✅ **Secure email change**: Activado (recomendado)

### 2. URL de Redirección Configurada

1. Ve a **Authentication** → **URL Configuration**
2. En **Redirect URLs**, agrega tu URL de producción:
   - Si estás en Vercel: `https://tu-dominio.vercel.app`
   - Si estás en localhost: `http://localhost:3000` (o el puerto que uses)
   - Puedes usar wildcards: `https://*.vercel.app` para todos los subdominios

### 3. Plantilla de Email (Opcional)

1. Ve a **Authentication** → **Email Templates**
2. Puedes personalizar el email del magic link
3. Por defecto, Supabase envía un email con el enlace

## 🧪 Cómo Probar

### Paso 1: Solicitar Magic Link

1. Abre la app
2. Ingresa tu email en el campo
3. Haz clic en **"Enviar Magic Link"**
4. Deberías ver: **"✅ ¡Magic link enviado! Revisa tu email"**

### Paso 2: Revisar Email

1. Abre tu bandeja de entrada
2. Busca un email de Supabase (puede estar en spam)
3. El asunto será algo como: **"Confirm your signup"** o **"Magic Link"**
4. Haz clic en el botón o enlace del email

### Paso 3: Verificar Login

1. Después de hacer clic, serás redirigido a la app
2. Deberías ver la app (no la pantalla de login)
3. En la consola (F12) deberías ver: **"✅ Login successful: tu@email.com"**

## 🐛 Troubleshooting

### Problema: No llega el email

**Soluciones:**
1. Revisa la carpeta de **spam**
2. Verifica que el email provider esté habilitado en Supabase
3. Verifica que el email sea válido
4. Espera unos minutos (puede tardar)
5. Revisa los logs de Supabase: **Authentication** → **Logs**

### Problema: El enlace no funciona

**Soluciones:**
1. Verifica que la URL de redirección esté configurada en Supabase
2. El enlace expira después de 1 hora - solicita uno nuevo
3. Verifica que estés usando la misma URL que configuraste

### Problema: Error "Invalid redirect URL"

**Solución:**
1. Ve a **Authentication** → **URL Configuration**
2. Agrega tu URL exacta en **Redirect URLs**
3. Incluye el protocolo: `https://` o `http://`

### Problema: Se queda en "Procesando inicio de sesión..."

**Soluciones:**
1. Abre la consola (F12) y busca errores
2. Verifica que Supabase esté configurado correctamente
3. Recarga la página
4. Intenta de nuevo con un nuevo magic link

### Problema: Vuelve a la pantalla de login

**Soluciones:**
1. Verifica que el email provider esté habilitado
2. Revisa la consola (F12) para ver errores
3. Verifica que las políticas RLS permitan el acceso
4. Intenta con Google login como alternativa

## 📝 Logs Útiles

En la consola del navegador (F12), deberías ver:

```
🔐 Initializing Supabase Authentication...
Sending magic link to: tu@email.com
✅ Magic link sent successfully
🔄 Magic link callback detected, processing...
👤 Auth State Change: SIGNED_IN
✅ Login successful: tu@email.com
```

Si ves errores, cópialos y compártelos para debugging.

## 🔄 Alternativa: Google Login

Si el magic link no funciona, puedes usar **"Continuar con Google"**:

1. Haz clic en el botón de Google
2. Autoriza la app
3. Serás redirigido automáticamente

## ✅ Checklist de Verificación

- [ ] Email provider habilitado en Supabase
- [ ] URL de redirección configurada
- [ ] Email llega a tu bandeja (o spam)
- [ ] El enlace del email funciona
- [ ] Se redirige correctamente a la app
- [ ] La sesión se mantiene después del refresh

