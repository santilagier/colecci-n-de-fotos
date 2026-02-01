/**
 * ==========================================
 * MAIN APPLICATION ENTRY POINT
 * ==========================================
 * Initializes all modules and sets up the application
 */

import appState from './core/state.js';
import api from './core/api.js';
import storage from './core/storage.js';
import photoService from './modules/photos/PhotoService.js';
import albumService from './modules/albums/AlbumService.js';
import toast from './modules/ui/Toast.js';
import { EVENTS, ROUTES, MESSAGES } from './config/constants.js';

class App {
    constructor() {
        this.initialized = false;
    }

    /**
     * Initialize the application
     */
    async init() {
        if (this.initialized) {
            console.warn('⚠️ [QA] App already initialized');
            return;
        }

        console.group('🚀 [QA] Initializing Fran\'s World');
        console.log('Timestamp:', new Date().toISOString());

        try {
            // 1. Initialize Supabase client
            if (window.supabaseClient) {
                console.log('✅ [QA] Supabase client found globally');
                api.init(window.supabaseClient);
            } else {
                console.error('❌ [QA] CRITICAL: Supabase client not found in window');
                toast.error('Error crítico: Base de datos no conectada');
                console.groupEnd();
                return;
            }

            // 2. Check authentication bridge from Legacy Auth
            // We need to sync the legacy auth user to our new state
            let user = null;
            if (window.getCurrentUser) {
                user = window.getCurrentUser();
                console.log('ℹ️ [QA] Legacy Auth reports user:', user ? user.email : 'null');
            }

            // If legacy auth has user, set it in our new state
            if (user) {
                appState.setUser(user);
                console.log('✅ [QA] User synced to AppState');
            } else {
                console.warn('⚠️ [QA] User not authenticated in legacy system');
                // Retrieve session directly from Supabase as fallback
                const session = await api.getClient().auth.getSession();
                if (session && session.data.session) {
                    user = session.data.session.user;
                    appState.setUser(user);
                    console.log('✅ [QA] Recovered session directly from Supabase:', user.email);
                } else {
                    console.log('🛑 [QA] No active session found. Stop initialization.');
                    console.groupEnd();
                    return;
                }
            }

            // 3. Setup event listeners
            this.setupEventListeners();
            console.log('✅ [QA] Event listeners attached');

            // 4. Load data
            console.log('⏳ [QA] Loading initial data...');
            await this.loadInitialData();

            // 5. Initialize UI
            this.initializeUI();

            this.initialized = true;
            console.log('✨ [QA] Initialization Complete');

        } catch (error) {
            console.error('❌ [QA] Initialization Error:', error);
            toast.error('Error al inicializar la aplicación');
        }
        console.groupEnd();
    }

    /**
     * Load initial data
     */
    async loadInitialData() {
        try {
            // Load photos and albums in parallel
            await Promise.all([
                photoService.loadPhotos(),
                albumService.loadAlbums()
            ]);

            console.log('Data loaded successfully');
        } catch (error) {
            console.error('Error loading initial data:', error);
            // Continue anyway - we have localStorage fallback
        }
    }

    /**
     * Setup global event listeners
     */
    setupEventListeners() {
        // Listen to state changes
        appState.on(EVENTS.PHOTO_ADDED, (photo) => {
            console.log('Photo added:', photo);
            toast.success(MESSAGES.SUCCESS.UPLOAD_COMPLETE);
        });

        appState.on(EVENTS.PHOTO_DELETED, (photo) => {
            console.log('Photo deleted:', photo);
            toast.success(MESSAGES.SUCCESS.DELETE_COMPLETE);
        });

        appState.on(EVENTS.ALBUM_CREATED, (album) => {
            console.log('Album created:', album);
            toast.success(MESSAGES.SUCCESS.ALBUM_CREATED);
        });

        // Navigation
        appState.on(EVENTS.ROUTE_CHANGED, (route) => {
            this.handleRouteChange(route);
        });

        // Setup DOM event listeners
        this.setupDOMListeners();
    }

    /**
     * Setup DOM event listeners
     */
    setupDOMListeners() {
        // Bottom navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const targetRoute = item.getAttribute('data-target');
                if (targetRoute) {
                    appState.setRoute(targetRoute);
                }
            });
        });

        // Photo upload
        const uploadInput = document.getElementById('quick-upload-input');
        if (uploadInput) {
            uploadInput.addEventListener('change', (e) => {
                this.handlePhotoUpload(e.target.files);
                e.target.value = ''; // Reset input
            });
        }

        // Settings actions
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                if (confirm(MESSAGES.CONFIRMATIONS.LOGOUT)) {
                    this.handleLogout();
                }
            });
        }
    }

    /**
     * Initialize UI components
     */
    initializeUI() {
        // Set initial route
        const currentRoute = appState.getRoute();
        this.handleRouteChange(currentRoute);

        // Render initial data
        this.renderPhotoFeed();
    }

    /**
     * Handle route changes
     * @param {string} route - Route ID
     */
    handleRouteChange(route) {
        // Update nav active state
        document.querySelectorAll('.nav-item').forEach(item => {
            if (item.getAttribute('data-target') === route) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Show/hide views
        document.querySelectorAll('.view-section').forEach(view => {
            if (view.id === route) {
                view.classList.add('active');
            } else {
                view.classList.remove('active');
            }
        });

        // Special handling for map view
        if (route === ROUTES.MAP) {
            setTimeout(() => {
                const map = appState.getMap();
                if (map) {
                    map.invalidateSize();
                }
            }, 100);
        }
    }

    /**
     * Handle photo upload
     * @param {FileList} files - Files to upload
     */
    async handlePhotoUpload(files) {
        if (!files || files.length === 0) return;

        try {
            toast.info(MESSAGES.INFO.UPLOADING);

            const filesArray = Array.from(files);
            const { results, errors } = await photoService.uploadPhotos(filesArray);

            if (errors.length > 0) {
                console.error('Upload errors:', errors);
                toast.error(`${errors.length} fotos fallaron al subir`);
            }

            if (results.length > 0) {
                this.renderPhotoFeed();
            }

        } catch (error) {
            console.error('Upload error:', error);
            toast.error(MESSAGES.ERRORS.UPLOAD_FAILED);
        }
    }

    /**
   * Render photo feed
   */
    renderPhotoFeed() {
        const feedContainer = document.getElementById('photo-feed');
        if (!feedContainer) return;

        const photos = appState.getPhotos();
        console.log(`📸 [QA] Rendering feed with ${photos.length} photos`);

        if (photos.length === 0) {
            feedContainer.innerHTML = `
        <div style="text-align: center; padding: 40px; color: #999;">
          ${MESSAGES.INFO.NO_PHOTOS}
        </div>
      `;
            return;
        }

        // Group by month
        const groups = this.groupPhotosByMonth(photos);

        feedContainer.innerHTML = '';

        groups.forEach(group => {
            const monthSection = document.createElement('div');
            monthSection.className = 'feed-month-group';
            monthSection.innerHTML = `
        <div class="feed-month-header">
          <div class="month-title">${group.month}</div>
          <div class="month-count">${group.photos.length} foto${group.photos.length > 1 ? 's' : ''}</div>
        </div>
      `;

            group.photos.forEach(photo => {
                const card = this.createPhotoCard(photo);
                monthSection.appendChild(card);
            });

            feedContainer.appendChild(monthSection);
        });
    }

    /**
     * Group photos by month
     * @param {Array} photos - Photos array
     * @returns {Array} Grouped photos
     */
    groupPhotosByMonth(photos) {
        const groups = {};

        photos.forEach(photo => {
            const date = new Date(photo.created_at || photo.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            const monthName = date.toLocaleDateString('es-ES', { year: 'numeric', month: 'long' });

            if (!groups[monthKey]) {
                groups[monthKey] = {
                    month: monthName,
                    photos: []
                };
            }

            groups[monthKey].photos.push(photo);
        });

        return Object.values(groups).sort((a, b) => b.month.localeCompare(a.month));
    }

    /**
   * Create photo card element
   * @param {Object} photo - Photo object
   * @returns {Element} Card element
   */
    createPhotoCard(photo) {
        const card = document.createElement('div');
        card.className = 'photo-card';
        card.dataset.photoId = photo.id;

        const date = new Date(photo.created_at || photo.date);
        const formattedDate = date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

        // Initial render with placeholder or raw URL
        // We will update with signed URL immediately after
        card.innerHTML = `
      <div class="card-header">
        <div class="card-date">${formattedDate}</div>
        <div class="card-location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          ${photo.city || 'Unknown'}
        </div>
      </div>
      <div class="card-image-container">
        <img src="${photo.url}" alt="${photo.title || ''}" class="card-image" loading="lazy" id="img-${photo.id}">
      </div>
      <div class="card-compact-footer">
        <!-- ... footer content ... -->
        <div class="footer-actions-row">
          <button class="action-btn like-btn">❤️</button>
        </div>
        <div class="footer-text">
          <div class="card-title">${photo.title || photo.city || 'Sin título'}</div>
          ${photo.description ? `<div class="card-desc">${photo.description}</div>` : ''}
        </div>
        <div class="footer-actions-row">
          <button class="action-btn share-btn">📤</button>
          <button class="action-btn download-btn">⬇️</button>
        </div>
      </div>
    `;

        // Async: Resolve signed URL and update image
        // This prevents blocking the UI rendering
        photoService.getPhotoUrl(photo).then(signedUrl => {
            const img = card.querySelector(`#img-${photo.id}`);
            if (img && signedUrl && signedUrl !== photo.url) {
                img.src = signedUrl;
            }
        });

        // Event Listeners
        const downloadBtn = card.querySelector('.download-btn');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                photoService.downloadPhoto(photo);
            });
        }

        return card;
    }

    /**
     * Handle logout
     */
    async handleLogout() {
        try {
            // Clear state
            appState.reset();
            storage.clearUserData();

            // Call logout from auth module
            if (window.logout) {
                await window.logout();
            }

            this.initialized = false;
        } catch (error) {
            console.error('Logout error:', error);
            toast.error('Error al cerrar sesión');
        }
    }
}

// Create app instance
const app = new App();

// Make available globally
window.app = app;
window.photoService = photoService;

// Auto-initialize when user is authenticated
if (window.isAuthenticated && window.isAuthenticated()) {
    app.init();
}

// BRIDGE: Expose initializeApp for legacy auth.js
window.initializeApp = () => app.init();

// Export for module use
export default app;
