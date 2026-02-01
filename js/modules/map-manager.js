/**
 * MapManager
 * Handles Leaflet map initialization and marker management.
 */
import { MAP_CONFIG } from '../config.js';
import { dataManager } from './data-manager.js';

class MapManager {
    constructor() {
        this.map = null;
        this.markers = [];
        this.initialized = false;
        this.cityMarkersUpdateTimeout = null;
    }

    initialize() {
        if (this.initialized) return;
        if (typeof L === 'undefined') {
            console.error('Leaflet not loaded');
            return;
        }

        const mapElement = document.getElementById('map');
        if (!mapElement) {
            console.error('Map container not found');
            return;
        }

        // We removed display:none check because we now force display:block in CSS
        
        if (this.map || mapElement._leaflet_id) {
            this.initialized = true;
            return;
        }

        // Ensure map container has height
        if (mapElement.clientHeight === 0) {
            mapElement.style.height = '100%';
        }

        this.map = L.map('map', {
            center: MAP_CONFIG.DEFAULT_CENTER,
            zoom: MAP_CONFIG.DEFAULT_ZOOM,
            zoomControl: true,
            minZoom: MAP_CONFIG.MIN_ZOOM,
            maxZoom: MAP_CONFIG.MAX_ZOOM
        });

        this.map.zoomControl.setPosition('topright');

        L.tileLayer(MAP_CONFIG.TILE_URL, {
            attribution: MAP_CONFIG.ATTRIBUTION,
            maxZoom: MAP_CONFIG.MAX_ZOOM
        }).addTo(this.map);

        this.map.whenReady(() => {
            console.log('🗺️ Map is ready');
            const container = document.querySelector('.leaflet-container');
            if (container) {
                container.style.filter = 'brightness(0.8) contrast(1.1)';
            }
            this.invalidateSize(); // Ensure it renders correctly
            
            // Setup Controls (Search & Center)
            this.setupMapControls();

            // Initial render of markers if data already exists
            if (Object.keys(dataManager.cityGroups).length > 0) {
                this.updateCityMarkers();
                this.fitMapToPhotos();
            }
            
            setTimeout(() => {
                window.mapInitialized = true;
            }, 500);
        });

        this.initialized = true;
        console.log('Map initialized');
    }

    addPhotoToMap(photo) {
        // This method assumes dataManager.locationGroups has been updated
        // We will call createTemporaryMarker here
        
        const locationKey = `${photo.lat.toFixed(4)}_${photo.lon.toFixed(4)}`;
        this.createTemporaryMarker(photo, locationKey);
        
        // Group by city is handled in DataManager, but updating markers is visual
        // We'll debounce the update
        clearTimeout(this.cityMarkersUpdateTimeout);
        this.cityMarkersUpdateTimeout = setTimeout(() => {
            this.updateCityMarkers();
        }, 300);
    }

    createTemporaryMarker(photo, locationKey) {
        if (!this.map) return;
        
        const locationGroup = dataManager.locationGroups[locationKey];
        if (!locationGroup) return; // Should allow dataManager to create it first?

        // Check if marker exists
        const existingMarker = this.markers.find(m => m.locationKey === locationKey);
        const photoCount = locationGroup.photos.length;
        
        const iconHtml = `
            <div class="custom-marker" style="position: relative;">
                <div style="position: absolute; top: -25px; left: 50%; transform: translateX(-50%); 
                            background: #28cdff; color: white; padding: 2px 6px; 
                            border-radius: 10px; font-size: 10px; font-weight: 600; white-space: nowrap;
                            box-shadow: 0 2px 4px rgba(0,0,0,0.2);">
                    ${photoCount}
                </div>
            </div>
        `;

        const customIcon = L.divIcon({
            className: 'custom-marker-container',
            html: iconHtml,
            iconSize: MAP_CONFIG.MARKER_SIZE,
            iconAnchor: MAP_CONFIG.MARKER_ANCHOR,
            popupAnchor: MAP_CONFIG.POPUP_ANCHOR
        });

        if (existingMarker) {
            existingMarker.marker.setIcon(customIcon);
        } else {
            const marker = L.marker([photo.lat, photo.lon], { icon: customIcon })
                .addTo(this.map)
                .on('click', () => {
                     // Using dynamic import to avoid circular dependency
                     import('./ui-manager.js').then(module => {
                         module.uiManager.showPhotoGallery(locationKey);
                     });
                });
            
            this.markers.push({
                marker: marker,
                locationKey: locationKey,
                cityName: null,
                isTemporary: true
            });
        }
    }

    updateCityMarkers() {
        if (!this.map) {
            console.warn('🗺️ Map not initialized, skipping marker update');
            return;
        }
        
        const cityGroups = dataManager.cityGroups;
        console.log(`🗺️ Updating markers for ${Object.keys(cityGroups).length} cities`);

        // Remove markers for empty/removed cities
        this.markers = this.markers.filter(m => {
            // Check if marker is still valid
            if (m.cityName) {
                const cityGroup = cityGroups[m.cityName];
                if (!cityGroup || !cityGroup.photos || cityGroup.photos.length === 0) {
                    if (m.marker && this.map.hasLayer(m.marker)) {
                        this.map.removeLayer(m.marker);
                    }
                    return false;
                }
            }
            return true;
        });

        // Add safe check for empty groups
        if (!cityGroups || Object.keys(cityGroups).length === 0) {
            console.log('🗺️ No city groups to render');
            return;
        }

        Object.keys(cityGroups).forEach(cityName => {
            const cityGroup = cityGroups[cityName];
            if (!cityGroup || !cityGroup.photos || cityGroup.photos.length === 0) return;
            
            const existingMarker = this.markers.find(m => m.cityName === cityName);
            
            const photoCount = cityGroup.photos.length;
            
            // Create a photo preview marker if available
            let markerHtml = '';
            const previewPhoto = cityGroup.photos[0]; // Get first photo
            const imageUrl = previewPhoto.url || previewPhoto.storagePath;
            
            if (imageUrl) {
                // Photo marker (Modern Bubble Style)
                markerHtml = `
                    <div class="photo-marker-container marker-pulse">
                        <div class="photo-marker-frame">
                            <img src="${imageUrl}" class="photo-marker-img" loading="lazy" />
                        </div>
                        ${photoCount > 1 ? `<div class="photo-marker-badge">${photoCount}</div>` : ''}
                    </div>
                `;
            } else {
                // Fallback marker
                markerHtml = `
                    <div class="custom-marker" style="position: relative;">
                        <div style="position: absolute; top: -25px; left: 50%; transform: translateX(-50%); 
                                    background: var(--primary-color); color: white; padding: 2px 8px; 
                                    border-radius: 12px; font-size: 11px; font-weight: 700; white-space: nowrap;
                                    box-shadow: 0 4px 10px rgba(255, 154, 158, 0.4);">
                            ${photoCount}
                        </div>
                    </div>
                `;
            }
            
            const customIcon = L.divIcon({
                className: 'custom-map-marker-wrapper',
                html: markerHtml,
                iconSize: [56, 56], // Updated to match CSS
                iconAnchor: [28, 28], // Center of the bubble
                popupAnchor: [0, -28]
            });

            if (existingMarker) {
                existingMarker.marker.setIcon(customIcon);
            } else {
                // Calculate center
                let avgLat = 0;
                let avgLon = 0;
                cityGroup.locations.forEach(loc => {
                    avgLat += Number(loc.lat); // Ensure number
                    avgLon += Number(loc.lon); // Ensure number
                });
                avgLat /= cityGroup.locations.length;
                avgLon /= cityGroup.locations.length;

                console.log(`📍 Adding marker for ${cityName} at [${avgLat}, ${avgLon}] (${photoCount} photos)`);

                const marker = L.marker([avgLat, avgLon], { icon: customIcon })
                    .addTo(this.map)
                    .on('click', () => {
                        import('./ui-manager.js').then(module => {
                            module.uiManager.showCityPhotoGallery(cityName);
                        });
                    });
                
                this.markers.push({
                    marker: marker,
                    cityName: cityName
                });
            }
        });
    }

    fitMapToPhotos() {
        if (this.markers.length === 0) return;
        const bounds = this.markers.map(m => [m.marker.getLatLng().lat, m.marker.getLatLng().lng]);
        this.map.fitBounds(bounds, { padding: MAP_CONFIG.MAP_FIT_PADDING, maxZoom: MAP_CONFIG.MAP_MAX_ZOOM });
    }

    invalidateSize() {
        if (this.map) {
            this.map.invalidateSize();
        }
    }

    setupMapControls() {
        // 1. Configurar Buscador
        const searchInput = document.querySelector('.map-search-bar input');
        if (searchInput) {
            // Buscar al presionar Enter
            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    this.performSearch(searchInput.value);
                }
            });
        }

        // 2. Configurar Botón de Centrar
        const centerBtn = document.getElementById('map-center-btn');
        if (centerBtn) {
            centerBtn.addEventListener('click', () => {
                this.fitMapToPhotos();
            });
        }
    }

    performSearch(query) {
        if (!query || !query.trim()) return;
        const searchTerm = query.toLowerCase().trim();
        
        console.log(`🔍 Buscando: "${searchTerm}"...`);
        
        // Buscar en los grupos de ciudades/clusters
        const groups = dataManager.cityGroups;
        let foundGroup = null;

        // Buscar coincidencia en Ciudad o País
        for (const key in groups) {
            const group = groups[key];
            const cityMatch = group.city && group.city.toLowerCase().includes(searchTerm);
            const countryMatch = group.country && group.country.toLowerCase().includes(searchTerm);
            
            if (cityMatch || countryMatch) {
                foundGroup = group;
                break; // Detenerse en el primer resultado
            }
        }

        if (foundGroup) {
            console.log(`✅ Encontrado: ${foundGroup.city}, ${foundGroup.country}`);
            
            // Volar hacia el lugar con animación suave
            this.map.flyTo([foundGroup.lat, foundGroup.lon], 12, {
                animate: true,
                duration: 1.5
            });
        } else {
            console.log('❌ No se encontraron resultados');
            
            // Feedback visual (pequeña vibración en el input)
            const searchBar = document.querySelector('.map-search-bar');
            if(searchBar) {
                searchBar.style.transform = 'translateX(5px)';
                setTimeout(() => searchBar.style.transform = 'translateX(-5px)', 100);
                setTimeout(() => searchBar.style.transform = 'none', 200);
            }
        }
    }
}

export const mapManager = new MapManager();

