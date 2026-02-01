/**
 * DataManager
 * Handles data persistence, state management, and Supabase interactions.
 */
import { STORAGE_KEYS, SCHEMA_VERSION } from '../config.js';
import { supabaseSync } from './supabase-sync.js';

class DataManager {
    constructor() {
        this.photos = [];
        this.syncedPhotoIds = new Set();
        this.cityGroups = {};
        this.locationGroups = {};
        this.listeners = [];
        this.isLoading = false;
    }

    // --- State Management ---

    getPhotos() {
        return this.photos;
    }

    setPhotos(photos) {
        this.photos = photos;
        this.processGroups();
        this.notifyListeners();
    }

    addPhoto(photo) {
        this.photos.push(photo);
        if (photo.dbId) {
            this.syncedPhotoIds.add(photo.id);
        }
        this.processGroups();
        this.savePhotosToLocalStorage();
        this.notifyListeners();
    }

    removePhoto(photoId) {
        return this.deletePhotos([photoId]);
    }

    async deletePhotos(photoIds) {
        if (!Array.isArray(photoIds) || photoIds.length === 0) return;

        const idsToDelete = new Set(photoIds);
        const photosToDelete = this.photos.filter(p => idsToDelete.has(p.id));
        
        // Remove from local state
        this.photos = this.photos.filter(p => !idsToDelete.has(p.id));
        this.processGroups();
        this.savePhotosToLocalStorage();
        this.notifyListeners();
        
        // Remove from Supabase in background
        // We do this individually or batched if the API supported it.
        // For now, parallel requests.
        const promises = photosToDelete.map(photo => {
            if (photo.dbId) {
                return supabaseSync.deletePhotoFromSupabase(photo.dbId, photo.storagePath)
                    .catch(err => console.error(`Error deleting photo ${photo.id} from Supabase:`, err));
            }
            return Promise.resolve();
        });

        // We don't await promises here to keep UI snappy, unless we want to show progress.
        // For now, fire and forget from UI perspective, but log errors.
        Promise.allSettled(promises).then(results => {
            const failed = results.filter(r => r.status === 'rejected');
            if (failed.length > 0) {
                console.warn(`${failed.length} photos failed to delete from Supabase`);
            } else {
                console.log(`Successfully deleted ${photosToDelete.length} photos`);
            }
        });

        return true;
    }

    async deleteAllPhotos() {
        // 1. Get all photos that need deletion from Supabase
        const photosToDelete = [...this.photos];
        
        // 2. Clear local state immediately
        this.photos = [];
        this.syncedPhotoIds = new Set();
        this.cityGroups = {};
        this.locationGroups = {};
        this.savePhotosToLocalStorage();
        this.notifyListeners();

        // 3. Delete from Supabase
        // This could take a while, so we might want to batch it
        const BATCH_SIZE = 5;
        for (let i = 0; i < photosToDelete.length; i += BATCH_SIZE) {
            const batch = photosToDelete.slice(i, i + BATCH_SIZE);
            await Promise.all(batch.map(photo => {
                if (photo.dbId) {
                    return supabaseSync.deletePhotoFromSupabase(photo.dbId, photo.storagePath)
                        .catch(err => console.error(`Error deleting photo ${photo.id}:`, err));
                }
                return Promise.resolve();
            }));
        }
        
        console.log('All photos deleted');
        return true;
    }

    deletePhotos(photoIds) {
        if (!Array.isArray(photoIds) || photoIds.length === 0) return;

        const idsToRemove = new Set(photoIds);
        
        // Find photos to delete to get their storage paths
        const photosToDelete = this.photos.filter(p => idsToRemove.has(p.id));
        
        // Update local state
        this.photos = this.photos.filter(p => !idsToRemove.has(p.id));
        this.processGroups();
        this.savePhotosToLocalStorage();
        this.notifyListeners();

        // Delete from Supabase in background
        photosToDelete.forEach(photo => {
            if (photo.dbId) {
                supabaseSync.deletePhotoFromSupabase(photo.dbId, photo.storagePath)
                    .catch(err => console.error('Error deleting from Supabase:', err));
            }
        });
    }

    deleteAllPhotos() {
        const photosToDelete = [...this.photos];
        
        // Clear local state
        this.photos = [];
        this.syncedPhotoIds = new Set();
        this.cityGroups = {};
        this.locationGroups = {};
        this.savePhotosToLocalStorage();
        this.notifyListeners();

        // Delete from Supabase
        photosToDelete.forEach(photo => {
            if (photo.dbId) {
                supabaseSync.deletePhotoFromSupabase(photo.dbId, photo.storagePath)
                    .catch(err => console.error('Error deleting from Supabase:', err));
            }
        });
    }

    updatePhoto(photoId, updates) {
        const photo = this.photos.find(p => p.id === photoId);
        if (!photo) return false;

        // Apply updates
        Object.assign(photo, updates);
        
        this.processGroups();

        // Save to localStorage
        this.savePhotosToLocalStorage();

        // If synced to Supabase, update there too
        if (photo.dbId) {
            supabaseSync.updatePhotoInSupabase(photo.dbId, updates)
                .catch(err => console.warn('Error updating in Supabase:', err));
        }

        return true;
    }

    getPhotoById(photoId) {
        return this.photos.find(p => p.id === photoId) || null;
    }

    processGroups() {
        try {
            // Clear previous groups but keep structure for UI compatibility
            this.cityGroups = {};
            this.locationGroups = {};

            // Spatial Clustering Configuration
            const CLUSTER_RADIUS_KM = 50;
            const clusters = [];

            // Haversine distance helper (local function to avoid scope issues)
            const getDistanceKm = (lat1, lon1, lat2, lon2) => {
                const R = 6371; // Radius of the earth in km
                const dLat = (lat2 - lat1) * (Math.PI / 180);
                const dLon = (lon2 - lon1) * (Math.PI / 180);
                const a = 
                    Math.sin(dLat/2) * Math.sin(dLat/2) +
                    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
                    Math.sin(dLon/2) * Math.sin(dLon/2); 
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
                return R * c;
            };

            // Helper to find nearest cluster
            const findNearestCluster = (lat, lon) => {
                let nearest = null;
                let minDist = Infinity;

                for (const cluster of clusters) {
                    const dist = getDistanceKm(lat, lon, cluster.lat, cluster.lon);
                    if (dist < minDist && dist <= CLUSTER_RADIUS_KM) {
                        minDist = dist;
                        nearest = cluster;
                    }
                }
                return nearest;
            };

            this.photos.forEach(photo => {
                // Skip photos without coordinates (check for null/undefined specifically to allow 0)
                if (photo.lat == null || photo.lon == null) return;

                const lat = Number(photo.lat);
                const lon = Number(photo.lon);
                
                if (isNaN(lat) || isNaN(lon)) return;

                // 1. Group by Exact Location (for temporary markers or specific spots)
                const locationKey = `${lat.toFixed(4)}_${lon.toFixed(4)}`;
                if (!this.locationGroups[locationKey]) {
                    this.locationGroups[locationKey] = {
                        key: locationKey,
                        lat: lat,
                        lon: lon,
                        name: photo.city || photo.location || 'Ubicación',
                        photos: []
                    };
                }
                this.locationGroups[locationKey].photos.push(photo);

            // 2. Spatial Clustering
            let nearestCluster = null;
            try {
                nearestCluster = findNearestCluster(lat, lon);
            } catch (err) {
                console.warn('Error finding cluster:', err);
            }

            if (nearestCluster) {
                    nearestCluster.photos.push(photo);
                    nearestCluster.locations.push({ lat, lon });
                    // Optional: Update cluster center (weighted average)
                    // const count = nearestCluster.locations.length;
                    // nearestCluster.lat = nearestCluster.lat * ((count - 1) / count) + lat / count;
                    // nearestCluster.lon = nearestCluster.lon * ((count - 1) / count) + lon / count;
                } else {
                    clusters.push({
                        id: `cluster_${clusters.length}`,
                        lat: lat,
                        lon: lon,
                        city: photo.city || photo.location || 'Ubicación',
                        country: photo.country,
                        photos: [photo],
                        locations: [{ lat, lon }]
                    });
                }
            });

            // Convert clusters to cityGroups format
            clusters.forEach((cluster, index) => {
                const clusterKey = `cluster_${index}`; 
                this.cityGroups[clusterKey] = cluster;
            });
            
            console.log(`📍 Grouped ${this.photos.length} photos into ${clusters.length} spatial clusters.`);
            
        } catch (error) {
            console.error('Error in processGroups:', error);
            // Fallback: don't crash, just have empty groups
        }
    }

    // Haversine distance helper (kept for API compatibility if needed outside)
    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371; // Radius of the earth in km
        const dLat = (lat2 - lat1) * (Math.PI / 180);
        const dLon = (lon2 - lon1) * (Math.PI / 180);
        const a = 
            Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
            Math.sin(dLon/2) * Math.sin(dLon/2); 
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
        return R * c;
    }

    clearState() {
        this.photos = [];
        this.syncedPhotoIds = new Set();
        this.cityGroups = {};
        this.locationGroups = {};
        this.notifyListeners();
    }

    // --- Persistence ---

    getPhotosStorageKey() {
        const userId = window.getCurrentUserId ? window.getCurrentUserId() : null;
        if (!userId) {
            return STORAGE_KEYS.PHOTOS; // Fallback
        }
        return `${STORAGE_KEYS.PHOTOS}:${userId}`;
    }

    savePhotosToLocalStorage() {
        try {
            const storageKey = this.getPhotosStorageKey();
            const dataToSave = {
                schemaVersion: SCHEMA_VERSION,
                updatedAt: new Date().toISOString(),
                photos: this.photos
            };
            localStorage.setItem(storageKey, JSON.stringify(dataToSave));
        } catch (error) {
            console.error('Error guardando fotos en localStorage:', error);
        }
    }

    /**
     * Load photos - tries Supabase first, falls back to localStorage
     * @returns {Promise<Array>} Array of photos
     */
    async loadSavedPhotos() {
        if (this.isLoading) {
            console.log('⏳ Already loading photos, skipping...');
            return this.photos;
        }
        
        this.isLoading = true;
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        
        // ⚡ FORCE MOCK DATA ON LOCALHOST (Temporary fix for UI development)
        // This ensures we always see valid photos while designing, ignoring broken DB state
        if (isLocal) {
            console.log('🚧 LOCALHOST: Forcing mock photos for UI development');
            const mockPhotos = this.getMockPhotos();
            this.photos = mockPhotos;
            this.processGroups();
            this.notifyListeners();
            this.isLoading = false;
            return mockPhotos;
        }

        try {
            // 1. Try to load from Supabase if we have a session
            const hasSession = await supabaseSync.hasValidSession();
            
            if (hasSession) {
                console.log('🔄 Session found, fetching from Supabase...');
                const supabasePhotos = await supabaseSync.fetchPhotosFromSupabase();
                
                if (supabasePhotos && supabasePhotos.length > 0) {
                    console.log(`✅ Loaded ${supabasePhotos.length} photos from Supabase`);
                    this.photos = supabasePhotos;
                    this.processGroups(); // Update groups
                    this.savePhotosToLocalStorage(); // Cache locally
                    this.notifyListeners();
                    this.isLoading = false;
                    return supabasePhotos;
                }
                
                console.log('📭 No photos in Supabase, checking localStorage...');
            } else {
                console.log('🔓 No active session');
            }

            // 2. Fall back to localStorage
            const localPhotos = this.loadFromLocalStorage();
            
            if (localPhotos && localPhotos.length > 0) {
                console.log(`📦 Loaded ${localPhotos.length} photos from localStorage`);
                this.photos = localPhotos;
                this.processGroups(); // Update groups
                this.notifyListeners();
                this.isLoading = false;
                return localPhotos;
            }

            // 3. If localhost and no data anywhere, use mock data
            // Or if we have a session but no photos, use mock data to prevent empty screen on dev
            if (isLocal && (this.photos.length === 0 || !hasSession)) {
                console.log('🚧 DEV MODE: Using mock photos');
                const mockPhotos = this.getMockPhotos();
                this.photos = mockPhotos;
                this.processGroups(); // Update groups
                this.notifyListeners();
                this.isLoading = false;
                return mockPhotos;
            }

            // 4. No photos found anywhere
            console.log('📭 No photos found');
            this.photos = [];
            this.processGroups(); // Update groups (empty)
            this.notifyListeners();
            this.isLoading = false;
            return [];

        } catch (error) {
            console.error('Error loading photos:', error);
            this.isLoading = false;
            
            // Try localStorage as last resort
            const localPhotos = this.loadFromLocalStorage();
            if (localPhotos.length > 0) {
                this.photos = localPhotos;
                this.processGroups(); // Update groups
                this.notifyListeners();
                return localPhotos;
            }
            
            return [];
        }
    }

    /**
     * Load photos from localStorage only
     * @returns {Array} Array of photos
     */
    loadFromLocalStorage() {
        try {
            const storageKey = this.getPhotosStorageKey();
            const savedData = localStorage.getItem(storageKey);
            
            if (!savedData) {
                return [];
            }
            
            const parsedData = JSON.parse(savedData);
            let photosData = [];
            
            if (parsedData.schemaVersion !== undefined) {
                photosData = parsedData.photos || [];
            } else if (Array.isArray(parsedData)) {
                photosData = parsedData; // Legacy
            }
            
            // Process and validate
            const validPhotos = [];
            photosData.forEach((photoData, index) => {
                if (!photoData.url || photoData.lat === undefined || photoData.lon === undefined) {
                    return;
                }
                
                const photo = {
                    id: photoData.id || Date.now() + index,
                    dbId: photoData.dbId || null,
                    url: photoData.url,
                    lat: Number(photoData.lat),
                    lon: Number(photoData.lon),
                    date: photoData.date || 'Fecha desconocida',
                    location: photoData.location || null,
                    city: photoData.city || photoData.location || null,
                    country: photoData.country || null,
                    countryCode: photoData.countryCode || null,
                    noteTitle: photoData.noteTitle || '',
                    noteDescription: photoData.noteDescription || '',
                    storagePath: photoData.storagePath || null,
                    isFavorite: photoData.isFavorite || false,
                    createdAt: photoData.createdAt || null,
                    hasImage: true
                };
                
                validPhotos.push(photo);
                if (photo.dbId) {
                    this.syncedPhotoIds.add(photo.id);
                }
            });
            
            return validPhotos;
            
        } catch (error) {
            console.error('Error loading from localStorage:', error);
            return [];
        }
    }

    /**
     * Get mock photos for development
     * @returns {Array}
     */
    getMockPhotos() {
        return [
            { 
                id: 'mock-1', 
                url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba', 
                lat: 40.4168, 
                lon: -3.7038, 
                date: '2023-12-25', 
                location: 'Madrid, España', 
                city: 'Madrid, España',
                country: 'España', 
                noteTitle: 'Navidad en familia', 
                noteDescription: 'La primera navidad del peque.',
                hasImage: true
            },
            { 
                id: 'mock-2', 
                url: 'https://images.unsplash.com/photo-1511895426328-dc8714191300', 
                lat: 48.8566, 
                lon: 2.3522, 
                date: '2023-08-15', 
                location: 'París, Francia', 
                city: 'París, Francia',
                country: 'Francia', 
                noteTitle: 'Verano en París', 
                noteDescription: 'Paseando por el Sena.',
                hasImage: true
            },
            { 
                id: 'mock-3', 
                url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e', 
                lat: 41.3851, 
                lon: 2.1734, 
                date: '2023-06-10', 
                location: 'Barcelona, España', 
                city: 'Barcelona, España',
                country: 'España', 
                noteTitle: 'Playa', 
                noteDescription: 'Primer día de playa.',
                hasImage: true
            }
        ];
    }

    // --- Listeners ---
    
    subscribe(callback) {
        this.listeners.push(callback);
    }

    notifyListeners() {
        this.listeners.forEach(cb => cb(this.photos));
    }
}

export const dataManager = new DataManager();
