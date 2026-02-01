/**
 * UploadManager
 * Handles photo uploads, EXIF extraction, and location selection for photos without GPS.
 */
import { uiManager } from './ui-manager.js';
import { dataManager } from './data-manager.js';
import { mapManager } from './map-manager.js';
import { supabaseSync } from './supabase-sync.js';
import { convertDMSToDD } from '../utils.js';
import { GEOCODING_CONFIG } from '../config.js';

class UploadManager {
    constructor() {
        this.pendingFiles = [];
        this.photosWithoutGPSQueue = [];
        this.currentPhotoWithoutGPS = null;
        this.selectedCity = null;
        this.searchTimeout = null;
        this.uploadProgress = {
            current: 0,
            total: 0,
            isActive: false
        };
        
        // Fase 2: Background upload queue and retry system
        this.uploadQueue = [];
        this.isProcessingQueue = false;
        this.maxRetries = 3;
        this.retryDelay = 2000; // 2 seconds base delay
        
        // Fase 2: Photo editor state
        this.editingPhoto = null;
        this.editSettings = {
            brightness: 100,
            contrast: 100,
            saturation: 100,
            filter: 'none',
            cropData: null,
            rotation: 0,
            flipH: false,
            flipV: false
        };
        
        // Fase 3: Multiple photo selection
        this.selectedPhotos = new Set();
        
        // Store original files with EXIF data before processing
        this.originalFilesWithEXIF = new Map();
        
        // Failed uploads tracking for retry
        this.failedUploads = [];
        
        // Auto-sync system
        this.setupAutoSync();
        
        this.setupPhotoSourceModal();
        this.setupPhotoEditor();
    }
    
    /**
     * Setup automatic sync when connection returns
     */
    setupAutoSync() {
        // Sync all pending photos when connection is restored
        window.addEventListener('online', async () => {
            console.log('🌐 Connection restored, checking for pending syncs...');
            await this.syncAllPendingPhotos();
        });
        
        // Also try to sync on initialization if online
        if (navigator.onLine) {
            // Delay to ensure app is fully loaded
            setTimeout(() => {
                this.syncAllPendingPhotos();
            }, 2000);
        }
    }
    
    /**
     * Sync all photos that need synchronization
     */
    async syncAllPendingPhotos() {
        const photos = dataManager.getPhotos();
        const pendingPhotos = photos.filter(p => p.needsSync && !p.dbId);
        
        if (pendingPhotos.length === 0) {
            return;
        }
        
        console.log(`🔄 Found ${pendingPhotos.length} photos pending sync`);
        uiManager.showToast(`Sincronizando ${pendingPhotos.length} foto${pendingPhotos.length > 1 ? 's' : ''}...`, 'info');
        
        // Note: We can't sync photos that were saved locally without the original file
        // This is a limitation - in a production app, we'd store files in IndexedDB
        // For now, we'll show a message
        if (pendingPhotos.length > 0) {
            console.warn('⚠️ Some photos need sync but original files are not available');
            uiManager.showToast('Algunas fotos guardadas localmente necesitan ser subidas manualmente', 'warning');
        }
    }

    // ==========================================
    // FASE 3: MULTIPLE PHOTO MANAGEMENT
    // ==========================================

    /**
     * Toggle photo selection
     */
    togglePhotoSelection(index) {
        if (this.selectedPhotos.has(index)) {
            this.selectedPhotos.delete(index);
        } else {
            this.selectedPhotos.add(index);
        }
        this.updateSelectionUI();
    }

    /**
     * Select all photos
     */
    selectAllPhotos() {
        for (let i = 0; i < this.pendingFiles.length; i++) {
            this.selectedPhotos.add(i);
        }
        this.updateSelectionUI();
    }

    /**
     * Deselect all photos
     */
    deselectAllPhotos() {
        this.selectedPhotos.clear();
        this.updateSelectionUI();
    }

    /**
     * Remove selected photos from pending list
     */
    removeSelectedPhotos() {
        if (this.selectedPhotos.size === 0) return;
        
        // Sort indices in descending order to avoid index shift issues
        const indices = Array.from(this.selectedPhotos).sort((a, b) => b - a);
        
        indices.forEach(index => {
            this.pendingFiles.splice(index, 1);
        });
        
        this.selectedPhotos.clear();
        
        // Refresh preview
        if (this.pendingFiles.length > 0) {
            this.refreshUploadPreview();
        } else {
            this.closeUploadConfirmationModal();
            uiManager.showToast('No quedan fotos para subir', 'info');
        }
    }

    /**
     * Update selection UI
     */
    updateSelectionUI() {
        const previewItems = document.querySelectorAll('.upload-preview-item');
        previewItems.forEach((item, index) => {
            const checkbox = item.querySelector('.photo-select-checkbox');
            if (checkbox) {
                checkbox.classList.toggle('checked', this.selectedPhotos.has(index));
            }
            item.classList.toggle('selected', this.selectedPhotos.has(index));
        });
        
        // Update selection count
        const selectionCount = document.getElementById('selection-count');
        if (selectionCount) {
            selectionCount.textContent = this.selectedPhotos.size > 0 
                ? `${this.selectedPhotos.size} seleccionada${this.selectedPhotos.size !== 1 ? 's' : ''}`
                : '';
            selectionCount.style.display = this.selectedPhotos.size > 0 ? 'block' : 'none';
        }
        
        // Show/hide delete button
        const deleteBtn = document.getElementById('delete-selected-photos-btn');
        if (deleteBtn) {
            deleteBtn.style.display = this.selectedPhotos.size > 0 ? 'flex' : 'none';
        }
    }

    /**
     * Refresh upload preview after changes
     */
    refreshUploadPreview() {
        const count = document.getElementById('upload-count');
        const preview = document.getElementById('upload-preview');
        
        if (!preview) return;
        
        count.textContent = `${this.pendingFiles.length} foto${this.pendingFiles.length !== 1 ? 's' : ''} seleccionada${this.pendingFiles.length !== 1 ? 's' : ''}`;
        preview.innerHTML = '';
        
        const previewFiles = this.pendingFiles.slice(0, 10);
        
        previewFiles.forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const item = document.createElement('div');
                item.className = 'upload-preview-item';
                item.innerHTML = `
                    <img src="${e.target.result}" alt="Preview">
                    <div class="photo-select-checkbox" data-index="${index}"></div>
                    <button class="preview-edit-btn" data-index="${index}" title="Editar foto">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                `;
                
                // Selection checkbox
                const checkbox = item.querySelector('.photo-select-checkbox');
                checkbox.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.togglePhotoSelection(index);
                });
                
                // Edit button
                const editBtn = item.querySelector('.preview-edit-btn');
                editBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.openPhotoEditor(this.pendingFiles[index], index);
                });
                
                preview.appendChild(item);
            };
            reader.readAsDataURL(file);
        });
        
        if (this.pendingFiles.length > 10) {
            const more = document.createElement('div');
            more.className = 'upload-preview-item more-indicator';
            more.textContent = `+${this.pendingFiles.length - 10} más`;
            preview.appendChild(more);
        }
    }

    // ==========================================
    // FASE 2: RETRY SYSTEM
    // ==========================================

    /**
     * Upload with automatic retry on failure
     * @param {Function} uploadFn - The upload function to execute
     * @param {number} retries - Number of retries remaining
     * @returns {Promise} Result of upload
     */
    async uploadWithRetry(uploadFn, retries = this.maxRetries) {
        try {
            return await uploadFn();
        } catch (error) {
            if (retries > 0) {
                const delay = this.retryDelay * (this.maxRetries - retries + 1);
                console.log(`Upload failed, retrying in ${delay}ms... (${retries} retries left)`);
                uiManager.showToast(`Error de conexión. Reintentando...`, 'info');
                
                await new Promise(resolve => setTimeout(resolve, delay));
                return this.uploadWithRetry(uploadFn, retries - 1);
            } else {
                console.error('Upload failed after all retries:', error);
                throw error;
            }
        }
    }

    // ==========================================
    // FASE 2: BACKGROUND UPLOAD QUEUE
    // ==========================================

    /**
     * Add photo to background upload queue
     */
    addToUploadQueue(file, photoData) {
        this.uploadQueue.push({
            file,
            photoData,
            retries: this.maxRetries,
            status: 'pending'
        });
        
        if (!this.isProcessingQueue) {
            this.processUploadQueue();
        }
    }

    /**
     * Process uploads in the background
     */
    async processUploadQueue() {
        if (this.isProcessingQueue || this.uploadQueue.length === 0) return;
        
        this.isProcessingQueue = true;
        
        while (this.uploadQueue.length > 0) {
            const item = this.uploadQueue[0];
            
            if (item.status === 'pending') {
                item.status = 'uploading';
                
                try {
                    const hasSession = await supabaseSync.hasValidSession();
                    
                    if (hasSession) {
                        const cloudPhoto = await this.uploadWithRetry(
                            () => supabaseSync.uploadPhotoToSupabase(item.file, item.photoData)
                        );
                        
                        if (cloudPhoto) {
                            dataManager.addPhoto(cloudPhoto);
                            mapManager.addPhotoToMap(cloudPhoto);
                            item.status = 'completed';
                        } else {
                            throw new Error('Upload returned null');
                        }
                    } else {
                        // No session, save locally
                        this.addPhotoLocally(item.photoData);
                        item.status = 'completed';
                    }
                } catch (error) {
                    console.error('Background upload failed:', error);
                    item.status = 'failed';
                    
                    // Save locally as fallback
                    this.addPhotoLocally(item.photoData);
                    uiManager.showToast('Foto guardada localmente (sin conexión)', 'info');
                }
            }
            
            // Remove processed item
            this.uploadQueue.shift();
        }
        
        this.isProcessingQueue = false;
        
        if (this.uploadQueue.length === 0) {
            dataManager.savePhotosToLocalStorage();
        }
    }

    // ==========================================
    // FASE 2: PHOTO EDITOR
    // ==========================================

    setupPhotoEditor() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.initPhotoEditor());
        } else {
            this.initPhotoEditor();
        }
    }

    initPhotoEditor() {
        // Filter buttons
        document.querySelectorAll('.filter-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const filter = e.currentTarget.dataset.filter;
                this.applyFilter(filter);
                
                // Update active state
                document.querySelectorAll('.filter-option').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
            });
        });

        // Adjustment sliders
        const brightnessSlider = document.getElementById('brightness-slider');
        const contrastSlider = document.getElementById('contrast-slider');
        const saturationSlider = document.getElementById('saturation-slider');

        if (brightnessSlider) {
            brightnessSlider.addEventListener('input', (e) => {
                this.editSettings.brightness = e.target.value;
                this.updatePreviewFilters();
                document.getElementById('brightness-value').textContent = `${e.target.value}%`;
            });
        }

        if (contrastSlider) {
            contrastSlider.addEventListener('input', (e) => {
                this.editSettings.contrast = e.target.value;
                this.updatePreviewFilters();
                document.getElementById('contrast-value').textContent = `${e.target.value}%`;
            });
        }

        if (saturationSlider) {
            saturationSlider.addEventListener('input', (e) => {
                this.editSettings.saturation = e.target.value;
                this.updatePreviewFilters();
                document.getElementById('saturation-value').textContent = `${e.target.value}%`;
            });
        }

        // Editor buttons
        const confirmEditBtn = document.getElementById('confirm-edit-btn');
        const cancelEditBtn = document.getElementById('cancel-edit-btn');
        const resetEditBtn = document.getElementById('reset-edit-btn');

        if (confirmEditBtn) {
            confirmEditBtn.addEventListener('click', () => this.confirmPhotoEdit());
        }

        if (cancelEditBtn) {
            cancelEditBtn.addEventListener('click', () => this.closePhotoEditor());
        }

        if (resetEditBtn) {
            resetEditBtn.addEventListener('click', () => this.resetEditorSettings());
        }

        // Crop tool
        const cropBtn = document.getElementById('crop-tool-btn');
        if (cropBtn) {
            cropBtn.addEventListener('click', () => this.toggleCropTool());
        }

        // Fase 3: Rotation and flip tools
        const rotateLeftBtn = document.getElementById('rotate-left-btn');
        const rotateRightBtn = document.getElementById('rotate-right-btn');
        const flipHBtn = document.getElementById('flip-h-btn');
        const flipVBtn = document.getElementById('flip-v-btn');

        if (rotateLeftBtn) {
            rotateLeftBtn.addEventListener('click', () => this.rotateImage('left'));
        }
        if (rotateRightBtn) {
            rotateRightBtn.addEventListener('click', () => this.rotateImage('right'));
        }
        if (flipHBtn) {
            flipHBtn.addEventListener('click', () => this.flipHorizontal());
        }
        if (flipVBtn) {
            flipVBtn.addEventListener('click', () => this.flipVertical());
        }
    }

    /**
     * Open photo editor for a specific file
     */
    openPhotoEditor(file, index) {
        this.editingPhoto = { file, index, originalFile: file };
        this.resetEditorSettings();
        
        const modal = document.getElementById('photo-editor-modal');
        const preview = document.getElementById('editor-preview-image');
        
        if (!modal || !preview) return;
        
        // Store original file for EXIF preservation
        // Check if we already have the original stored
        const originalKey = `index_${index}`;
        if (!this.originalFilesWithEXIF.has(originalKey)) {
            this.originalFilesWithEXIF.set(originalKey, file);
        } else {
            this.editingPhoto.originalFile = this.originalFilesWithEXIF.get(originalKey);
        }
        
        // Load image into preview
        const reader = new FileReader();
        reader.onload = (e) => {
            preview.src = e.target.result;
            this.editingPhoto.originalSrc = e.target.result;
        };
        reader.readAsDataURL(file);
        
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    closePhotoEditor() {
        const modal = document.getElementById('photo-editor-modal');
        if (modal) {
            modal.classList.remove('show');
            document.body.style.overflow = 'auto';
        }
        this.editingPhoto = null;
    }

    resetEditorSettings() {
        this.editSettings = {
            brightness: 100,
            contrast: 100,
            saturation: 100,
            filter: 'none',
            cropData: null,
            rotation: 0,
            flipH: false,
            flipV: false
        };

        // Reset sliders
        const brightnessSlider = document.getElementById('brightness-slider');
        const contrastSlider = document.getElementById('contrast-slider');
        const saturationSlider = document.getElementById('saturation-slider');

        if (brightnessSlider) {
            brightnessSlider.value = 100;
            document.getElementById('brightness-value').textContent = '100%';
        }
        if (contrastSlider) {
            contrastSlider.value = 100;
            document.getElementById('contrast-value').textContent = '100%';
        }
        if (saturationSlider) {
            saturationSlider.value = 100;
            document.getElementById('saturation-value').textContent = '100%';
        }

        // Reset filter selection
        document.querySelectorAll('.filter-option').forEach(b => b.classList.remove('active'));
        const noneFilter = document.querySelector('.filter-option[data-filter="none"]');
        if (noneFilter) noneFilter.classList.add('active');

        // Reset transform buttons
        document.querySelectorAll('.editor-tool-btn').forEach(b => b.classList.remove('active'));

        this.updatePreviewFilters();
    }

    // ==========================================
    // FASE 3: ADVANCED EDITING (ROTATE, FLIP)
    // ==========================================

    /**
     * Rotate image by 90 degrees
     * @param {string} direction - 'left' or 'right'
     */
    rotateImage(direction) {
        if (direction === 'left') {
            this.editSettings.rotation = (this.editSettings.rotation - 90) % 360;
        } else {
            this.editSettings.rotation = (this.editSettings.rotation + 90) % 360;
        }
        this.updatePreviewTransform();
    }

    /**
     * Flip image horizontally
     */
    flipHorizontal() {
        this.editSettings.flipH = !this.editSettings.flipH;
        this.updatePreviewTransform();
        
        const btn = document.getElementById('flip-h-btn');
        if (btn) btn.classList.toggle('active', this.editSettings.flipH);
    }

    /**
     * Flip image vertically
     */
    flipVertical() {
        this.editSettings.flipV = !this.editSettings.flipV;
        this.updatePreviewTransform();
        
        const btn = document.getElementById('flip-v-btn');
        if (btn) btn.classList.toggle('active', this.editSettings.flipV);
    }

    /**
     * Update preview with rotation and flip transformations
     */
    updatePreviewTransform() {
        const preview = document.getElementById('editor-preview-image');
        if (!preview) return;

        const { rotation, flipH, flipV } = this.editSettings;
        
        let transform = `rotate(${rotation}deg)`;
        if (flipH) transform += ' scaleX(-1)';
        if (flipV) transform += ' scaleY(-1)';
        
        preview.style.transform = transform;
    }

    /**
     * Apply a predefined filter
     */
    applyFilter(filterName) {
        this.editSettings.filter = filterName;
        this.updatePreviewFilters();
    }

    /**
     * Update preview image with current filters
     */
    updatePreviewFilters() {
        const preview = document.getElementById('editor-preview-image');
        if (!preview) return;

        const { brightness, contrast, saturation, filter } = this.editSettings;
        
        // Base adjustments
        let filterString = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
        
        // Add predefined filter effects
        switch (filter) {
            case 'warm':
                filterString += ' sepia(20%) saturate(120%)';
                break;
            case 'cold':
                filterString += ' saturate(80%) hue-rotate(10deg)';
                break;
            case 'vintage':
                filterString += ' sepia(40%) contrast(90%) brightness(110%)';
                break;
            case 'bw':
                filterString += ' grayscale(100%)';
                break;
            case 'vivid':
                filterString += ' saturate(150%) contrast(110%)';
                break;
        }
        
        preview.style.filter = filterString;
    }

    /**
     * Toggle crop tool
     */
    toggleCropTool() {
        const cropOverlay = document.getElementById('crop-overlay');
        const cropBtn = document.getElementById('crop-tool-btn');
        
        if (cropOverlay) {
            const isActive = cropOverlay.classList.toggle('active');
            if (cropBtn) cropBtn.classList.toggle('active', isActive);
            
            if (isActive) {
                this.initCropTool();
            }
        }
    }

    initCropTool() {
        const preview = document.getElementById('editor-preview-image');
        const cropOverlay = document.getElementById('crop-overlay');
        
        if (!preview || !cropOverlay) return;
        
        // Set crop overlay size to match image
        const rect = preview.getBoundingClientRect();
        cropOverlay.style.width = `${rect.width}px`;
        cropOverlay.style.height = `${rect.height}px`;
        
        // Initialize crop handles
        this.setupCropHandles();
    }

    setupCropHandles() {
        // Simple crop implementation - can be enhanced later
        const cropBox = document.getElementById('crop-box');
        if (!cropBox) return;

        let isDragging = false;
        let startX, startY;

        cropBox.addEventListener('mousedown', (e) => {
            isDragging = true;
            startX = e.clientX - cropBox.offsetLeft;
            startY = e.clientY - cropBox.offsetTop;
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            const parent = cropBox.parentElement;
            const maxX = parent.offsetWidth - cropBox.offsetWidth;
            const maxY = parent.offsetHeight - cropBox.offsetHeight;
            
            let newX = e.clientX - startX;
            let newY = e.clientY - startY;
            
            newX = Math.max(0, Math.min(newX, maxX));
            newY = Math.max(0, Math.min(newY, maxY));
            
            cropBox.style.left = `${newX}px`;
            cropBox.style.top = `${newY}px`;
        });

        document.addEventListener('mouseup', () => {
            isDragging = false;
        });
    }

    /**
     * Apply edits and save the photo
     */
    async confirmPhotoEdit() {
        if (!this.editingPhoto) return;
        
        const preview = document.getElementById('editor-preview-image');
        if (!preview) return;
        
        uiManager.showToast('Aplicando cambios...', 'info');
        
        try {
            // IMPORTANT: Get original file to preserve EXIF data
            const originalFile = this.editingPhoto.originalFile || this.editingPhoto.file;
            const originalIndex = this.editingPhoto.index;
            
            // Create canvas with edited image
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const img = new Image();
            
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
                img.src = this.editingPhoto.originalSrc;
            });
            
            const { rotation, flipH, flipV } = this.editSettings;
            
            // Adjust canvas size for rotation
            const isRotated90 = Math.abs(rotation) === 90 || Math.abs(rotation) === 270;
            canvas.width = isRotated90 ? img.height : img.width;
            canvas.height = isRotated90 ? img.width : img.height;
            
            // Apply transformations
            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((rotation * Math.PI) / 180);
            if (flipH) ctx.scale(-1, 1);
            if (flipV) ctx.scale(1, -1);
            
            // Apply filters using canvas
            ctx.filter = preview.style.filter || 'none';
            ctx.drawImage(img, -img.width / 2, -img.height / 2);
            ctx.restore();
            
            // Convert to blob
            const blob = await new Promise(resolve => {
                canvas.toBlob(resolve, 'image/jpeg', 0.9);
            });
            
            // Create new file (this will lose EXIF, but we'll preserve it)
            const editedFile = new File([blob], originalFile.name, {
                type: 'image/jpeg',
                lastModified: Date.now()
            });
            
            // IMPORTANT: Store original file for EXIF extraction later
            // The edited file will be used for display, but original for EXIF
            const originalKey = `index_${originalIndex}`;
            this.originalFilesWithEXIF.set(originalKey, originalFile);
            console.log(`💾 Stored original file for index ${originalIndex} to preserve EXIF`);
            
            // Replace in pending files
            if (this.pendingFiles[originalIndex]) {
                this.pendingFiles[originalIndex] = editedFile;
            }
            
            // Update preview in confirmation modal
            const previewItems = document.querySelectorAll('.upload-preview-item img');
            if (previewItems[originalIndex]) {
                previewItems[originalIndex].src = URL.createObjectURL(editedFile);
            }
            
            this.closePhotoEditor();
            uiManager.showToast('Cambios aplicados', 'success');
            
        } catch (error) {
            console.error('Error applying edits:', error);
            uiManager.showToast('Error al aplicar cambios', 'error');
        }
    }

    /**
     * Setup photo source selection modal (Instagram-style)
     */
    setupPhotoSourceModal() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.initPhotoSourceModal());
        } else {
            this.initPhotoSourceModal();
        }
    }

    initPhotoSourceModal() {
        const modal = document.getElementById('photo-source-modal');
        const cameraBtn = document.getElementById('source-camera-btn');
        const galleryBtn = document.getElementById('source-gallery-btn');
        const cancelBtn = document.getElementById('cancel-source-btn');
        const photoInput = document.getElementById('photo-input');
        const cameraInput = document.getElementById('camera-input');

        if (!modal) {
            console.warn('Photo source modal not found');
            return;
        }

        if (cameraBtn) {
            cameraBtn.addEventListener('click', () => {
                this.closePhotoSourceModal();
                if (cameraInput) cameraInput.click();
            });
        } else {
            console.warn('Camera button not found');
        }

        if (galleryBtn) {
            galleryBtn.addEventListener('click', () => {
                this.closePhotoSourceModal();
                if (photoInput) photoInput.click();
            });
        } else {
            console.warn('Gallery button not found');
        }

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                this.closePhotoSourceModal();
            });
        }

        // Handle camera input
        if (cameraInput) {
            cameraInput.addEventListener('change', (e) => this.handlePhotoUpload(e));
        }

        // Close modal when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closePhotoSourceModal();
            }
        });
    }

    /**
     * Show photo source selection modal
     */
    showPhotoSourceModal() {
        const modal = document.getElementById('photo-source-modal');
        if (modal) {
            modal.classList.add('show');
            document.body.style.overflow = 'hidden';
            console.log('Photo source modal shown');
        } else {
            console.error('Photo source modal not found!');
            // Fallback: open gallery directly
            const photoInput = document.getElementById('photo-input');
            if (photoInput) {
                photoInput.click();
            }
        }
    }

    /**
     * Close photo source selection modal
     */
    closePhotoSourceModal() {
        const modal = document.getElementById('photo-source-modal');
        if (modal) {
            modal.classList.remove('show');
            document.body.style.overflow = 'auto';
        }
    }

    /**
     * Compress image to reduce file size
     * @param {File} file - Original image file
     * @param {number} maxWidth - Maximum width (default: 1920)
     * @param {number} maxHeight - Maximum height (default: 1920)
     * @param {number} quality - JPEG quality 0-1 (default: 0.85)
     * @returns {Promise<File>} Compressed file
     */
    async compressImage(file, maxWidth = 1920, maxHeight = 1920, quality = 0.85) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    // Calculate new dimensions
                    let width = img.width;
                    let height = img.height;

                    if (width > maxWidth || height > maxHeight) {
                        if (width > height) {
                            height = (height * maxWidth) / width;
                            width = maxWidth;
                        } else {
                            width = (width * maxHeight) / height;
                            height = maxHeight;
                        }
                    }

                    // Create canvas and compress
                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    canvas.toBlob(
                        (blob) => {
                            if (blob) {
                                const compressedFile = new File([blob], file.name, {
                                    type: 'image/jpeg',
                                    lastModified: Date.now()
                                });
                                resolve(compressedFile);
                            } else {
                                reject(new Error('Compression failed'));
                            }
                        },
                        'image/jpeg',
                        quality
                    );
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    /**
     * Show upload progress modal
     */
    showUploadProgressModal(total) {
        this.uploadProgress.total = total;
        this.uploadProgress.current = 0;
        this.uploadProgress.isActive = true;

        const modal = document.getElementById('upload-progress-modal');
        const progressFill = document.getElementById('upload-progress-fill');
        const progressText = document.getElementById('upload-progress-text');
        const progressCurrent = document.getElementById('upload-progress-current');
        const progressTotal = document.getElementById('upload-progress-total');
        const progressPhotos = document.getElementById('upload-progress-photos');

        if (modal) {
            modal.classList.add('show');
            document.body.style.overflow = 'hidden';
        }

        if (progressTotal) progressTotal.textContent = total;
        if (progressCurrent) progressCurrent.textContent = '0';
        if (progressFill) progressFill.style.width = '0%';
        if (progressText) progressText.textContent = 'Preparando...';
        if (progressPhotos) progressPhotos.innerHTML = '';
        
        // Hide errors container
        const errorsContainer = document.getElementById('upload-errors-container');
        if (errorsContainer) {
            errorsContainer.style.display = 'none';
        }
    }
    
    /**
     * Show upload errors in the progress modal
     * @param {Array} errors - Array of error objects
     */
    showUploadErrors(errors) {
        const errorsContainer = document.getElementById('upload-errors-container');
        const errorsList = document.getElementById('upload-errors-list');
        const retryBtn = document.getElementById('retry-failed-uploads-btn');
        
        if (!errorsContainer || !errorsList) return;
        
        errorsContainer.style.display = 'block';
        errorsList.innerHTML = '';
        
        errors.forEach((error, index) => {
            const errorItem = document.createElement('div');
            errorItem.className = 'upload-error-item';
            errorItem.innerHTML = `
                <span class="error-file-name">${error.fileName}</span>
                <span class="error-message">${error.error}</span>
            `;
            errorsList.appendChild(errorItem);
        });
        
        // Show retry button if there are failed uploads with files
        if (retryBtn && this.failedUploads.some(e => e.file)) {
            retryBtn.style.display = 'flex';
            retryBtn.onclick = () => this.retryFailedUploads();
        }
    }
    
    /**
     * Retry failed uploads
     */
    async retryFailedUploads() {
        if (this.failedUploads.length === 0) return;
        
        const filesToRetry = this.failedUploads
            .filter(e => e.file)
            .map(e => e.file);
        
        if (filesToRetry.length === 0) {
            uiManager.showToast('No hay archivos disponibles para reintentar', 'warning');
            return;
        }
        
        console.log(`🔄 Reintentando ${filesToRetry.length} subidas fallidas...`);
        uiManager.showToast(`Reintentando ${filesToRetry.length} foto${filesToRetry.length > 1 ? 's' : ''}...`, 'info');
        
        // Clear failed uploads
        this.failedUploads = [];
        
        // Hide errors container
        const errorsContainer = document.getElementById('upload-errors-container');
        if (errorsContainer) {
            errorsContainer.style.display = 'none';
        }
        
        // Retry uploads
        this.showUploadProgressModal(filesToRetry.length);
        await this.processFiles(filesToRetry);
        
        setTimeout(() => {
            this.closeUploadProgressModal();
        }, 500);
    }

    /**
     * Update upload progress
     */
    updateUploadProgress(current, total, fileName = '') {
        this.uploadProgress.current = current;
        this.uploadProgress.total = total;

        const progressFill = document.getElementById('upload-progress-fill');
        const progressText = document.getElementById('upload-progress-text');
        const progressCurrent = document.getElementById('upload-progress-current');
        const progressPhotos = document.getElementById('upload-progress-photos');

        const percentage = total > 0 ? Math.round((current / total) * 100) : 0;

        if (progressFill) progressFill.style.width = `${percentage}%`;
        if (progressCurrent) progressCurrent.textContent = current;
        if (progressText) {
            progressText.textContent = `Subiendo... ${percentage}%`;
        }

        // Show current photo being uploaded
        if (progressPhotos && fileName) {
            const photoItem = document.createElement('div');
            photoItem.className = 'upload-progress-photo-item';
            photoItem.textContent = `📷 ${fileName}`;
            progressPhotos.appendChild(photoItem);
            // Keep only last 5 items
            while (progressPhotos.children.length > 5) {
                progressPhotos.removeChild(progressPhotos.firstChild);
            }
        }
    }

    /**
     * Close upload progress modal
     */
    closeUploadProgressModal() {
        const modal = document.getElementById('upload-progress-modal');
        if (modal) {
            modal.classList.remove('show');
            document.body.style.overflow = 'auto';
        }
        this.uploadProgress.isActive = false;
    }

    handlePhotoUpload(event) {
        const files = Array.from(event.target.files);
        if (files.length === 0) return;
        
        // Show confirmation modal
        this.showUploadConfirmationModal(files);
        
        // Reset input
        event.target.value = '';
    }

    showUploadConfirmationModal(files) {
        this.pendingFiles = Array.from(files);
        this.selectedPhotos.clear(); // Reset selection
        
        const modal = document.getElementById('upload-confirm-modal');
        const count = document.getElementById('upload-count');
        const preview = document.getElementById('upload-preview');
        
        if (!modal || !preview) return;
        
        count.textContent = `${files.length} foto${files.length !== 1 ? 's' : ''} seleccionada${files.length !== 1 ? 's' : ''}`;
        preview.innerHTML = '';
        
        // Reset selection UI
        const selectionCount = document.getElementById('selection-count');
        const deleteBtn = document.getElementById('delete-selected-photos-btn');
        if (selectionCount) selectionCount.style.display = 'none';
        if (deleteBtn) deleteBtn.style.display = 'none';
        
        // Show preview of first 10 photos with edit buttons and selection checkboxes
        const previewFiles = this.pendingFiles.slice(0, 10);
        
        previewFiles.forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const item = document.createElement('div');
                item.className = 'upload-preview-item';
                item.innerHTML = `
                    <img src="${e.target.result}" alt="Preview">
                    <div class="photo-select-checkbox" data-index="${index}"></div>
                    <button class="preview-edit-btn" data-index="${index}" title="Editar foto">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                `;
                
                // Selection checkbox handler
                const checkbox = item.querySelector('.photo-select-checkbox');
                checkbox.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.togglePhotoSelection(index);
                });
                
                // Edit button handler
                const editBtn = item.querySelector('.preview-edit-btn');
                editBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.openPhotoEditor(this.pendingFiles[index], index);
                });
                
                preview.appendChild(item);
            };
            reader.readAsDataURL(file);
        });
        
        if (files.length > 10) {
            const more = document.createElement('div');
            more.className = 'upload-preview-item more-indicator';
            more.textContent = `+${files.length - 10} más`;
            preview.appendChild(more);
        }
        
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    closeUploadConfirmationModal() {
        const modal = document.getElementById('upload-confirm-modal');
        if (modal) {
            modal.classList.remove('show');
            document.body.style.overflow = 'auto';
        }
        this.pendingFiles = [];
    }

    async processPhotoUpload() {
        // FIX: Filter to only process selected photos if any are selected
        // If no photos are selected, process all (backward compatibility)
        let filesToProcess;
        if (this.selectedPhotos.size > 0 && this.selectedPhotos.size < this.pendingFiles.length) {
            // Only process selected photos
            filesToProcess = Array.from(this.selectedPhotos)
                .sort((a, b) => a - b) // Sort indices ascending
                .map(index => this.pendingFiles[index])
                .filter(file => file !== undefined); // Safety check
            console.log(`📸 Processing ${filesToProcess.length} selected photos out of ${this.pendingFiles.length}`);
        } else {
            // Process all photos (either all selected or none selected)
            filesToProcess = this.pendingFiles;
        }
        
        this.closeUploadConfirmationModal();
        
        if (filesToProcess.length === 0) {
            uiManager.showToast('No hay fotos seleccionadas para subir', 'info');
            return;
        }
        
        // Show progress modal
        this.showUploadProgressModal(filesToProcess.length);
        
        await this.processFiles(filesToProcess);
        
        // Close progress modal after a short delay
        setTimeout(() => {
            this.closeUploadProgressModal();
        }, 500);
    }

    async processFiles(files) {
        let processedCount = 0;
        let gpsCount = 0;
        let uploadedToCloud = 0;
        const errors = []; // Track errors for better reporting
        this.failedUploads = []; // Reset failed uploads for this batch
        
        this.photosWithoutGPSQueue = [];
        
        // Check if we have a REAL session for cloud upload (dev mode can read but not write)
        const hasSession = await supabaseSync.hasRealSession();
        
        if (!hasSession) {
            console.log('📱 Modo offline: Las fotos se guardarán localmente (sin subir a la nube)');
            console.log('   Para subir a la nube, haz login con Google o Magic Link');
        }
        
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            try {
                // Update progress
                this.updateUploadProgress(i, files.length, file.name);
                
                // IMPORTANT: Extract EXIF data BEFORE compression/editing
                // because compression/editing removes EXIF metadata
                console.log(`🔍 Processing file ${i + 1}/${files.length}: ${file.name}`);
                
                // Check if we have the original file stored (for edited photos)
                const originalKey = `index_${i}`;
                const originalFile = this.originalFilesWithEXIF.get(originalKey);
                
                // Extract EXIF from original file if available (preserves GPS data)
                // Use original file for EXIF, processed file for display
                const photoData = await this.extractPhotoData(file, originalFile || file);
                
                // Store original file for later use (preserves EXIF)
                if (!this.originalFilesWithEXIF.has(photoData.id)) {
                    this.originalFilesWithEXIF.set(photoData.id, originalFile || file);
                }
                
                // Compress image AFTER extracting EXIF
                let fileToProcess = file;
                if (file.size > 500000) { // Only compress if > 500KB
                    try {
                        fileToProcess = await this.compressImage(file);
                        console.log(`   Compressed: ${(file.size / 1024).toFixed(0)}KB → ${(fileToProcess.size / 1024).toFixed(0)}KB`);
                    } catch (compressionError) {
                        console.warn('   Compression failed, using original:', compressionError);
                        fileToProcess = file;
                    }
                }
                
                if (photoData.lat && photoData.lon) {
                    // Photo has GPS, process immediately
                    gpsCount++;
                    console.log(`   ✅ GPS coordinates: ${photoData.lat.toFixed(6)}, ${photoData.lon.toFixed(6)}`);
                    
                    if (hasSession) {
                        // Upload to Supabase
                        const cloudPhoto = await supabaseSync.uploadPhotoToSupabase(fileToProcess, photoData);
                        if (cloudPhoto) {
                            dataManager.addPhoto(cloudPhoto);
                            mapManager.addPhotoToMap(cloudPhoto);
                            uploadedToCloud++;
                        } else {
                            // Fallback to local storage
                            this.addPhotoLocally(photoData, fileToProcess);
                        }
                    } else {
                        // No session, save locally only
                        this.addPhotoLocally(photoData, fileToProcess);
                    }
                    
                    // Get location name asynchronously
                    this.getLocationName(photoData.lat, photoData.lon, photoData);
                } else {
                    // No GPS, queue for manual location selection
                    console.log(`   ⚠️ No GPS data - queuing for manual location selection`);
                    photoData.file = fileToProcess; // Keep file reference for later upload
                    this.photosWithoutGPSQueue.push(photoData);
                }
                
                processedCount++;
                
            } catch (error) {
                console.error(`❌ Error processing file ${file.name}:`, error);
                const errorInfo = {
                    fileName: file.name,
                    file: file,
                    error: error.message || 'Error desconocido',
                    photoData: null // Will be set if we got that far
                };
                errors.push(errorInfo);
                this.failedUploads.push(errorInfo);
                // NO incrementar processedCount si falla
            }
        }
        
        // Show errors if any
        if (this.failedUploads.length > 0) {
            this.showUploadErrors(this.failedUploads);
        }
        
        // Final progress update
        this.updateUploadProgress(files.length, files.length, 'Completado');
        
        // Build comprehensive message
        let message = `✅ ${processedCount} de ${files.length} fotos procesadas`;
        if (gpsCount > 0) {
            message += `. ${gpsCount} con GPS`;
        }
        if (hasSession && uploadedToCloud > 0) {
            message += `. ${uploadedToCloud} subidas a la nube`;
        } else if (!hasSession && processedCount > 0) {
            message += '. Guardadas localmente';
        }
        
        // Show errors if any
        if (errors.length > 0) {
            message += `. ⚠️ ${errors.length} error${errors.length > 1 ? 'es' : ''}`;
            console.warn('Errores durante el procesamiento:', errors);
            
            // Show detailed error message after success message
            setTimeout(() => {
                const errorDetails = errors.slice(0, 3).map(e => e.fileName).join(', ');
                const more = errors.length > 3 ? ` y ${errors.length - 3} más` : '';
                uiManager.showToast(`Error en: ${errorDetails}${more}`, 'error');
            }, 2500);
        }
        
        uiManager.showToast(message, errors.length > 0 ? 'warning' : 'success');
        
        // Show info message if not logged in
        if (!hasSession && processedCount > 0) {
            setTimeout(() => {
                uiManager.showToast('💡 Inicia sesión para sincronizar tus fotos en la nube', 'info');
            }, errors.length > 0 ? 5000 : 2000);
        }
        
        if (this.photosWithoutGPSQueue.length > 0) {
            uiManager.showToast(`${this.photosWithoutGPSQueue.length} fotos sin GPS. Selecciona su ubicación.`, 'info');
            this.showNextCitySelectionModal();
        } else {
            dataManager.savePhotosToLocalStorage();
        }
    }

    /**
     * Extract photo data including EXIF
     * @param {File} file - Image file
     * @param {File} originalFile - Original file with EXIF (if file was processed)
     * @returns {Promise<Object>} Photo data object
     */
    extractPhotoData(file, originalFile = null) {
        return new Promise((resolve, reject) => {
            // Use original file for EXIF extraction if available (preserves metadata)
            const fileForEXIF = originalFile || file;
            
            EXIF.getData(fileForEXIF, function() {
                try {
                    const lat = EXIF.getTag(this, "GPSLatitude");
                    const lon = EXIF.getTag(this, "GPSLongitude");
                    const latRef = EXIF.getTag(this, "GPSLatitudeRef");
                    const lonRef = EXIF.getTag(this, "GPSLongitudeRef");
                    const dateTime = EXIF.getTag(this, "DateTimeOriginal");
                    
                    // Use processed file for display URL (compressed/edited version)
                    const url = URL.createObjectURL(file);
                    
                    const photo = {
                        id: Date.now() + Math.random(),
                        url: url,
                        date: dateTime ? formatExifDate(dateTime) : new Date().toISOString().split('T')[0],
                        noteTitle: '',
                        noteDescription: '',
                        hasImage: true,
                        lat: null,
                        lon: null
                    };
                    
                    // Debug logging
                    console.log('📸 Extracting EXIF data from:', file.name);
                    console.log('   GPS Latitude:', lat, latRef);
                    console.log('   GPS Longitude:', lon, lonRef);
                    console.log('   DateTime:', dateTime);
                    
                    if (lat && lon && latRef && lonRef) {
                        photo.lat = convertDMSToDD(lat, latRef);
                        photo.lon = convertDMSToDD(lon, lonRef);
                        console.log('   ✅ GPS found:', photo.lat, photo.lon);
                    } else {
                        console.log('   ⚠️ No GPS data found in EXIF');
                    }
                    
                    resolve(photo);
                } catch (error) {
                    console.error('Error extracting EXIF data:', error);
                    // Return photo without GPS if EXIF extraction fails
                    resolve({
                        id: Date.now() + Math.random(),
                        url: URL.createObjectURL(file),
                        date: new Date().toISOString().split('T')[0],
                        noteTitle: '',
                        noteDescription: '',
                        hasImage: true,
                        lat: null,
                        lon: null
                    });
                }
            });
        });
    }

    /**
     * Add photo to local storage only (no cloud)
     * @param {Object} photoData - Photo data
     * @param {File} file - Original file for later sync (optional)
     */
    addPhotoLocally(photoData, file = null) {
        const photo = {
            ...photoData,
            id: photoData.id || Date.now() + Math.random(),
            needsSync: true, // Mark for automatic sync when connection returns
            localFile: file ? {
                name: file.name,
                type: file.type,
                size: file.size,
                lastModified: file.lastModified
            } : null
        };
        dataManager.addPhoto(photo);
        mapManager.addPhotoToMap(photo);
        
        // Store file reference for later sync if available
        if (file) {
            const fileKey = `pending_sync_${photo.id}`;
            // Store file in IndexedDB or keep reference
            // For now, we'll try to sync immediately when connection is available
            this.scheduleSyncWhenOnline(photo, file);
        }
    }
    
    /**
     * Schedule photo sync when connection becomes available
     * @param {Object} photo - Photo data
     * @param {File} file - Original file
     */
    scheduleSyncWhenOnline(photo, file) {
        // Check if online now
        if (navigator.onLine) {
            // Try to sync immediately
            this.syncPendingPhoto(photo, file).catch(err => {
                console.warn('Immediate sync failed, will retry when online:', err);
            });
        }
        
        // Listen for online event
        const onlineHandler = async () => {
            console.log('🌐 Connection restored, syncing pending photos...');
            await this.syncPendingPhoto(photo, file);
            window.removeEventListener('online', onlineHandler);
        };
        
        window.addEventListener('online', onlineHandler);
    }
    
    /**
     * Sync a pending photo to cloud
     * @param {Object} photo - Photo data
     * @param {File} file - Original file
     */
    async syncPendingPhoto(photo, file) {
        try {
            const hasSession = await supabaseSync.hasRealSession();
            if (!hasSession) {
                console.log('No session available for sync');
                return;
            }
            
            // Check if already synced
            if (photo.dbId) {
                console.log(`Photo ${photo.id} already synced`);
                return;
            }
            
            console.log(`🔄 Syncing photo ${photo.id} to cloud...`);
            const cloudPhoto = await supabaseSync.uploadPhotoToSupabase(file, photo);
            
            if (cloudPhoto && cloudPhoto.dbId) {
                // Update local photo with cloud data
                photo.dbId = cloudPhoto.dbId;
                photo.storagePath = cloudPhoto.storagePath;
                photo.url = cloudPhoto.url; // Use cloud URL
                photo.needsSync = false;
                
                // Update in data manager
                dataManager.savePhotosToLocalStorage();
                uiManager.showToast('Foto sincronizada con la nube', 'success');
                console.log(`✅ Photo ${photo.id} synced successfully`);
            }
        } catch (error) {
            console.error('Error syncing photo:', error);
            // Will retry on next online event
        }
    }

    /**
     * Get location name from coordinates
     */
    async getLocationName(lat, lon, photo) {
        try {
            console.log(`🌍 Getting location name for: ${lat}, ${lon}`);
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10`,
                { headers: { 'Accept-Language': 'es' } }
            );
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('   Geocoding response:', data);
            
            if (data && data.address) {
                const city = data.address.city || data.address.town || data.address.village || data.address.municipality;
                const country = data.address.country;
                
                if (city && country) {
                    photo.location = `${city}, ${country}`;
                    photo.city = photo.location;
                    photo.country = country;
                    photo.countryCode = data.address.country_code?.toUpperCase();
                    
                    console.log(`   ✅ Location found: ${photo.location}`);
                    
                    // Update in data manager
                    dataManager.savePhotosToLocalStorage();
                } else {
                    console.warn('   ⚠️ City or country not found in geocoding response');
                }
            } else {
                console.warn('   ⚠️ No address data in geocoding response');
            }
        } catch (error) {
            console.error('❌ Error getting location name:', error);
        }
    }

    showNextCitySelectionModal() {
        if (this.photosWithoutGPSQueue.length === 0) {
            if (dataManager.photos.length > 0) {
                uiManager.showToast('Todas las fotos han sido procesadas', 'success');
                dataManager.savePhotosToLocalStorage();
            }
            return;
        }
        
        this.currentPhotoWithoutGPS = this.photosWithoutGPSQueue[0];
        this.selectedCity = null;
        
        const modal = document.getElementById('city-select-modal');
        const image = document.getElementById('city-select-image');
        const progress = document.getElementById('city-select-progress');
        const input = document.getElementById('city-search-input');
        const confirmBtn = document.getElementById('confirm-city-btn');
        const suggestions = document.getElementById('city-suggestions');
        
        if (!modal) return;

        image.src = this.currentPhotoWithoutGPS.url;
        progress.textContent = `Foto ${dataManager.photos.length + 1} sin ubicación (${this.photosWithoutGPSQueue.length} pendientes)`;
        
        input.value = '';
        confirmBtn.disabled = true;
        suggestions.classList.remove('show');
        suggestions.innerHTML = '';
        
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
        
        setTimeout(() => input.focus(), 100);
    }

    closeCitySelectionModal() {
        const modal = document.getElementById('city-select-modal');
        if (modal) {
            modal.classList.remove('show');
            document.body.style.overflow = 'auto';
        }
    }

    /**
     * Search for cities based on input
     * @param {string} query - Search query
     */
    async searchCities(query) {
        if (query.length < 2) {
            const suggestions = document.getElementById('city-suggestions');
            if (suggestions) {
                suggestions.classList.remove('show');
                suggestions.innerHTML = '';
            }
            return;
        }

        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`,
                { headers: { 'Accept-Language': 'es' } }
            );
            const data = await response.json();
            
            const suggestions = document.getElementById('city-suggestions');
            if (!suggestions) return;
            
            suggestions.innerHTML = '';
            
            if (data.length > 0) {
                data.forEach(place => {
                    const item = document.createElement('div');
                    item.className = 'city-suggestion-item';
                    item.textContent = place.display_name;
                    item.onclick = () => this.selectCity(place);
                    suggestions.appendChild(item);
                });
                suggestions.classList.add('show');
            } else {
                suggestions.classList.remove('show');
            }
        } catch (error) {
            console.error('Error searching cities:', error);
        }
    }

    /**
     * Select a city from suggestions
     * @param {Object} place - Place data from Nominatim
     */
    selectCity(place) {
        this.selectedCity = {
            lat: parseFloat(place.lat),
            lon: parseFloat(place.lon),
            name: place.display_name.split(',')[0],
            fullName: place.display_name,
            country: place.address?.country || '',
            countryCode: place.address?.country_code?.toUpperCase() || ''
        };
        
        const input = document.getElementById('city-search-input');
        const confirmBtn = document.getElementById('confirm-city-btn');
        const suggestions = document.getElementById('city-suggestions');
        
        if (input) input.value = this.selectedCity.fullName;
        if (confirmBtn) confirmBtn.disabled = false;
        if (suggestions) {
            suggestions.classList.remove('show');
            suggestions.innerHTML = '';
        }
    }

    /**
     * Confirm city selection and process the photo
     */
    async confirmCitySelection() {
        if (!this.selectedCity || !this.currentPhotoWithoutGPS) return;
        
        const photo = this.currentPhotoWithoutGPS;
        photo.lat = this.selectedCity.lat;
        photo.lon = this.selectedCity.lon;
        photo.location = `${this.selectedCity.name}, ${this.selectedCity.country}`;
        photo.city = photo.location;
        photo.country = this.selectedCity.country;
        photo.countryCode = this.selectedCity.countryCode;
        
        // Check if we should upload to cloud (need real session, not just dev mode)
        const hasRealSession = await supabaseSync.hasRealSession();
        
        if (hasRealSession && photo.file) {
            // Upload to Supabase
            const cloudPhoto = await supabaseSync.uploadPhotoToSupabase(photo.file, photo);
            if (cloudPhoto) {
                dataManager.addPhoto(cloudPhoto);
                mapManager.addPhotoToMap(cloudPhoto);
            } else {
                this.addPhotoLocally(photo, photo.file);
            }
        } else {
            this.addPhotoLocally(photo, photo.file || null);
        }
        
        // Remove from queue and process next
        this.photosWithoutGPSQueue.shift();
        this.closeCitySelectionModal();
        
        // Small delay before showing next modal
        setTimeout(() => this.showNextCitySelectionModal(), 300);
    }

    /**
     * Skip current photo without location
     */
    skipCurrentPhoto() {
        if (this.currentPhotoWithoutGPS) {
            // Add with default/null location
            const file = this.currentPhotoWithoutGPS.file || null;
            this.addPhotoLocally(this.currentPhotoWithoutGPS, file);
        }
        
        this.photosWithoutGPSQueue.shift();
        this.closeCitySelectionModal();
        setTimeout(() => this.showNextCitySelectionModal(), 300);
    }
}

/**
 * Format EXIF date to ISO format
 * @param {string} exifDate - EXIF date format "YYYY:MM:DD HH:MM:SS"
 * @returns {string} ISO date format "YYYY-MM-DD"
 */
function formatExifDate(exifDate) {
    if (!exifDate) return null;
    const parts = exifDate.split(' ')[0].split(':');
    if (parts.length === 3) {
        return `${parts[0]}-${parts[1]}-${parts[2]}`;
    }
    return exifDate;
}

export const uploadManager = new UploadManager();
