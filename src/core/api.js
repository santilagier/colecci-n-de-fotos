/**
 * ==========================================
 * UNIFIED API LAYER
 * ==========================================
 * Centralized Supabase interactions with error handling and caching
 */

import { STORAGE_BUCKET, URL_CACHE_DURATION, MESSAGES } from '../config/constants.js';
import appState from './state.js';

class ApiService {
    constructor() {
        this.supabase = null;
    }

    /**
     * Initialize with Supabase client
     * @param {Object} supabaseClient - Supabase client instance
     */
    init(supabaseClient) {
        this.supabase = supabaseClient;
    }

    /**
     * Get Supabase client
     * @returns {Object} Supabase client
     */
    getClient() {
        if (!this.supabase) {
            throw new Error('Supabase client not initialized');
        }
        return this.supabase;
    }

    // ==========================================
    // PHOTOS API
    // ==========================================

    /**
     * Fetch all photos for current user
     * @returns {Promise<Array>} Array of photos
     */
    async fetchPhotos() {
        try {
            const userId = appState.getUserId();
            if (!userId) {
                console.warn('⚠️ [QA] fetchPhotos: User not authenticated');
                throw new Error('User not authenticated');
            }

            console.log(`📡 [QA] Fetching photos for user: ${userId}`);

            const { data, error } = await this.supabase
                .from('photos')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (error) {
                console.error('❌ [QA] DB Error:', error);
                throw error;
            }

            console.log(`✅ [QA] Fetched ${data ? data.length : 0} photos`);
            return data || [];
        } catch (error) {
            console.error('Error fetching photos:', error);
            throw new Error(MESSAGES.ERRORS.LOAD_FAILED);
        }
    }

    /**
     * Create a new photo
     * @param {Object} photoData - Photo data
     * @returns {Promise<Object>} Created photo
     */
    async createPhoto(photoData) {
        try {
            const userId = appState.getUserId();
            if (!userId) throw new Error('User not authenticated');

            const { data, error } = await this.supabase
                .from('photos')
                .insert([{ ...photoData, user_id: userId }])
                .select()
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error creating photo:', error);
            throw new Error(MESSAGES.ERRORS.UPLOAD_FAILED);
        }
    }

    /**
     * Update a photo
     * @param {string} photoId - Photo ID
     * @param {Object} updates - Fields to update
     * @returns {Promise<Object>} Updated photo
     */
    async updatePhoto(photoId, updates) {
        try {
            const { data, error } = await this.supabase
                .from('photos')
                .update(updates)
                .eq('id', photoId)
                .select()
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error updating photo:', error);
            throw new Error(MESSAGES.ERRORS.UPLOAD_FAILED);
        }
    }

    /**
     * Delete a photo
     * @param {string} photoId - Photo ID
     * @returns {Promise<void>}
     */
    async deletePhoto(photoId) {
        try {
            // First get the photo to get its storage path
            const { data: photo } = await this.supabase
                .from('photos')
                .select('url')
                .eq('id', photoId)
                .single();

            // Delete from storage if URL exists
            if (photo?.url) {
                const path = photo.url.split('/').pop();
                await this.supabase.storage
                    .from(STORAGE_BUCKET)
                    .remove([path]);
            }

            // Delete from database
            const { error } = await this.supabase
                .from('photos')
                .delete()
                .eq('id', photoId);

            if (error) throw error;
        } catch (error) {
            console.error('Error deleting photo:', error);
            throw new Error(MESSAGES.ERRORS.DELETE_FAILED);
        }
    }

    // ==========================================
    // ALBUMS API
    // ==========================================

    /**
     * Fetch all albums for current user
     * @returns {Promise<Array>} Array of albums
     */
    async fetchAlbums() {
        try {
            const userId = appState.getUserId();
            if (!userId) throw new Error('User not authenticated');

            console.log('📡 [QA] Fetching albums for user:', userId);

            const { data, error } = await this.supabase
                .from('albums')
                .select(`
          *,
          album_photos(photo_id)
        `)
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (error) {
                // Check if it's a "table doesn't exist" error
                if (error.message && error.message.includes('relation "public.albums" does not exist')) {
                    console.warn('⚠️ [QA] Albums table not found - migration not run yet');
                    console.warn('Please run migrations/001_albums.sql in Supabase SQL Editor');
                    return []; // Return empty array instead of crashing
                }
                throw error;
            }

            console.log(`✅ [QA] Fetched ${data ? data.length : 0} albums`);
            return data || [];
        } catch (error) {
            console.error('❌ [QA] Error fetching albums:', error);
            // Don't throw - just return empty array to prevent app crash
            return [];
        }
    }

    /**
     * Create a new album
     * @param {Object} albumData - Album data
     * @returns {Promise<Object>} Created album
     */
    async createAlbum(albumData) {
        try {
            const userId = appState.getUserId();
            if (!userId) throw new Error('User not authenticated');

            const { data, error } = await this.supabase
                .from('albums')
                .insert([{ ...albumData, user_id: userId }])
                .select()
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error creating album:', error);
            throw new Error('Error al crear álbum');
        }
    }

    /**
     * Update an album
     * @param {string} albumId - Album ID
     * @param {Object} updates - Fields to update
     * @returns {Promise<Object>} Updated album
     */
    async updateAlbum(albumId, updates) {
        try {
            const { data, error } = await this.supabase
                .from('albums')
                .update(updates)
                .eq('id', albumId)
                .select()
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error updating album:', error);
            throw new Error('Error al actualizar álbum');
        }
    }

    /**
     * Delete an album
     * @param {string} albumId - Album ID
     * @returns {Promise<void>}
     */
    async deleteAlbum(albumId) {
        try {
            const { error } = await this.supabase
                .from('albums')
                .delete()
                .eq('id', albumId);

            if (error) throw error;
        } catch (error) {
            console.error('Error deleting album:', error);
            throw new Error('Error al eliminar álbum');
        }
    }

    /**
     * Add photos to album
     * @param {string} albumId - Album ID
     * @param {Array<string>} photoIds - Array of photo IDs
     * @returns {Promise<void>}
     */
    async addPhotosToAlbum(albumId, photoIds) {
        try {
            const records = photoIds.map(photoId => ({
                album_id: albumId,
                photo_id: photoId
            }));

            const { error } = await this.supabase
                .from('album_photos')
                .insert(records);

            if (error) throw error;
        } catch (error) {
            console.error('Error adding photos to album:', error);
            throw new Error('Error al añadir fotos al álbum');
        }
    }

    /**
     * Remove photos from album
     * @param {string} albumId - Album ID
     * @param {Array<string>} photoIds - Array of photo IDs
     * @returns {Promise<void>}
     */
    async removePhotosFromAlbum(albumId, photoIds) {
        try {
            const { error } = await this.supabase
                .from('album_photos')
                .delete()
                .eq('album_id', albumId)
                .in('photo_id', photoIds);

            if (error) throw error;
        } catch (error) {
            console.error('Error removing photos from album:', error);
            throw new Error('Error al quitar fotos del álbum');
        }
    }

    /**
     * Get photos in album
     * @param {string} albumId - Album ID
     * @returns {Promise<Array>} Array of photos
     */
    async getAlbumPhotos(albumId) {
        try {
            const { data, error } = await this.supabase
                .from('album_photos')
                .select(`
          photo_id,
          photos(*)
        `)
                .eq('album_id', albumId);

            if (error) throw error;
            return data?.map(item => item.photos) || [];
        } catch (error) {
            console.error('Error fetching album photos:', error);
            throw new Error('Error al cargar fotos del álbum');
        }
    }

    // ==========================================
    // STORAGE API
    // ==========================================

    /**
     * Upload file to storage
     * @param {File} file - File to upload
     * @param {string} path - Storage path
     * @returns {Promise<string>} Public URL
     */
    async uploadFile(file, path) {
        try {
            const { data, error } = await this.supabase.storage
                .from(STORAGE_BUCKET)
                .upload(path, file, {
                    cacheControl: '3600',
                    upsert: false
                });

            if (error) throw error;

            // Get public URL
            const { data: { publicUrl } } = this.supabase.storage
                .from(STORAGE_BUCKET)
                .getPublicUrl(path);

            return publicUrl;
        } catch (error) {
            console.error('Error uploading file:', error);
            throw new Error(MESSAGES.ERRORS.UPLOAD_FAILED);
        }
    }

    /**
     * Get signed URL for private file
     * @param {string} path - Storage path
     * @param {number} expiresIn - Expiration in seconds (default 3600)
     * @returns {Promise<string>} Signed URL
     */
    async getSignedUrl(path, expiresIn = 3600) {
        try {
            // Check cache first
            const cached = appState.getSignedUrl(path);
            if (cached) {
                return cached;
            }

            const { data, error } = await this.supabase.storage
                .from(STORAGE_BUCKET)
                .createSignedUrl(path, expiresIn);

            if (error) throw error;

            // Cache the URL
            const expiresAt = Date.now() + (expiresIn * 1000) - 600000; // 10 min buffer
            appState.setSignedUrl(path, data.signedUrl, expiresAt);

            return data.signedUrl;
        } catch (error) {
            console.error('Error getting signed URL:', error);
            // Return path as fallback
            return path;
        }
    }

    /**
     * Delete file from storage
     * @param {string} path - Storage path
     * @returns {Promise<void>}
     */
    async deleteFile(path) {
        try {
            const { error } = await this.supabase.storage
                .from(STORAGE_BUCKET)
                .remove([path]);

            if (error) throw error;
        } catch (error) {
            console.error('Error deleting file:', error);
            throw new Error('Error al eliminar archivo');
        }
    }
}

// Create singleton instance
const api = new ApiService();

export default api;
