/**
 * ==========================================
 * APPLICATION CONSTANTS
 * ==========================================
 * Centralized configuration following Instagram's approach
 */

// ==========================================
// STORAGE & SYNC
// ==========================================

export const SCHEMA_VERSION = 1;
export const STORAGE_BUCKET = 'photos';
export const URL_CACHE_DURATION = 50 * 60 * 1000; // 50 minutes

// ==========================================
// UI CONFIGURATION
// ==========================================

export const UI = {
  TOAST_DURATION: 4000,
  CAROUSEL_MIN_ITEMS: 24,
  MAP_FIT_PADDING: [50, 50],
  DEBOUNCE_DELAY: 300,
  SEARCH_MIN_LENGTH: 2,
  MAX_SEARCH_RESULTS: 10,
  PHOTO_PREVIEW_SIZE: 100,
  MAX_UPLOAD_SIZE: 10 * 1024 * 1024, // 10MB
};

// ==========================================
// MAP CONFIGURATION
// ==========================================

export const MAP = {
  DEFAULT_CENTER: [0, 0],
  DEFAULT_ZOOM: 3,
  MIN_ZOOM: 2,
  MAX_ZOOM: 19,
  TILE_URL: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  ATTRIBUTION: '© OpenStreetMap contributors',
  CLUSTER_DISTANCE: 0.01, // ~1km
};

// ==========================================
// COUNTRY CODES
// ==========================================

export const COUNTRY_TO_CODE = {
  'argentina': 'AR', 'república argentina': 'AR',
  'españa': 'ES', 'spain': 'ES',
  'francia': 'FR', 'france': 'FR',
  'italia': 'IT', 'italy': 'IT',
  'alemania': 'DE', 'germany': 'DE',
  'portugal': 'PT',
  'reino unido': 'GB', 'united kingdom': 'GB', 'uk': 'GB', 'england': 'GB', 'inglaterra': 'GB',
  'estados unidos': 'US', 'united states': 'US', 'usa': 'US', 'eeuu': 'US',
  'méxico': 'MX', 'mexico': 'MX',
  'brasil': 'BR', 'brazil': 'BR',
  'chile': 'CL', 'colombia': 'CO', 'perú': 'PE', 'peru': 'PE',
  'venezuela': 'VE', 'ecuador': 'EC', 'uruguay': 'UY', 'paraguay': 'PY',
  'bolivia': 'BO', 'cuba': 'CU', 'república dominicana': 'DO',
  'puerto rico': 'PR', 'costa rica': 'CR', 'panamá': 'PA', 'panama': 'PA',
  'guatemala': 'GT', 'honduras': 'HN', 'el salvador': 'SV', 'nicaragua': 'NI',
  'canadá': 'CA', 'canada': 'CA', 'japón': 'JP', 'japan': 'JP',
  'china': 'CN', 'corea del sur': 'KR', 'india': 'IN',
  'australia': 'AU', 'nueva zelanda': 'NZ', 'new zealand': 'NZ',
  'rusia': 'RU', 'russia': 'RU', 'países bajos': 'NL', 'netherlands': 'NL',
  'bélgica': 'BE', 'belgium': 'BE', 'suiza': 'CH', 'switzerland': 'CH',
  'austria': 'AT', 'grecia': 'GR', 'greece': 'GR', 'turquía': 'TR',
  'polonia': 'PL', 'suecia': 'SE', 'noruega': 'NO', 'dinamarca': 'DK',
  'finlandia': 'FI', 'irlanda': 'IE', 'ireland': 'IE', 'croacia': 'HR',
  'marruecos': 'MA', 'morocco': 'MA', 'egipto': 'EG', 'egypt': 'EG',
  'sudáfrica': 'ZA', 'israel': 'IL', 'tailandia': 'TH', 'singapur': 'SG'
};

// ==========================================
// MESSAGES
// ==========================================

export const MESSAGES = {
  ERRORS: {
    UPLOAD_FAILED: 'Error al subir la foto',
    DELETE_FAILED: 'Error al eliminar la foto',
    LOAD_FAILED: 'Error al cargar las fotos',
    NETWORK_ERROR: 'Error de conexión. Verifica tu internet.',
    INVALID_FILE: 'Archivo no válido. Solo se permiten imágenes.',
    FILE_TOO_LARGE: 'Archivo demasiado grande. Máximo 10MB.',
    NO_GPS: 'La foto no tiene datos GPS',
    GEOCODING_FAILED: 'No se pudo obtener la ubicación',
  },
  SUCCESS: {
    UPLOAD_COMPLETE: 'Foto subida exitosamente',
    DELETE_COMPLETE: 'Foto eliminada',
    SAVE_COMPLETE: 'Cambios guardados',
    ALBUM_CREATED: 'Álbum creado',
    ALBUM_UPDATED: 'Álbum actualizado',
    ALBUM_DELETED: 'Álbum eliminado',
  },
  CONFIRMATIONS: {
    DELETE_PHOTO: '¿Estás seguro de eliminar esta foto?',
    DELETE_ALBUM: '¿Estás seguro de eliminar este álbum?',
    DELETE_ALL: '¿Eliminar TODAS las fotos? Esta acción no se puede deshacer.',
    LOGOUT: '¿Estás seguro de que quieres cerrar sesión?',
  },
  INFO: {
    NO_PHOTOS: 'No hay fotos recientes. ¡Sube la primera!',
    NO_ALBUMS: 'No tienes álbumes. Crea uno para organizar tus fotos.',
    LOADING: 'Cargando...',
    UPLOADING: 'Subiendo fotos...',
    PROCESSING: 'Procesando...',
  }
};

// ==========================================
// ROUTES
// ==========================================

export const ROUTES = {
  HOME: 'home-view',
  MAP: 'map-view',
  ALBUMS: 'albums-view',
  SETTINGS: 'settings-view',
};

// ==========================================
// EVENTS
// ==========================================

export const EVENTS = {
  // Auth
  AUTH_STATE_CHANGED: 'auth:state-changed',
  USER_LOGGED_IN: 'auth:logged-in',
  USER_LOGGED_OUT: 'auth:logged-out',
  
  // Photos
  PHOTO_ADDED: 'photo:added',
  PHOTO_UPDATED: 'photo:updated',
  PHOTO_DELETED: 'photo:deleted',
  PHOTOS_LOADED: 'photos:loaded',
  
  // Albums
  ALBUM_CREATED: 'album:created',
  ALBUM_UPDATED: 'album:updated',
  ALBUM_DELETED: 'album:deleted',
  ALBUMS_LOADED: 'albums:loaded',
  
  // UI
  ROUTE_CHANGED: 'ui:route-changed',
  MODAL_OPENED: 'ui:modal-opened',
  MODAL_CLOSED: 'ui:modal-closed',
  TOAST_SHOW: 'ui:toast-show',
};
