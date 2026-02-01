# 📋 Instrucciones para Ejecutar el Testing de Subida de Fotos

## 🚀 Inicio Rápido

1. **Iniciar el servidor local:**
   ```bash
   cd /Users/santiagolagier/viajes-fran
   python3 -m http.server 8000
   ```

2. **Abrir en el navegador:**
   - **Aplicación principal:** http://localhost:8000/index.html
   - **Testing Runner:** http://localhost:8000/run-upload-tests.html

3. **Abrir DevTools:**
   - Presiona `F12` o `Cmd+Option+I` (Mac) / `Ctrl+Shift+I` (Windows/Linux)
   - Ve a la pestaña "Console" para ver logs y errores
   - Ve a la pestaña "Network" para monitorear las peticiones

## 📝 Cómo Usar el Testing Runner

El archivo `run-upload-tests.html` es una interfaz interactiva que te permite:

1. **Ver todos los tests** organizados por sección
2. **Marcar cada test** como:
   - ✅ Pasó
   - ❌ Falló
   - ⏭️ Omitido
3. **Marcar verificaciones** individuales con checkboxes
4. **Agregar notas** para cada test
5. **Reportar bugs** cuando un test falla
6. **Exportar resultados** en formato JSON

## 🧪 Ejecución de Tests

### Preparación

Antes de empezar, asegúrate de tener:
- ✅ La aplicación abierta en el navegador
- ✅ DevTools abierto (F12)
- ✅ Fotos de prueba listas:
  - Fotos con datos EXIF (GPS y fecha)
  - Fotos sin datos EXIF
  - Fotos en diferentes formatos (JPG, PNG, HEIC si es posible)
  - Fotos de diferentes tamaños (pequeñas <100KB, grandes 10+ MB)
- ✅ Conexión a internet activa

### Orden de Ejecución Recomendado

1. **2.1 Selección de Fuente** (TC-UPLOAD-001 a TC-UPLOAD-004)
2. **2.2 Procesamiento de Fotos** (TC-UPLOAD-005 a TC-UPLOAD-009)
3. **2.3 Progreso de Subida** (TC-UPLOAD-010 a TC-UPLOAD-012)
4. **2.4 Formatos y Tamaños** (TC-UPLOAD-013 a TC-UPLOAD-015)

## 📊 Documentación de Resultados

### Usando el Testing Runner (Recomendado)

1. Abre `run-upload-tests.html` en el navegador
2. Ejecuta cada test siguiendo los pasos indicados
3. Marca el resultado (Pasó/Falló/Omitido)
4. Completa las verificaciones con checkboxes
5. Agrega notas si es necesario
6. Si un test falla, completa el formulario de bug
7. Al finalizar, haz clic en "Exportar Resultados"

### Manualmente en TESTING_SUBIDA_FOTOS.md

Si prefieres documentar manualmente:

1. Abre `TESTING_SUBIDA_FOTOS.md`
2. Para cada test:
   - Marca las verificaciones con `- [x]` o `- [ ]`
   - Completa la sección de "Notas"
   - Si hay un bug, agrégalo en la sección "Bugs Encontrados"
3. Actualiza el resumen al final del documento

## 🐛 Reportar Bugs

Cuando encuentres un bug, documenta:

1. **Test donde se encontró:** TC-UPLOAD-XXX
2. **Descripción:** Qué está mal
3. **Severidad:** Crítica/Alta/Media/Baja
4. **Pasos para reproducir:** Lista numerada
5. **Resultado esperado:** Qué debería pasar
6. **Resultado actual:** Qué está pasando
7. **Screenshots:** Si es posible, agrega capturas

## ✅ Checklist de Verificación

Antes de considerar completado el testing:

- [ ] Todos los tests ejecutados (o marcados como omitidos con razón)
- [ ] Todas las verificaciones marcadas
- [ ] Notas agregadas donde sea necesario
- [ ] Bugs documentados con toda la información
- [ ] Resultados exportados o documentados en TESTING_SUBIDA_FOTOS.md
- [ ] Resumen actualizado con estadísticas

## 🎯 Próximos Pasos Después del Testing

1. Revisar todos los bugs encontrados
2. Priorizar fixes según severidad
3. Asignar bugs a desarrolladores
4. Continuar con el siguiente módulo de testing

## 💡 Tips

- **Fotos con EXIF:** Usa fotos tomadas con el teléfono con ubicación activada, o usa herramientas online para agregar datos EXIF
- **Simular errores de red:** Usa DevTools → Network → Throttling para simular conexiones lentas o offline
- **Fotos grandes:** Puedes crear imágenes grandes con editores de imagen o usar fotos RAW
- **Múltiples fotos:** Usa Ctrl/Cmd + clic para seleccionar múltiples fotos en el selector de archivos

---

**Fecha de creación:** $(date)
**Versión:** 1.0

