/**
 * ==========================================
 * PHOTO SERVICE
 * ==========================================
 * Handles all photo-related operations: CRUD, EXIF parsing, geocoding
 */

import api from '../../core/api.js';
import appState from '../../core/state.js';
import storage from '../../core/storage.js';
import { convertDMSToDD, isValidCoordinates, generateId } from '../../core/utils.js';
import { MESSAGES } from '../../config/constants.js';

class PhotoService {
    constructor() {
        this.geocodingCache = new Map();
    }

    /**
     * Load all photos for current user
     * @returns {Promise<Array>} Array of photos
     */
    async loadPhotos() {
        try {
            appState.setLoading(true);

            // Try to load from API first
            const photos = await api.fetchPhotos();

            // Update state
            appState.setPhotos(photos);

            // Save to localStorage for offline access
            storage.set('photos', photos);

            return photos;
        } catch (error) {
            console.error('Error loading photos:', error);

            // Fallback to localStorage
            const cachedPhotos = storage.get('photos', []);
            appState.setPhotos(cachedPhotos);

            throw error;
        } finally {
            appState.setLoading(false);
        }
    }

    /**
     * Process and upload photos
     * @param {Array<File>} files - Files to upload
     * @returns {Promise<Array>} Processed photos
     */
    async uploadPhotos(files) {
        const results = [];
        const errors = [];

        for (const file of files) {
            try {
                const photo = await this.processPhoto(file);
                results.push(photo);
            } catch (error) {
                console.error('Error processing photo:', error);
                errors.push({ file: file.name, error: error.message });
            }
        }

        return { results, errors };
    }

    /**
     * Process a single photo file
     * @param {File} file - Photo file
     * @returns {Promise<Object>} Processed photo
     */
    async processPhoto(file) {
        return new Promise((resolve, reject) => {
            console.log(`📷 [QA] Processing photo: ${file.name}`);

            const reader = new FileReader();

            reader.onload = async (e) => {
                console.log(`✅ [QA] File read complete: ${file.name}`);
                const img = new Image();

                // Set crossOrigin before setting src to avoid CORS issues
                img.crossOrigin = 'anonymous';
                img.src = e.target.result;

                img.onload = async () => {
                    try {
                        console.log(`✅ [QA] Image loaded: ${file.name}, size: ${img.width}x${img.height}`);

                        // Extract EXIF data
                        const exifData = await this.extractEXIF(img);
                        console.log(`📍 [QA] EXIF extracted:`, exifData);

                        // Create photo object
                        const photoData = {
                            file,
                            url: e.target.result, // Local URL for preview
                            ...exifData
                        };

                        // Upload to cloud (GPS is optional now)
                        console.log(`☁️ [QA] Uploading to cloud...`);
                        const cloudPhoto = await this.uploadToCloud(photoData);

                        // Get location name if GPS exists
                        if (cloudPhoto.latitude && cloudPhoto.longitude) {
                            await this.enrichWithLocation(cloudPhoto);
                        } else {
                            console.warn(`⚠️ [QA] Photo uploaded without GPS: ${file.name}`);
                            // Set default location
                            cloudPhoto.city = 'Sin ubicación';
                            cloudPhoto.country = 'Desconocido';
                        }

                        // Add to state
                        appState.addPhoto(cloudPhoto);

                        // Save to localStorage
                        this.savePhotosToStorage();

                        resolve(cloudPhoto);
                    } catch (error) {
                        console.error(`❌ [QA] Error in image processing:`, error);
                        reject(error);
                    }
                };

                img.onerror = (err) => {
                    console.error(`❌ [QA] Image failed to load: ${file.name}`, err);
                    reject(new Error(`Failed to load image: ${file.name}`));
                };
            };

            reader.onerror = (err) => {
                console.error(`❌ [QA] FileReader error: ${file.name}`, err);
                reject(new Error(`Failed to read file: ${file.name}`));
            };

            reader.readAsDataURL(file);
        });
    }

    /**
     * Extract EXIF data from image
     * @param {Image} img - Image element
     * @returns {Promise<Object>} EXIF data
     */
    extractEXIF(img) {
        return new Promise((resolve) => {
            if (typeof EXIF === 'undefined') {
                console.warn('EXIF library not loaded');
                resolve({});
                return;
            }

            EXIF.getData(img, function () {
                const lat = EXIF.getTag(this, 'GPSLatitude');
                const latRef = EXIF.getTag(this, 'GPSLatitudeRef');
                const lon = EXIF.getTag(this, 'GPSLongitude');
                const lonRef = EXIF.getTag(this, 'GPSLongitudeRef');
                const dateTime = EXIF.getTag(this, 'DateTime') || EXIF.getTag(this, 'DateTimeOriginal');

                const result = {
                    date: dateTime || new Date().toISOString(),
                };

                if (lat && lon) {
                    result.lat = convertDMSToDD(lat, latRef);
                    result.lon = convertDMSToDD(lon, lonRef);
                }

                resolve(result);
            });
        });
    }

    /**
     * Upload photo to cloud storage
     * @param {Object} photoData - Photo data with file
     * @returns {Promise<Object>} Uploaded photo
     */
    async uploadToCloud(photoData) {
        try {
            const userId = appState.getUserId();
            const timestamp = Date.now();
            const filename = `${userId}/${timestamp}-${photoData.file.name}`;

            // Upload file to storage
            const url = await api.uploadFile(photoData.file, filename);

            // Create photo record in database
            // GPS coordinates are optional now
            const photo = await api.createPhoto({
                url,
                latitude: photoData.lat || null,
                longitude: photoData.lon || null,
                title: photoData.title || '',
                description: photoData.description || '',
                city: photoData.city || null,
                country: photoData.country || null,
            });

            return photo;
        } catch (error) {
            console.error('Error uploading to cloud:', error);
            throw new Error(MESSAGES.ERRORS.UPLOAD_FAILED);
        }
    }

    /**
     * Enrich photo with location name via reverse geocoding
     * @param {Object} photo - Photo object
     * @returns {Promise<void>}
     */
    async enrichWithLocation(photo) {
        if (!photo.lat || !photo.lon) return;

        try {
            const cacheKey = `${photo.lat.toFixed(4)},${photo.lon.toFixed(4)}`;

            // Check cache first
            if (this.geocodingCache.has(cacheKey)) {
                const cached = this.geocodingCache.get(cacheKey);
                photo.city = cached.city;
                photo.country = cached.country;
                return;
            }

            // Call Nominatim API
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${photo.lat}&lon=${photo.lon}&zoom=10&addressdetails=1`,
                {
                    headers: {
                        'User-Agent': 'Viajes-Fran-App/1.0'
                    }
                }
            );

            if (!response.ok) throw new Error('Geocoding failed');

            const data = await response.json();
            const address = data.address || {};

            const city = address.city || address.town || address.village || address.county || 'Unknown';
            const country = address.country || 'Unknown';

            // Update photo
            photo.city = city;
            photo.country = country;

            // Cache result
            this.geocodingCache.set(cacheKey, { city, country });

            // Update in database
            await api.updatePhoto(photo.id, { city, country });

            // Update in state
            appState.updatePhoto(photo.id, { city, country });

        } catch (error) {
            console.error('Geocoding error:', error);
            // Set defaults
            photo.city = 'Unknown';
            photo.country = 'Unknown';
        }
    }

    /**
     * Update photo metadata
     * @param {string} photoId - Photo ID
     * @param {Object} updates - Fields to update
     * @returns {Promise<Object>} Updated photo
     */
    async updatePhoto(photoId, updates) {
        try {
            const photo = await api.updatePhoto(photoId, updates);
            appState.updatePhoto(photoId, updates);
            this.savePhotosToStorage();
            return photo;
        } catch (error) {
            console.error('Error updating photo:', error);
            throw error;
        }
    }

    /**
     * Delete photo
     * @param {string} photoId - Photo ID
     * @returns {Promise<void>}
     */
    async deletePhoto(photoId) {
        try {
            await api.deletePhoto(photoId);
            appState.deletePhoto(photoId);
            this.savePhotosToStorage();
        } catch (error) {
            console.error('Error deleting photo:', error);
            throw error;
        }
    }

    /**
     * Delete multiple photos
     * @param {Array<string>} photoIds - Array of photo IDs
     * @returns {Promise<void>}
     */
    async deletePhotos(photoIds) {
        const errors = [];

        for (const photoId of photoIds) {
            try {
                await this.deletePhoto(photoId);
            } catch (error) {
                errors.push({ photoId, error: error.message });
            }
        }

        if (errors.length > 0) {
            console.error('Some photos failed to delete:', errors);
            throw new Error(`${errors.length} photos failed to delete`);
        }
    }

    /**
     * Search photos
     * @param {string} query - Search query
     * @returns {Array} Matching photos
     */
    searchPhotos(query) {
        const photos = appState.getPhotos();
        const normalizedQuery = query.toLowerCase().trim();

        return photos.filter(photo => {
            const city = (photo.city || '').toLowerCase();
            const country = (photo.country || '').toLowerCase();
            const title = (photo.title || '').toLowerCase();
            const description = (photo.description || '').toLowerCase();

            return (
                city.includes(normalizedQuery) ||
                country.includes(normalizedQuery) ||
                title.includes(normalizedQuery) ||
                description.includes(normalizedQuery)
            );
        });
    }

    /**
     * Get photos by location
     * @param {string} city - City name
     * @returns {Array} Photos in city
     */
    getPhotosByCity(city) {
        const photos = appState.getPhotos();
        return photos.filter(photo => photo.city === city);
    }

    /**
     * Save photos to localStorage
     */
    savePhotosToStorage() {
        const photos = appState.getPhotos();
        storage.set('photos', photos);
    }

    /**
     * Get signed URL for photo
     * @param {Object} photo - Photo object
     * @returns {Promise<string>} Signed URL
     */
    async getPhotoUrl(photo) {
        if (!photo.url) return null;

        // If it's a local URL (data:image), return as is
        if (photo.url.startsWith('data:')) {
            return photo.url;
        }

        // Extract path from URL
        const path = photo.url.split('/').pop();

        try {
            return await api.getSignedUrl(path);
        } catch (error) {
            console.error('Error getting signed URL:', error);
            return photo.url; // Fallback to original URL
        }
    }

    /**
     * Download photo to local device
     * @param {Object} photo - Photo object
     * @returns {Promise<void>}
     */
    async downloadPhoto(photo) {
        try {
            console.log('Downloading photo:', photo.id);
            const url = await this.getPhotoUrl(photo);
            
            if (!url) {
                console.error('No URL found for photo');
                return;
            }

            // Fetch the image as a blob
            const response = await fetch(url);
            const blob = await response.blob();
            
            // Create a temporary link element
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            
            // Generate filename (sanitize illegal characters)
            const date = new Date(photo.date || Date.now());
            const dateStr = date.toISOString().split('T')[0];
            const cityStr = (photo.city || 'photo').replace(/[^a-z0-9]/gi, '_');
            const filename = `viajes-fran_${cityStr}_${dateStr}.jpg`;
            
            link.download = filename;
            
            // Trigger download
            document.body.appendChild(link);
            link.click();
            
            // Cleanup
            document.body.removeChild(link);
            window.URL.revokeObjectURL(downloadUrl);
            
        } catch (error) {
            console.error('Error downloading photo:', error);
            throw error;
        }
    }
}

// Create singleton instance
const photoService = new PhotoService();

export default photoService;
