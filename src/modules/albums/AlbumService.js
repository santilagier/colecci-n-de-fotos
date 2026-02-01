/**
 * ==========================================
 * ALBUM SERVICE
 * ==========================================
 * Handles all album-related operations: CRUD, photo assignments
 */

import api from '../../core/api.js';
import appState from '../../core/state.js';
import storage from '../../core/storage.js';
import { MESSAGES } from '../../config/constants.js';

class AlbumService {
    /**
     * Load all albums for current user
     * @returns {Promise<Array>} Array of albums
     */
    async loadAlbums() {
        try {
            appState.setLoading(true);

            const albums = await api.fetchAlbums();
            appState.setAlbums(albums);
            storage.set('albums', albums);

            return albums;
        } catch (error) {
            console.warn('⚠️ [QA] Error loading albums (non-critical):', error);

            // Fallback to localStorage
            const cachedAlbums = storage.get('albums', []);
            appState.setAlbums(cachedAlbums);

            // Don't throw - albums feature is optional for now
            return cachedAlbums;
        } finally {
            appState.setLoading(false);
        }
    }

    /**
     * Create a new album
     * @param {Object} albumData - Album data (title, description)
     * @param {Array<string>} photoIds - Initial photo IDs to add
     * @returns {Promise<Object>} Created album
     */
    async createAlbum(albumData, photoIds = []) {
        try {
            // Create album
            const album = await api.createAlbum({
                title: albumData.title,
                description: albumData.description || '',
                cover_photo_id: photoIds[0] || null,
            });

            // Add photos if provided
            if (photoIds.length > 0) {
                await api.addPhotosToAlbum(album.id, photoIds);
            }

            // Update state
            appState.addAlbum(album);
            this.saveAlbumsToStorage();

            return album;
        } catch (error) {
            console.error('Error creating album:', error);
            throw error;
        }
    }

    /**
     * Update album
     * @param {string} albumId - Album ID
     * @param {Object} updates - Fields to update
     * @returns {Promise<Object>} Updated album
     */
    async updateAlbum(albumId, updates) {
        try {
            const album = await api.updateAlbum(albumId, updates);
            appState.updateAlbum(albumId, updates);
            this.saveAlbumsToStorage();
            return album;
        } catch (error) {
            console.error('Error updating album:', error);
            throw error;
        }
    }

    /**
     * Delete album
     * @param {string} albumId - Album ID
     * @returns {Promise<void>}
     */
    async deleteAlbum(albumId) {
        try {
            await api.deleteAlbum(albumId);
            appState.deleteAlbum(albumId);
            this.saveAlbumsToStorage();
        } catch (error) {
            console.error('Error deleting album:', error);
            throw error;
        }
    }

    /**
     * Add photos to album
     * @param {string} albumId - Album ID
     * @param {Array<string>} photoIds - Photo IDs to add
     * @returns {Promise<void>}
     */
    async addPhotosToAlbum(albumId, photoIds) {
        try {
            await api.addPhotosToAlbum(albumId, photoIds);

            // Reload album to get updated photo count
            const albums = await api.fetchAlbums();
            appState.setAlbums(albums);
            this.saveAlbumsToStorage();
        } catch (error) {
            console.error('Error adding photos to album:', error);
            throw error;
        }
    }

    /**
     * Remove photos from album
     * @param {string} albumId - Album ID
     * @param {Array<string>} photoIds - Photo IDs to remove
     * @returns {Promise<void>}
     */
    async removePhotosFromAlbum(albumId, photoIds) {
        try {
            await api.removePhotosFromAlbum(albumId, photoIds);

            // Reload album
            const albums = await api.fetchAlbums();
            appState.setAlbums(albums);
            this.saveAlbumsToStorage();
        } catch (error) {
            console.error('Error removing photos from album:', error);
            throw error;
        }
    }

    /**
     * Get photos in album
     * @param {string} albumId - Album ID
     * @returns {Promise<Array>} Photos in album
     */
    async getAlbumPhotos(albumId) {
        try {
            return await api.getAlbumPhotos(albumId);
        } catch (error) {
            console.error('Error getting album photos:', error);
            throw error;
        }
    }

    /**
     * Save albums to localStorage
     */
    saveAlbumsToStorage() {
        const albums = appState.getAlbums();
        storage.set('albums', albums);
    }
}

// Create singleton instance
const albumService = new AlbumService();

export default albumService;
