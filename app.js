/**
 * ==========================================
 * VIAJES FRAN - MAIN APPLICATION
 * ==========================================
 * Refactored into ES6 Modules
 */

import { mapManager } from './js/modules/map-manager.js';
import { uiManager } from './js/modules/ui-manager.js';
import { dataManager } from './js/modules/data-manager.js';
import { uploadManager } from './js/modules/upload-manager.js';

// Global exports for auth.js compatibility
window.initializeApp = initializeApp;
window.clearAppState = clearAppState;

/**
 * Initialize the application (called by auth.js)
 */
async function initializeApp() {
    console.log('🚀 Initializing App (Module System)...');
    
    // Initialize Map (only if visible, or defer it)
    // mapManager.initialize(); // Deferred to when "Map" tab is clicked to avoid hidden container issues
    
    // Setup event listeners (including Data Subscription)
    setupGlobalEventListeners();
    
    // Setup logout listener (restored from auth.js)
    // Wait a bit to ensure DOM is ready
    setTimeout(() => {
        if (window.setupLogoutListener) {
            window.setupLogoutListener();
        } else {
            console.warn('⚠️ setupLogoutListener not available');
        }
    }, 100);

    // Load saved photos (async - tries Supabase first, then localStorage)
    await dataManager.loadSavedPhotos();
    
    // Initialize Navigation
    setupNavigation();
    
    console.log('✅ App initialized');
}

function setupNavigation() {
    const navHome = document.getElementById('nav-home');
    const navMap = document.getElementById('nav-map');
    const navAlbums = document.getElementById('nav-albums');
    const navSettings = document.getElementById('nav-settings');
    const navUpload = document.getElementById('nav-upload');
    
    const views = {
        home: document.getElementById('timeline-feed'),
        map: document.getElementById('map-view'),
        albums: document.getElementById('albums-view'),
    };
    
    const mainContent = document.getElementById('main-content-wrapper'); // New wrapper
    
    // Also hide stats when not on home
    const stats = document.querySelector('.stats');
    const header = document.querySelector('.header');
    
    // Helper to switch views
    function switchView(viewName) {
        // Reset Nav
        [navHome, navMap, navAlbums, navSettings].forEach(el => {
            if(el) el.classList.remove('active');
        });

        if (viewName === 'map') {
            // MAP VIEW MODE
            if (mainContent) mainContent.style.display = 'none';
            if (views.map) views.map.style.display = 'block';
            if (navMap) navMap.classList.add('active');
            
            // Initialize map
            setTimeout(() => {
                if (!window.mapInitialized) {
                    mapManager.initialize();
                    window.mapInitialized = true;
                } else {
                    mapManager.invalidateSize();
                }
            }, 100);
            
        } else {
            // CONTENT VIEW MODE
            if (mainContent) mainContent.style.display = 'flex'; // Restore main content
            if (views.map) views.map.style.display = 'none';
            
            // Hide all sub-views in main content
            if (views.home) views.home.style.display = 'none';
            if (views.albums) views.albums.style.display = 'none';
            
            if (viewName === 'home') {
                if (views.home) views.home.style.display = 'flex';
                if (navHome) navHome.classList.add('active');
                if (stats) stats.style.display = 'flex';
                if (header) header.style.display = 'block';
            } else if (viewName === 'albums') {
                if (views.albums) views.albums.style.display = 'block';
                if (navAlbums) navAlbums.classList.add('active');
                if (stats) stats.style.display = 'none';
                if (header) header.style.display = 'none'; // Hide header in albums too for cleanliness
                
                uiManager.renderAlbums('years');
                uiManager.setupAlbumsTabs();
            }
        }
    }
    
    if(navHome) navHome.onclick = () => switchView('home');
    if(navMap) navMap.onclick = () => switchView('map');
    if(navAlbums) navAlbums.onclick = () => switchView('albums');
    
    if(navUpload) {
        navUpload.onclick = () => {
            uploadManager.showPhotoSourceModal();
        };
    }
    
    if(navSettings) {
        navSettings.onclick = () => {
            uiManager.showSettingsModal();
        };
    }
}

/**
 * Clear application state (called by auth.js)
 */
function clearAppState() {
    console.log('🧹 Clearing app state...');
    dataManager.clearState();
    // mapManager.clearMarkers(); // Need to implement
    // uiManager.reset(); // Need to implement
    
    // For now, reloading might be safest to clear all memory/DOM state if not fully managed
    // location.reload(); 
    // But auth.js calls this before logout, so reload might disrupt flow.
    // Let's trust dataManager.clearState() triggers updates if subscribed.
}

/**
 * Setup global event listeners connecting modules
 */
function setupGlobalEventListeners() {
    // Photo Upload
    const photoInput = document.getElementById('photo-input');
    if (photoInput) {
        photoInput.addEventListener('change', (e) => uploadManager.handlePhotoUpload(e));
    }
    
    // Empty state upload button
    const emptyStateBtn = document.getElementById('empty-state-upload-btn');
    if (emptyStateBtn) {
        emptyStateBtn.addEventListener('click', () => {
            uploadManager.showPhotoSourceModal();
        });
    }
    
    // Upload confirmation buttons
    const confirmUploadBtn = document.getElementById('confirm-upload-btn');
    if (confirmUploadBtn) {
        confirmUploadBtn.addEventListener('click', () => {
            uploadManager.processPhotoUpload();
        });
    }
    
    const cancelUploadBtn = document.getElementById('cancel-upload-btn');
    if (cancelUploadBtn) {
        cancelUploadBtn.addEventListener('click', () => {
            uploadManager.closeUploadConfirmationModal();
        });
    }
    
    // Fase 3: Multiple photo selection controls
    const selectAllBtn = document.getElementById('select-all-photos-btn');
    if (selectAllBtn) {
        selectAllBtn.addEventListener('click', () => {
            if (uploadManager.selectedPhotos.size === uploadManager.pendingFiles.length) {
                uploadManager.deselectAllPhotos();
            } else {
                uploadManager.selectAllPhotos();
            }
        });
    }
    
    const deleteSelectedBtn = document.getElementById('delete-selected-photos-btn');
    if (deleteSelectedBtn) {
        deleteSelectedBtn.addEventListener('click', () => {
            uploadManager.removeSelectedPhotos();
        });
    }
    
    // City selection modal buttons
    const confirmCityBtn = document.getElementById('confirm-city-btn');
    if (confirmCityBtn) {
        confirmCityBtn.addEventListener('click', () => {
            uploadManager.confirmCitySelection();
        });
    }
    
    const skipPhotoBtn = document.getElementById('skip-photo-btn');
    if (skipPhotoBtn) {
        skipPhotoBtn.addEventListener('click', () => {
            uploadManager.skipCurrentPhoto();
        });
    }
    
    // City search input
    const citySearchInput = document.getElementById('city-search-input');
    if (citySearchInput) {
        citySearchInput.addEventListener('input', (e) => {
            clearTimeout(uploadManager.searchTimeout);
            uploadManager.searchTimeout = setTimeout(() => {
                uploadManager.searchCities(e.target.value);
            }, 300);
        });
    }
    
    // Drag and drop
    const dropZone = document.getElementById('drop-zone');
    if (dropZone) {
        setupDragAndDrop(dropZone);
    }

    // Map Controls
    const fitBoundsBtn = document.getElementById('fit-bounds-btn');
    if (fitBoundsBtn) {
        fitBoundsBtn.addEventListener('click', () => mapManager.fitMapToPhotos());
    }

    // UI Controls
    const settingsBtn = document.getElementById('settings-btn');
    if (settingsBtn) {
        settingsBtn.addEventListener('click', () => {
            uiManager.showSettingsModal();
        });
    }

    // Subscribe to Data Changes
    dataManager.subscribe((photos) => {
        console.log('🔄 Data updated, refreshing UI and Map...');
        mapManager.updateCityMarkers();
        uiManager.updateStats();
        // uiManager.updateCarousel();
    });
}

function setupDragAndDrop(dropZone) {
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
        }, false);
        document.body.addEventListener(eventName, (e) => {
             e.preventDefault();
             e.stopPropagation();
        }, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('drag-over'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('drag-over'), false);
    });

    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files.length > 0) {
            uploadManager.handlePhotoUpload({ target: { files: files } });
        }
    }, false);
}
