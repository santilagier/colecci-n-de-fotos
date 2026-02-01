/**
 * ==========================================
 * CENTRALIZED STATE MANAGEMENT
 * ==========================================
 * Simple observable pattern inspired by Instagram's Flux architecture
 * Provides reactive state updates across the application
 */

import { EVENTS } from '../config/constants.js';

class AppState {
    constructor() {
        // State
        this.state = {
            user: null,
            photos: [],
            albums: [],
            ui: {
                currentRoute: 'home-view',
                activeModal: null,
                isLoading: false,
                selectedPhotoIds: new Set(),
            },
            map: {
                instance: null,
                markers: [],
                locationGroups: {},
                cityGroups: {},
            },
            cache: {
                signedUrls: new Map(),
            }
        };

        // Event listeners
        this.listeners = new Map();
    }

    /**
     * Subscribe to state changes
     * @param {string} event - Event name
     * @param {Function} callback - Callback function
     * @returns {Function} Unsubscribe function
     */
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);

        // Return unsubscribe function
        return () => {
            const callbacks = this.listeners.get(event);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        };
    }

    /**
     * Emit an event
     * @param {string} event - Event name
     * @param {*} data - Event data
     */
    emit(event, data) {
        const callbacks = this.listeners.get(event);
        if (callbacks) {
            callbacks.forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Error in event listener for ${event}:`, error);
                }
            });
        }
    }

    // ==========================================
    // USER STATE
    // ==========================================

    setUser(user) {
        this.state.user = user;
        this.emit(EVENTS.AUTH_STATE_CHANGED, user);
        if (user) {
            this.emit(EVENTS.USER_LOGGED_IN, user);
        } else {
            this.emit(EVENTS.USER_LOGGED_OUT);
        }
    }

    getUser() {
        return this.state.user;
    }

    getUserId() {
        return this.state.user?.id || null;
    }

    isAuthenticated() {
        return this.state.user !== null;
    }

    // ==========================================
    // PHOTOS STATE
    // ==========================================

    setPhotos(photos) {
        this.state.photos = photos;
        this.emit(EVENTS.PHOTOS_LOADED, photos);
    }

    addPhoto(photo) {
        this.state.photos.push(photo);
        this.emit(EVENTS.PHOTO_ADDED, photo);
    }

    updatePhoto(photoId, updates) {
        const index = this.state.photos.findIndex(p => p.id === photoId);
        if (index !== -1) {
            this.state.photos[index] = { ...this.state.photos[index], ...updates };
            this.emit(EVENTS.PHOTO_UPDATED, this.state.photos[index]);
        }
    }

    deletePhoto(photoId) {
        const index = this.state.photos.findIndex(p => p.id === photoId);
        if (index !== -1) {
            const photo = this.state.photos[index];
            this.state.photos.splice(index, 1);
            this.emit(EVENTS.PHOTO_DELETED, photo);
        }
    }

    getPhotos() {
        return this.state.photos;
    }

    getPhotoById(photoId) {
        return this.state.photos.find(p => p.id === photoId);
    }

    // ==========================================
    // ALBUMS STATE
    // ==========================================

    setAlbums(albums) {
        this.state.albums = albums;
        this.emit(EVENTS.ALBUMS_LOADED, albums);
    }

    addAlbum(album) {
        this.state.albums.push(album);
        this.emit(EVENTS.ALBUM_CREATED, album);
    }

    updateAlbum(albumId, updates) {
        const index = this.state.albums.findIndex(a => a.id === albumId);
        if (index !== -1) {
            this.state.albums[index] = { ...this.state.albums[index], ...updates };
            this.emit(EVENTS.ALBUM_UPDATED, this.state.albums[index]);
        }
    }

    deleteAlbum(albumId) {
        const index = this.state.albums.findIndex(a => a.id === albumId);
        if (index !== -1) {
            const album = this.state.albums[index];
            this.state.albums.splice(index, 1);
            this.emit(EVENTS.ALBUM_DELETED, album);
        }
    }

    getAlbums() {
        return this.state.albums;
    }

    getAlbumById(albumId) {
        return this.state.albums.find(a => a.id === albumId);
    }

    // ==========================================
    // UI STATE
    // ==========================================

    setRoute(route) {
        this.state.ui.currentRoute = route;
        this.emit(EVENTS.ROUTE_CHANGED, route);
    }

    getRoute() {
        return this.state.ui.currentRoute;
    }

    setActiveModal(modalId) {
        this.state.ui.activeModal = modalId;
        if (modalId) {
            this.emit(EVENTS.MODAL_OPENED, modalId);
        } else {
            this.emit(EVENTS.MODAL_CLOSED);
        }
    }

    getActiveModal() {
        return this.state.ui.activeModal;
    }

    setLoading(isLoading) {
        this.state.ui.isLoading = isLoading;
    }

    isLoading() {
        return this.state.ui.isLoading;
    }

    togglePhotoSelection(photoId) {
        if (this.state.ui.selectedPhotoIds.has(photoId)) {
            this.state.ui.selectedPhotoIds.delete(photoId);
        } else {
            this.state.ui.selectedPhotoIds.add(photoId);
        }
    }

    clearPhotoSelection() {
        this.state.ui.selectedPhotoIds.clear();
    }

    getSelectedPhotoIds() {
        return Array.from(this.state.ui.selectedPhotoIds);
    }

    // ==========================================
    // MAP STATE
    // ==========================================

    setMap(mapInstance) {
        this.state.map.instance = mapInstance;
    }

    getMap() {
        return this.state.map.instance;
    }

    setMarkers(markers) {
        this.state.map.markers = markers;
    }

    getMarkers() {
        return this.state.map.markers;
    }

    setLocationGroups(groups) {
        this.state.map.locationGroups = groups;
    }

    getLocationGroups() {
        return this.state.map.locationGroups;
    }

    setCityGroups(groups) {
        this.state.map.cityGroups = groups;
    }

    getCityGroups() {
        return this.state.map.cityGroups;
    }

    // ==========================================
    // CACHE STATE
    // ==========================================

    setSignedUrl(key, url, expiresAt) {
        this.state.cache.signedUrls.set(key, { url, expiresAt });
    }

    getSignedUrl(key) {
        const cached = this.state.cache.signedUrls.get(key);
        if (cached && cached.expiresAt > Date.now()) {
            return cached.url;
        }
        // Expired or not found
        this.state.cache.signedUrls.delete(key);
        return null;
    }

    clearCache() {
        this.state.cache.signedUrls.clear();
    }

    // ==========================================
    // RESET
    // ==========================================

    reset() {
        this.state = {
            user: null,
            photos: [],
            albums: [],
            ui: {
                currentRoute: 'home-view',
                activeModal: null,
                isLoading: false,
                selectedPhotoIds: new Set(),
            },
            map: {
                instance: null,
                markers: [],
                locationGroups: {},
                cityGroups: {},
            },
            cache: {
                signedUrls: new Map(),
            }
        };
    }
}

// Create singleton instance
const appState = new AppState();

export default appState;
