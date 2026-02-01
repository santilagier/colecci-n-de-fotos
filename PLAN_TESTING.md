# 🧪 Plan de Testing - Recuerdos de Fran

## 📋 Índice
1. [Testing de Autenticación](#1-testing-de-autenticación)
2. [Testing de Subida de Fotos](#2-testing-de-subida-de-fotos)
3. [Testing de Visualización](#3-testing-de-visualización)
4. [Testing de Editor de Fotos](#4-testing-de-editor-de-fotos)
5. [Testing de Mapa](#5-testing-de-mapa)
6. [Testing de Álbumes](#6-testing-de-álbumes)
7. [Testing de Configuración](#7-testing-de-configuración)
8. [Testing de Backup y Sincronización](#8-testing-de-backup-y-sincronización)
9. [Testing de Notas y Hitos](#9-testing-de-notas-y-hitos)
10. [Testing de Rendimiento](#10-testing-de-rendimiento)
11. [Testing de Compatibilidad](#11-testing-de-compatibilidad)
12. [Testing de Seguridad](#12-testing-de-seguridad)
13. [Testing de Usabilidad](#13-testing-de-usabilidad)

---

## 1. Testing de Autenticación

### 1.1 Magic Link (Email)
- [ ] **TC-AUTH-001**: Ingresar email válido y solicitar magic link
  - Verificar que se muestra mensaje de confirmación
  - Verificar que el email se envía correctamente
  - Verificar formato del email recibido

- [ ] **TC-AUTH-002**: Ingresar email inválido
  - Probar con formato incorrecto (sin @, sin dominio)
  - Verificar que se muestra mensaje de error apropiado
  - Verificar que no se envía magic link

- [ ] **TC-AUTH-003**: Hacer clic en link del email
  - Verificar redirección correcta
  - Verificar que se inicia sesión automáticamente
  - Verificar que se muestra la aplicación

- [ ] **TC-AUTH-004**: Link expirado o inválido
  - Probar con link expirado
  - Probar con link modificado
  - Verificar mensaje de error apropiado

### 1.2 Google OAuth
- [ ] **TC-AUTH-005**: Iniciar sesión con Google
  - Verificar que se abre popup/redirección de Google
  - Verificar flujo completo de OAuth
  - Verificar que se crea sesión correctamente

- [ ] **TC-AUTH-006**: Cancelar login con Google
  - Cerrar popup sin autenticar
  - Verificar que no se crea sesión
  - Verificar que se mantiene en pantalla de login

- [ ] **TC-AUTH-007**: Usuario ya autenticado con Google
  - Verificar que se reutiliza sesión existente
  - Verificar que no se solicita login nuevamente

### 1.3 Gestión de Sesión
- [ ] **TC-AUTH-008**: Persistencia de sesión
  - Cerrar y abrir navegador
  - Verificar que la sesión se mantiene
  - Verificar que no se requiere login nuevamente

- [ ] **TC-AUTH-009**: Cerrar sesión
  - Hacer clic en "Cerrar Sesión"
  - Verificar que se cierra la sesión
  - Verificar que se muestra pantalla de login
  - Verificar que no se puede acceder a datos sin login

- [ ] **TC-AUTH-010**: Refresh de token
  - Dejar sesión activa por tiempo prolongado
  - Verificar que el token se renueva automáticamente
  - Verificar que no se interrumpe la experiencia

---

## 2. Testing de Subida de Fotos

### 2.1 Selección de Fuente
- [ ] **TC-UPLOAD-001**: Abrir modal de selección de fuente
  - Hacer clic en botón de subir
  - Verificar que se muestra modal con opciones
  - Verificar opciones: Cámara y Galería

- [ ] **TC-UPLOAD-002**: Seleccionar cámara
  - Hacer clic en "Tomar Foto"
  - Verificar que se abre cámara del dispositivo
  - Verificar que se captura foto correctamente

- [ ] **TC-UPLOAD-003**: Seleccionar galería
  - Hacer clic en "Elegir de Galería"
  - Verificar que se abre selector de archivos
  - Verificar que se pueden seleccionar múltiples fotos

- [ ] **TC-UPLOAD-004**: Cancelar selección
  - Abrir modal y cancelar
  - Verificar que se cierra modal
  - Verificar que no se procesa ninguna foto

### 2.2 Procesamiento de Fotos
- [ ] **TC-UPLOAD-005**: Subir foto única
  - Seleccionar una foto
  - Verificar que se muestra en modal de confirmación
  - Verificar que se puede editar antes de subir
  - Confirmar subida
  - Verificar que aparece en timeline

- [ ] **TC-UPLOAD-006**: Subir múltiples fotos
  - Seleccionar 3-5 fotos
  - Verificar que todas aparecen en preview
  - Verificar contador de fotos seleccionadas
  - Confirmar subida
  - Verificar que todas aparecen en timeline

- [ ] **TC-UPLOAD-007**: Seleccionar/deseleccionar fotos en preview
  - Subir múltiples fotos
  - Deseleccionar algunas
  - Verificar que solo se suben las seleccionadas
  - Verificar contador actualizado

- [ ] **TC-UPLOAD-008**: Extracción de EXIF
  - Subir foto con datos EXIF (GPS, fecha)
  - Verificar que se extrae fecha correctamente
  - Verificar que se extraen coordenadas GPS
  - Verificar que se muestra ubicación en mapa

- [ ] **TC-UPLOAD-009**: Foto sin datos EXIF
  - Subir foto sin GPS ni fecha
  - Verificar que se solicita ubicación manualmente
  - Verificar que se usa fecha actual como fallback

### 2.3 Progreso de Subida
- [ ] **TC-UPLOAD-010**: Modal de progreso
  - Iniciar subida de múltiples fotos
  - Verificar que se muestra modal de progreso
  - Verificar barra de progreso
  - Verificar contador (X de Y fotos)
  - Verificar que se actualiza en tiempo real

- [ ] **TC-UPLOAD-011**: Subida exitosa
  - Completar subida
  - Verificar mensaje de éxito
  - Verificar que se cierra modal
  - Verificar que fotos aparecen en timeline

- [ ] **TC-UPLOAD-012**: Error en subida
  - Simular error de red
  - Verificar mensaje de error
  - Verificar que se guarda localmente como fallback
  - Verificar que se puede reintentar

### 2.4 Formatos y Tamaños
- [ ] **TC-UPLOAD-013**: Formatos soportados
  - Probar JPG, PNG, HEIC
  - Verificar que todos se procesan correctamente
  - Verificar que se mantiene calidad

- [ ] **TC-UPLOAD-014**: Fotos grandes
  - Subir foto de 10+ MB
  - Verificar que se comprime si es necesario
  - Verificar que se sube correctamente
  - Verificar que no se congela la UI

- [ ] **TC-UPLOAD-015**: Fotos pequeñas
  - Subir foto de <100KB
  - Verificar que se procesa correctamente
  - Verificar calidad de visualización

---

## 3. Testing de Visualización

### 3.1 Timeline (Feed Principal)
- [ ] **TC-VIEW-001**: Visualizar timeline vacío
  - Primera vez usando la app
  - Verificar mensaje de onboarding
  - Verificar botón "Subir primera foto"

- [ ] **TC-VIEW-002**: Visualizar fotos en timeline
  - Con fotos existentes
  - Verificar orden cronológico (más recientes primero)
  - Verificar que se muestran thumbnails
  - Verificar que se muestra fecha

- [ ] **TC-VIEW-003**: Scroll infinito
  - Con muchas fotos (50+)
  - Verificar que se cargan progresivamente
  - Verificar que no se congela al hacer scroll
  - Verificar que todas las fotos se cargan eventualmente

- [ ] **TC-VIEW-004**: Edad del niño en fotos
  - Con fecha de nacimiento configurada
  - Verificar que se muestra edad en cada foto
  - Verificar cálculo correcto de edad
  - Verificar formato (ej: "2 años y 3 meses")

### 3.2 Visualizador de Fotos
- [ ] **TC-VIEW-005**: Abrir foto en visualizador
  - Hacer clic en foto del timeline
  - Verificar que se abre visualizador fullscreen
  - Verificar que se muestra foto completa
  - Verificar controles (cerrar, favorito, eliminar)

- [ ] **TC-VIEW-006**: Navegación entre fotos
  - En visualizador, usar flechas izquierda/derecha
  - Verificar que cambia de foto
  - Verificar contador (1 de 30)
  - Verificar que se actualiza información

- [ ] **TC-VIEW-007**: Swipe en móvil
  - En dispositivo móvil
  - Deslizar izquierda/derecha
  - Verificar que cambia de foto
  - Verificar animación suave

- [ ] **TC-VIEW-008**: Información de foto
  - En visualizador
  - Verificar fecha
  - Verificar ubicación
  - Verificar edad del niño
  - Verificar nota (si existe)
  - Verificar hito (si existe)

- [ ] **TC-VIEW-009**: Zoom en foto
  - Hacer doble clic o pinch
  - Verificar que se hace zoom
  - Verificar que se puede hacer pan
  - Verificar que se puede hacer zoom out

### 3.3 Filtros y Búsqueda
- [ ] **TC-VIEW-010**: Búsqueda de fotos
  - Usar barra de búsqueda
  - Buscar por ubicación
  - Buscar por fecha
  - Verificar resultados relevantes

- [ ] **TC-VIEW-011**: Filtro por favoritos
  - Marcar algunas fotos como favoritas
  - Filtrar por favoritos
  - Verificar que solo se muestran favoritas

---

## 4. Testing de Editor de Fotos

### 4.1 Herramientas Básicas
- [ ] **TC-EDIT-001**: Abrir editor
  - En modal de confirmación, hacer clic en lápiz
  - Verificar que se abre editor
  - Verificar que se muestra preview de foto

- [ ] **TC-EDIT-002**: Rotar izquierda
  - Aplicar rotación izquierda
  - Verificar que rota 90° en sentido antihorario
  - Verificar que se mantiene al aplicar

- [ ] **TC-EDIT-003**: Rotar derecha
  - Aplicar rotación derecha
  - Verificar que rota 90° en sentido horario
  - Verificar que se mantiene al aplicar

- [ ] **TC-EDIT-004**: Voltear horizontal
  - Aplicar volteo horizontal
  - Verificar que se invierte horizontalmente
  - Verificar que se mantiene al aplicar

- [ ] **TC-EDIT-005**: Voltear vertical
  - Aplicar volteo vertical
  - Verificar que se invierte verticalmente
  - Verificar que se mantiene al aplicar

- [ ] **TC-EDIT-006**: Resetear cambios
  - Aplicar múltiples transformaciones
  - Hacer clic en reset
  - Verificar que vuelve al estado original

### 4.2 Recorte (Crop)
- [ ] **TC-EDIT-007**: Activar herramienta de recorte
  - Hacer clic en botón de recorte
  - Verificar que aparece overlay de recorte
  - Verificar que se pueden ajustar esquinas

- [ ] **TC-EDIT-008**: Ajustar área de recorte
  - Arrastrar esquinas
  - Verificar que se ajusta área
  - Verificar que se mantiene proporción (si aplica)

- [ ] **TC-EDIT-009**: Aplicar recorte
  - Definir área de recorte
  - Aplicar cambios
  - Verificar que se recorta correctamente
  - Verificar que se mantiene calidad

### 4.3 Filtros
- [ ] **TC-EDIT-010**: Aplicar filtro "Cálido"
  - Seleccionar filtro
  - Verificar preview en tiempo real
  - Aplicar
  - Verificar que se mantiene en foto final

- [ ] **TC-EDIT-011**: Aplicar filtro "Frío"
  - Seleccionar filtro
  - Verificar preview
  - Aplicar
  - Verificar resultado

- [ ] **TC-EDIT-012**: Aplicar filtro "Vintage"
  - Seleccionar filtro
  - Verificar preview
  - Aplicar
  - Verificar resultado

- [ ] **TC-EDIT-013**: Aplicar filtro "B/N"
  - Seleccionar filtro
  - Verificar que convierte a escala de grises
  - Aplicar
  - Verificar resultado

- [ ] **TC-EDIT-014**: Aplicar filtro "Vívido"
  - Seleccionar filtro
  - Verificar preview
  - Aplicar
  - Verificar resultado

- [ ] **TC-EDIT-015**: Remover filtro
  - Aplicar filtro
  - Seleccionar "Original"
  - Verificar que vuelve al estado sin filtro

### 4.4 Ajustes
- [ ] **TC-EDIT-016**: Ajustar brillo
  - Mover slider de brillo
  - Verificar preview en tiempo real
  - Verificar valor numérico actualizado
  - Aplicar
  - Verificar que se mantiene

- [ ] **TC-EDIT-017**: Ajustar contraste
  - Mover slider de contraste
  - Verificar preview
  - Verificar valor numérico
  - Aplicar
  - Verificar resultado

- [ ] **TC-EDIT-018**: Ajustar saturación
  - Mover slider de saturación
  - Verificar preview
  - Verificar valor numérico
  - Aplicar
  - Verificar resultado

- [ ] **TC-EDIT-019**: Combinar múltiples ajustes
  - Aplicar filtro + ajustar brillo + contraste
  - Verificar que todos se aplican correctamente
  - Aplicar
  - Verificar resultado final

### 4.5 Guardado y Cancelación
- [ ] **TC-EDIT-020**: Aplicar cambios
  - Hacer ediciones
  - Hacer clic en "Aplicar"
  - Verificar que se guarda foto editada
  - Verificar que se cierra editor
  - Verificar que foto editada aparece en preview

- [ ] **TC-EDIT-021**: Cancelar edición
  - Hacer ediciones
  - Hacer clic en "Cancelar"
  - Verificar que se descartan cambios
  - Verificar que se cierra editor
  - Verificar que foto original se mantiene

---

## 5. Testing de Mapa

### 5.1 Inicialización
- [ ] **TC-MAP-001**: Cargar mapa
  - Hacer clic en pestaña "Mapa"
  - Verificar que se carga mapa de Leaflet
  - Verificar que se muestra correctamente
  - Verificar que no hay errores en consola

- [ ] **TC-MAP-002**: Mapa sin fotos
  - Sin fotos con ubicación
  - Verificar que se muestra mapa vacío
  - Verificar mensaje apropiado (si aplica)

### 5.2 Marcadores
- [ ] **TC-MAP-003**: Mostrar marcadores
  - Con fotos con GPS
  - Verificar que aparecen marcadores en mapa
  - Verificar que están en ubicaciones correctas

- [ ] **TC-MAP-004**: Hacer clic en marcador
  - Hacer clic en marcador
  - Verificar que se muestra popup con foto
  - Verificar información (fecha, ubicación)
  - Verificar que se puede abrir foto completa

- [ ] **TC-MAP-005**: Múltiples fotos en misma ubicación
  - Varias fotos en misma ciudad
  - Verificar que se agrupan o muestran correctamente
  - Verificar que se pueden ver todas

### 5.3 Controles
- [ ] **TC-MAP-006**: Búsqueda en mapa
  - Usar barra de búsqueda
  - Buscar ciudad
  - Verificar que se centra en ubicación
  - Verificar que se muestran fotos de esa ubicación

- [ ] **TC-MAP-007**: Botón centrar
  - Hacer clic en botón de centrar
  - Verificar que se centra en todas las fotos
  - Verificar zoom apropiado

- [ ] **TC-MAP-008**: Zoom manual
  - Hacer zoom in/out
  - Verificar que funciona correctamente
  - Verificar que marcadores se mantienen

### 5.4 Fotos sin GPS
- [ ] **TC-MAP-009**: Fotos sin ubicación
  - Fotos sin GPS ni ciudad asignada
  - Verificar que no aparecen en mapa
  - Verificar que se pueden agregar ubicación manualmente

---

## 6. Testing de Álbumes

### 6.1 Vista de Álbumes
- [ ] **TC-ALBUM-001**: Abrir vista de álbumes
  - Hacer clic en pestaña "Álbumes"
  - Verificar que se muestra vista
  - Verificar pestañas: Por Año, Por Lugar, Por País

### 6.2 Álbumes por Año
- [ ] **TC-ALBUM-002**: Ver álbumes por año
  - Hacer clic en "Por Año"
  - Verificar que se agrupan por año
  - Verificar que se muestran años correctos
  - Verificar contador de fotos por año

- [ ] **TC-ALBUM-003**: Abrir álbum de año
  - Hacer clic en álbum de año específico
  - Verificar que se muestran todas las fotos de ese año
  - Verificar orden cronológico

### 6.3 Álbumes por Lugar
- [ ] **TC-ALBUM-004**: Ver álbumes por lugar
  - Hacer clic en "Por Lugar"
  - Verificar que se agrupan por ciudad
  - Verificar que se muestran ciudades correctas
  - Verificar contador de fotos por ciudad

- [ ] **TC-ALBUM-005**: Abrir álbum de lugar
  - Hacer clic en álbum de ciudad
  - Verificar que se muestran todas las fotos de esa ciudad
  - Verificar que se puede ver en mapa

### 6.4 Álbumes por País
- [ ] **TC-ALBUM-006**: Ver álbumes por país
  - Hacer clic en "Por País"
  - Verificar que se agrupan por país
  - Verificar que se muestran países correctos
  - Verificar contador de fotos por país

- [ ] **TC-ALBUM-007**: Abrir álbum de país
  - Hacer clic en álbum de país
  - Verificar que se muestran todas las fotos de ese país
  - Verificar que se puede ver en mapa

---

## 7. Testing de Configuración

### 7.1 Datos del Niño
- [ ] **TC-CONFIG-001**: Abrir configuración
  - Hacer clic en pestaña "Ajustes"
  - Verificar que se muestra modal de configuración

- [ ] **TC-CONFIG-002**: Configurar nombre del niño
  - Ingresar nombre
  - Guardar
  - Verificar que se guarda
  - Verificar que aparece en fotos

- [ ] **TC-CONFIG-003**: Configurar fecha de nacimiento
  - Ingresar fecha válida
  - Guardar
  - Verificar que se guarda
  - Verificar que se calcula edad correctamente

- [ ] **TC-CONFIG-004**: Fecha de nacimiento inválida
  - Ingresar fecha futura
  - Verificar mensaje de error
  - Verificar que no se guarda

- [ ] **TC-CONFIG-005**: Actualizar datos existentes
  - Modificar nombre o fecha
  - Guardar
  - Verificar que se actualiza
  - Verificar que se refleja en todas las fotos

### 7.2 Información de la App
- [ ] **TC-CONFIG-006**: Ver estadísticas
  - En configuración
  - Verificar total de fotos
  - Verificar versión de la app
  - Verificar que se actualiza correctamente

---

## 8. Testing de Backup y Sincronización

### 8.1 Exportar Backup
- [ ] **TC-BACKUP-001**: Exportar backup
  - Hacer clic en "Exportar Backup"
  - Verificar que se descarga archivo JSON
  - Verificar que contiene todas las fotos
  - Verificar que contiene metadatos (notas, hitos, etc.)

- [ ] **TC-BACKUP-002**: Backup con muchas fotos
  - Con 100+ fotos
  - Exportar backup
  - Verificar que se completa
  - Verificar tamaño del archivo
  - Verificar que no se congela

- [ ] **TC-BACKUP-003**: Backup sin fotos
  - Sin fotos
  - Exportar backup
  - Verificar que se crea archivo válido (vacío o con estructura)

### 8.2 Importar Backup
- [ ] **TC-BACKUP-004**: Importar backup válido
  - Seleccionar archivo de backup
  - Verificar que se importa correctamente
  - Verificar que aparecen todas las fotos
  - Verificar que se mantienen metadatos

- [ ] **TC-BACKUP-005**: Importar backup inválido
  - Seleccionar archivo que no es backup
  - Verificar mensaje de error
  - Verificar que no se corrompen datos

- [ ] **TC-BACKUP-006**: Importar backup sobre datos existentes
  - Con fotos existentes
  - Importar backup
  - Verificar comportamiento (merge, reemplazo, etc.)
  - Verificar que no se duplican fotos

### 8.3 Sincronización con Supabase
- [ ] **TC-SYNC-001**: Sincronizar fotos a la nube
  - Subir fotos
  - Verificar que se suben a Supabase
  - Verificar que aparecen en otro dispositivo

- [ ] **TC-SYNC-002**: Sincronizar desde la nube
  - En otro dispositivo
  - Iniciar sesión
  - Verificar que se descargan fotos
  - Verificar que aparecen correctamente

- [ ] **TC-SYNC-003**: Modo offline
  - Desconectar internet
  - Subir foto
  - Verificar que se guarda localmente
  - Reconectar internet
  - Verificar que se sincroniza automáticamente

- [ ] **TC-SYNC-004**: Resolver conflictos
  - Modificar foto en dos dispositivos
  - Verificar que se resuelve conflicto
  - Verificar que no se pierden datos

---

## 9. Testing de Notas y Hitos

### 9.1 Notas
- [ ] **TC-NOTE-001**: Agregar nota a foto
  - Abrir foto en visualizador
  - Hacer clic en "Agregar nota"
  - Ingresar título y descripción
  - Guardar
  - Verificar que aparece en foto

- [ ] **TC-NOTE-002**: Editar nota existente
  - Modificar nota
  - Guardar
  - Verificar que se actualiza
  - Verificar que se mantiene en timeline

- [ ] **TC-NOTE-003**: Eliminar nota
  - Eliminar contenido de nota
  - Guardar
  - Verificar que se elimina
  - Verificar que botón cambia a "Agregar nota"

- [ ] **TC-NOTE-004**: Validación de campos
  - Intentar guardar sin título
  - Verificar mensaje de error
  - Verificar límite de caracteres (100 título, 500 descripción)

### 9.2 Hitos (Milestones)
- [ ] **TC-MILESTONE-001**: Agregar hito predefinido
  - Abrir foto
  - Hacer clic en "Agregar hito"
  - Seleccionar hito (ej: "Primera sonrisa")
  - Guardar
  - Verificar que aparece badge en foto

- [ ] **TC-MILESTONE-002**: Agregar hito personalizado
  - Seleccionar "Otro momento"
  - Ingresar texto personalizado
  - Guardar
  - Verificar que aparece con texto personalizado

- [ ] **TC-MILESTONE-003**: Quitar hito
  - Foto con hito
  - Hacer clic en "Quitar hito"
  - Verificar que se elimina
  - Verificar que badge desaparece

- [ ] **TC-MILESTONE-004**: Múltiples hitos
  - Agregar varios hitos a diferentes fotos
  - Verificar que todos se muestran correctamente
  - Verificar que se pueden filtrar por hito

---

## 10. Testing de Rendimiento

### 10.1 Carga Inicial
- [ ] **TC-PERF-001**: Tiempo de carga inicial
  - Medir tiempo hasta que app está lista
  - Verificar que es < 3 segundos en conexión buena
  - Verificar que se muestra loading state

- [ ] **TC-PERF-002**: Carga con muchas fotos
  - Con 500+ fotos
  - Medir tiempo de carga
  - Verificar que se cargan progresivamente
  - Verificar que no se congela

### 10.2 Operaciones
- [ ] **TC-PERF-003**: Subida de múltiples fotos
  - Subir 10 fotos simultáneamente
  - Medir tiempo total
  - Verificar que se procesan en paralelo
  - Verificar que UI sigue responsive

- [ ] **TC-PERF-004**: Renderizado de timeline
  - Con 100+ fotos
  - Hacer scroll rápido
  - Verificar que no hay lag
  - Verificar que se cargan imágenes lazy

- [ ] **TC-PERF-005**: Búsqueda
  - Con muchas fotos
  - Buscar término
  - Medir tiempo de búsqueda
  - Verificar que es < 1 segundo

### 10.3 Memoria
- [ ] **TC-PERF-006**: Uso de memoria
  - Con muchas fotos cargadas
  - Verificar uso de memoria
  - Verificar que no hay memory leaks
  - Verificar que se liberan recursos

---

## 11. Testing de Compatibilidad

### 11.1 Navegadores
- [ ] **TC-COMPAT-001**: Chrome (desktop y móvil)
  - Probar todas las funcionalidades principales
  - Verificar que todo funciona

- [ ] **TC-COMPAT-002**: Safari (desktop y móvil)
  - Probar todas las funcionalidades
  - Verificar compatibilidad con Web APIs
  - Verificar que cámara funciona en iOS

- [ ] **TC-COMPAT-003**: Firefox
  - Probar funcionalidades principales
  - Verificar que todo funciona

- [ ] **TC-COMPAT-004**: Edge
  - Probar funcionalidades principales
  - Verificar que todo funciona

### 11.2 Dispositivos
- [ ] **TC-COMPAT-005**: iPhone (iOS)
  - Probar en diferentes modelos
  - Verificar que cámara funciona
  - Verificar que gestos funcionan
  - Verificar que UI se adapta

- [ ] **TC-COMPAT-006**: Android
  - Probar en diferentes modelos
  - Verificar que cámara funciona
  - Verificar que gestos funcionan
  - Verificar que UI se adapta

- [ ] **TC-COMPAT-007**: Tablet
  - Probar en iPad y Android tablet
  - Verificar que UI se adapta
  - Verificar que funciona bien en pantalla grande

### 11.3 Resoluciones
- [ ] **TC-COMPAT-008**: Diferentes resoluciones
  - Probar en móvil pequeño (320px)
  - Probar en móvil grande (414px)
  - Probar en tablet (768px)
  - Probar en desktop (1920px)
  - Verificar que UI se adapta correctamente

---

## 12. Testing de Seguridad

### 12.1 Autenticación
- [ ] **TC-SEC-001**: Acceso sin autenticación
  - Intentar acceder directamente a URLs
  - Verificar que redirige a login
  - Verificar que no se pueden ver datos

- [ ] **TC-SEC-002**: Row Level Security (RLS)
  - Con dos usuarios diferentes
  - Verificar que usuario A no ve fotos de usuario B
  - Verificar que usuario A no puede modificar fotos de usuario B

- [ ] **TC-SEC-003**: Tokens y sesiones
  - Verificar que tokens se almacenan de forma segura
  - Verificar que se invalidan al cerrar sesión
  - Verificar que expiran correctamente

### 12.2 Datos
- [ ] **TC-SEC-004**: Validación de entrada
  - Intentar subir archivos no válidos (ej: .exe)
  - Verificar que se rechazan
  - Verificar que se validan tamaños

- [ ] **TC-SEC-005**: XSS y sanitización
  - Intentar inyectar scripts en notas
  - Verificar que se sanitizan
  - Verificar que no se ejecutan

- [ ] **TC-SEC-006**: CORS y permisos
  - Verificar que solo se pueden subir fotos propias
  - Verificar que storage tiene permisos correctos

---

## 13. Testing de Usabilidad

### 13.1 Navegación
- [ ] **TC-UX-001**: Navegación intuitiva
  - Usuario nuevo
  - Verificar que puede encontrar todas las funciones
  - Verificar que iconos son claros
  - Verificar que textos son comprensibles

- [ ] **TC-UX-002**: Feedback visual
  - En todas las acciones
  - Verificar que hay feedback (loading, éxito, error)
  - Verificar que mensajes son claros

- [ ] **TC-UX-003**: Accesibilidad
  - Verificar que hay labels para screen readers
  - Verificar que se puede navegar con teclado
  - Verificar contraste de colores
  - Verificar que hay aria-labels

### 13.2 Estados Vacíos
- [ ] **TC-UX-004**: Estados vacíos
  - Timeline vacío
  - Mapa vacío
  - Álbumes vacíos
  - Verificar que hay mensajes apropiados
  - Verificar que hay CTAs claros

### 13.3 Errores
- [ ] **TC-UX-005**: Manejo de errores
  - Simular errores de red
  - Simular errores de servidor
  - Verificar que se muestran mensajes claros
  - Verificar que se pueden recuperar

---

## 📊 Checklist de Ejecución

### Pre-Testing
- [ ] Configurar entorno de testing
- [ ] Preparar datos de prueba
- [ ] Configurar herramientas de testing
- [ ] Definir criterios de aceptación

### Durante Testing
- [ ] Ejecutar tests en orden
- [ ] Documentar bugs encontrados
- [ ] Capturar screenshots/videos de issues
- [ ] Priorizar bugs críticos

### Post-Testing
- [ ] Compilar reporte de testing
- [ ] Documentar bugs encontrados
- [ ] Sugerir mejoras
- [ ] Validar fixes

---

## 🐛 Template de Reporte de Bug

```
**ID**: TC-XXX-XXX
**Título**: [Descripción breve]
**Severidad**: [Crítica/Alta/Media/Baja]
**Prioridad**: [Alta/Media/Baja]
**Pasos para reproducir**:
1. 
2. 
3. 

**Resultado esperado**: 
**Resultado actual**: 
**Screenshots/Videos**: 
**Navegador/Dispositivo**: 
**Notas adicionales**: 
```

---

## 📝 Notas Finales

- Este plan cubre funcionalidades principales
- Se puede expandir con tests más específicos según necesidades
- Priorizar tests críticos para funcionalidades core
- Automatizar tests repetitivos cuando sea posible
- Mantener documentación actualizada

---

**Última actualización**: [Fecha]
**Versión del plan**: 1.0

