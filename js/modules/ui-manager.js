/**
 * UIManager
 * Handles UI interactions, modals, notifications, and photo viewer.
 */
import { UI_CONFIG } from '../config.js';
import { dataManager } from './data-manager.js';
import { mapManager } from './map-manager.js';
import { getCountryFlag } from '../utils.js';

class UIManager {
    constructor() {
        this.toastTimeout = null;
        this.currentPhotoIndex = 0;
        this.sortedPhotos = [];
        this.touchStartX = 0;
        this.touchEndX = 0;
        this.childBirthDate = null;
        this.imageCache = new Map();
        
        // Photo viewer zoom state
        this.currentZoom = 1;
        this.minZoom = 1;
        this.maxZoom = 3;
        this.lastPinchDistance = 0;
        this.isZooming = false;
        
        // Infinite scroll state
        this.timelinePhotos = [];
        this.timelineRenderedCount = 0;
        this.timelineBatchSize = 20; // Load 20 photos at a time
        this.isLoadingMore = false;
        this.scrollObserver = null;
        
        this.setupModalListeners();
        this.setupConfirmationModal();
        this.setupPhotoViewer();
        this.setupLazyLoading();
        this.setupInfiniteScroll();
        this.loadSettings();
    }

    // ==========================================
    // PERFORMANCE & LAZY LOADING
    // ==========================================

    setupLazyLoading() {
        // Use IntersectionObserver for better lazy loading control
        if ('IntersectionObserver' in window) {
            this.imageObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        const src = img.dataset.src;
                        if (src) {
                            this.loadImage(img, src);
                            observer.unobserve(img);
                        }
                    }
                });
            }, {
                rootMargin: '100px 0px', // Load images 100px before they enter viewport
                threshold: 0.01
            });
        }
    }

    loadImage(img, src) {
        // Check cache first
        if (this.imageCache.has(src)) {
            img.src = src;
            img.classList.add('loaded');
            return;
        }

        // Create a new image to preload
        const preloadImg = new Image();
        preloadImg.onload = () => {
            img.src = src;
            img.classList.add('loaded');
            this.imageCache.set(src, true);
        };
        preloadImg.onerror = () => {
            img.classList.add('error');
            console.warn('Failed to load image:', src);
        };
        preloadImg.src = src;
    }

    observeImage(img) {
        if (this.imageObserver) {
            this.imageObserver.observe(img);
        } else {
            // Fallback for browsers without IntersectionObserver
            const src = img.dataset.src;
            if (src) {
                img.src = src;
            }
        }
    }

    preloadImages(photos, count = 5) {
        // Preload first N images for faster initial render
        photos.slice(0, count).forEach(photo => {
            if (photo.url && !this.imageCache.has(photo.url)) {
                const img = new Image();
                img.onload = () => this.imageCache.set(photo.url, true);
                img.src = photo.url;
            }
        });
    }

    clearImageCache() {
        this.imageCache.clear();
    }

    // ==========================================
    // INFINITE SCROLL
    // ==========================================

    setupInfiniteScroll() {
        // Setup IntersectionObserver for infinite scroll
        if ('IntersectionObserver' in window) {
            this.scrollObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !this.isLoadingMore) {
                        this.loadMoreTimelinePhotos();
                    }
                });
            }, {
                rootMargin: '200px 0px', // Start loading 200px before reaching the bottom
                threshold: 0.1
            });
        }
    }

    loadMoreTimelinePhotos() {
        if (this.isLoadingMore) return;
        if (this.timelineRenderedCount >= this.timelinePhotos.length) return;

        this.isLoadingMore = true;
        const feed = document.getElementById('timeline-feed');
        if (!feed) {
            this.isLoadingMore = false;
            return;
        }

        // Remove loading indicator if exists
        const existingLoader = feed.querySelector('.timeline-loading');
        if (existingLoader) {
            existingLoader.remove();
        }

        // Show skeleton loaders
        this.showSkeletonLoaders(feed, 5);

        // Simulate loading delay for smooth UX (remove in production if not needed)
        setTimeout(() => {
            const nextBatch = this.timelinePhotos.slice(
                this.timelineRenderedCount,
                this.timelineRenderedCount + this.timelineBatchSize
            );

            if (nextBatch.length === 0) {
                this.isLoadingMore = false;
                return;
            }

            // Remove skeleton loaders
            const skeletons = feed.querySelectorAll('.timeline-skeleton');
            skeletons.forEach(s => s.remove());

            // Render next batch
            this.renderTimelineBatch(nextBatch, feed);

            this.timelineRenderedCount += nextBatch.length;

            // Setup observer for next batch if more photos exist
            if (this.timelineRenderedCount < this.timelinePhotos.length) {
                this.setupScrollTrigger(feed);
            } else {
                // All photos loaded
                const loadingIndicator = feed.querySelector('.timeline-loading');
                if (loadingIndicator) loadingIndicator.remove();
            }

            this.isLoadingMore = false;
        }, 300); // Small delay for smooth animation
    }

    setupScrollTrigger(feed) {
        // Create a sentinel element at the bottom for infinite scroll
        let sentinel = feed.querySelector('.scroll-sentinel');
        if (!sentinel) {
            sentinel = document.createElement('div');
            sentinel.className = 'scroll-sentinel';
            sentinel.style.height = '1px';
            sentinel.style.visibility = 'hidden';
            feed.appendChild(sentinel);
        }

        if (this.scrollObserver) {
            this.scrollObserver.observe(sentinel);
        }
    }

    showSkeletonLoaders(container, count = 5) {
        for (let i = 0; i < count; i++) {
            const skeleton = document.createElement('div');
            skeleton.className = 'timeline-skeleton';
            skeleton.innerHTML = `
                <div class="skeleton-header">
                    <div class="skeleton-line skeleton-line-short"></div>
                    <div class="skeleton-line skeleton-line-medium"></div>
                </div>
                <div class="skeleton-photo"></div>
                <div class="skeleton-footer">
                    <div class="skeleton-line skeleton-line-long"></div>
                </div>
            `;
            container.appendChild(skeleton);
        }
    }

    // ==========================================
    // SETTINGS & PERSISTENCE
    // ==========================================

    loadSettings() {
        try {
            const settings = localStorage.getItem('fran-album-settings');
            if (settings) {
                const parsed = JSON.parse(settings);
                if (parsed.childBirthDate) {
                    this.childBirthDate = new Date(parsed.childBirthDate);
                }
                if (parsed.childName) {
                    this.childName = parsed.childName;
                }
            }
        } catch (e) {
            console.warn('Error loading settings:', e);
        }
    }

    saveSettings(settings) {
        try {
            const current = JSON.parse(localStorage.getItem('fran-album-settings') || '{}');
            const updated = { ...current, ...settings };
            localStorage.setItem('fran-album-settings', JSON.stringify(updated));
            
            if (settings.childBirthDate) {
                this.childBirthDate = new Date(settings.childBirthDate);
            }
            if (settings.childName !== undefined) {
                this.childName = settings.childName;
            }
        } catch (e) {
            console.error('Error saving settings:', e);
        }
    }

    // ==========================================
    // AGE CALCULATION
    // ==========================================

    calculateAge(photoDate) {
        if (!this.childBirthDate || !photoDate) return null;
        
        const photo = this.parseDate(photoDate);
        if (!photo || isNaN(photo.getTime())) return null;
        
        const birth = this.childBirthDate;
        
        let years = photo.getFullYear() - birth.getFullYear();
        let months = photo.getMonth() - birth.getMonth();
        
        if (months < 0) {
            years--;
            months += 12;
        }
        
        if (photo.getDate() < birth.getDate()) {
            months--;
            if (months < 0) {
                years--;
                months += 12;
            }
        }
        
        if (years < 0) return null; // Photo before birth
        
        if (years === 0) {
            if (months === 0) {
                const days = Math.floor((photo - birth) / (1000 * 60 * 60 * 24));
                if (days < 7) return `${days} día${days !== 1 ? 's' : ''}`;
                const weeks = Math.floor(days / 7);
                return `${weeks} semana${weeks !== 1 ? 's' : ''}`;
            }
            return `${months} mes${months !== 1 ? 'es' : ''}`;
        }
        
        if (years === 1 && months === 0) return '1 año';
        if (months === 0) return `${years} años`;
        
        return `${years} año${years !== 1 ? 's' : ''} y ${months} mes${months !== 1 ? 'es' : ''}`;
    }

    // ==========================================
    // DATE PARSING
    // ==========================================

    parseDate(dateStr) {
        if (!dateStr) return null;
        
        try {
            const str = String(dateStr);
            
            // EXIF format: "2022:12:22 13:36:50"
            const exifMatch = str.match(/^(\d{4}):(\d{2}):(\d{2})/);
            if (exifMatch) {
                const [, year, month, day] = exifMatch;
                return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
            }
            
            // ISO or standard format
            if (str.includes('T') || str.includes('-')) {
                return new Date(str);
            }
            
            // DD/MM/YYYY format
            if (str.includes('/')) {
                const parts = str.split('/');
                return new Date(parts[2], parts[1] - 1, parts[0]);
            }
            
            return new Date(str);
        } catch (e) {
            return null;
        }
    }

    formatDate(dateStr) {
        const d = this.parseDate(dateStr);
        if (!d || isNaN(d.getTime())) return 'Fecha desconocida';
        return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    // ==========================================
    // MODAL MANAGEMENT
    // ==========================================

    setupModalListeners() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.closeModal(modal.id);
            });
        });

        document.querySelectorAll('.close-modal, .close-settings, .close-countries, .close-repository, .close-note').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) this.closeModal(modal.id);
            });
        });

        // Confirmation Modal Buttons
        const confirmCancel = document.getElementById('confirmation-cancel'); // Matches ID in index.html
        if (confirmCancel) {
            confirmCancel.addEventListener('click', () => {
                this.closeModal('confirmation-modal');
            });
        }
    }

    showConfirmationModal(title, message, onConfirm) {
        const modal = document.getElementById('confirmation-modal');
        if (!modal) return;

        const titleEl = document.getElementById('confirmation-title');
        const messageEl = document.getElementById('confirmation-message');
        const confirmBtn = document.getElementById('confirmation-confirm');

        if (titleEl) titleEl.textContent = title;
        if (messageEl) messageEl.textContent = message;

        // Clone button to remove previous listeners
        const newConfirmBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

        newConfirmBtn.addEventListener('click', () => {
            this.closeModal('confirmation-modal');
            if (typeof onConfirm === 'function') {
                onConfirm();
            }
        });

        modal.classList.add('show');
        document.body.style.overflow = 'hidden'; // Prevent scrolling
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('show');
            document.body.style.overflow = 'auto';
        }
    }

    setupConfirmationModal() {
        const modal = document.getElementById('confirmation-modal');
        const cancelBtn = document.getElementById('cancel-confirm-btn');
        
        if (!modal || !cancelBtn) return;
        
        // Close on outside click
        modal.addEventListener('click', (e) => {
             if (e.target === modal) this.closeModal('confirmation-modal');
        });
        
        cancelBtn.addEventListener('click', () => {
             this.closeModal('confirmation-modal');
        });
    }

    showConfirmationModal(title, message, onConfirm) {
        const modal = document.getElementById('confirmation-modal');
        const titleEl = document.getElementById('confirmation-title');
        const msgEl = document.getElementById('confirmation-message');
        const confirmBtn = document.getElementById('confirm-action-btn');
        
        if (!modal) return;
        
        if (titleEl) titleEl.textContent = title;
        if (msgEl) msgEl.textContent = message;
        
        // Remove old listeners to avoid stacking
        const newConfirmBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
        
        newConfirmBtn.addEventListener('click', () => {
            if (typeof onConfirm === 'function') onConfirm();
            this.closeModal('confirmation-modal');
        });
        
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    showToast(message, type = '') {
        const toast = document.getElementById('toast');
        if (!toast) return;
        
        toast.textContent = message;
        toast.className = `toast ${type} show`;
        
        if (this.toastTimeout) clearTimeout(this.toastTimeout);
        
        this.toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
        }, UI_CONFIG.TOAST_DURATION_MS || 4000);
    }

    // ==========================================
    // PHOTO VIEWER
    // ==========================================

    setupPhotoViewer() {
        const viewer = document.getElementById('photo-viewer');
        if (!viewer) return;

        // Close button
        const closeBtn = document.getElementById('photo-viewer-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.closePhotoViewer());
        }

        // Navigation buttons
        const prevBtn = document.getElementById('photo-viewer-prev');
        const nextBtn = document.getElementById('photo-viewer-next');
        
        if (prevBtn) prevBtn.addEventListener('click', () => this.showPreviousPhoto());
        if (nextBtn) nextBtn.addEventListener('click', () => this.showNextPhoto());

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (!viewer.classList.contains('active')) return;
            
            if (e.key === 'Escape') this.closePhotoViewer();
            if (e.key === 'ArrowLeft') this.showPreviousPhoto();
            if (e.key === 'ArrowRight') this.showNextPhoto();
        });

        // Touch/Swipe/Zoom support
        const container = document.getElementById('photo-viewer-container');
        const img = document.getElementById('photo-viewer-image');
        
        if (container && img) {
            // Single touch for swipe
            container.addEventListener('touchstart', (e) => {
                if (e.touches.length === 1) {
                    this.touchStartX = e.changedTouches[0].screenX;
                    this.isZooming = false;
                } else if (e.touches.length === 2) {
                    // Pinch zoom start
                    this.isZooming = true;
                    const touch1 = e.touches[0];
                    const touch2 = e.touches[1];
                    this.lastPinchDistance = Math.hypot(
                        touch2.clientX - touch1.clientX,
                        touch2.clientY - touch1.clientY
                    );
                }
            }, { passive: true });

            container.addEventListener('touchmove', (e) => {
                if (e.touches.length === 2 && this.isZooming) {
                    // Pinch zoom
                    e.preventDefault();
                    const touch1 = e.touches[0];
                    const touch2 = e.touches[1];
                    const distance = Math.hypot(
                        touch2.clientX - touch1.clientX,
                        touch2.clientY - touch1.clientY
                    );
                    
                    if (this.lastPinchDistance > 0) {
                        const scale = distance / this.lastPinchDistance;
                        this.currentZoom = Math.max(
                            this.minZoom,
                            Math.min(this.maxZoom, this.currentZoom * scale)
                        );
                        img.style.transform = `scale(${this.currentZoom})`;
                        img.classList.toggle('zoomed', this.currentZoom > 1);
                    }
                    this.lastPinchDistance = distance;
                }
            }, { passive: false });

            container.addEventListener('touchend', (e) => {
                if (e.changedTouches.length === 1 && !this.isZooming) {
                    this.touchEndX = e.changedTouches[0].screenX;
                    this.handleSwipe();
                }
                if (e.touches.length < 2) {
                    this.isZooming = false;
                    this.lastPinchDistance = 0;
                }
            }, { passive: true });

            // Double tap to zoom
            let lastTap = 0;
            container.addEventListener('touchend', (e) => {
                if (e.touches.length === 0) {
                    const currentTime = new Date().getTime();
                    const tapLength = currentTime - lastTap;
                    if (tapLength < 300 && tapLength > 0) {
                        // Double tap detected
                        if (this.currentZoom === 1) {
                            this.currentZoom = 2;
                        } else {
                            this.currentZoom = 1;
                        }
                        img.style.transform = `scale(${this.currentZoom})`;
                        img.classList.toggle('zoomed', this.currentZoom > 1);
                        e.preventDefault();
                    }
                    lastTap = currentTime;
                }
            }, { passive: false });

            // Mouse wheel zoom (desktop)
            container.addEventListener('wheel', (e) => {
                if (viewer.classList.contains('active')) {
                    e.preventDefault();
                    const delta = e.deltaY > 0 ? 0.9 : 1.1;
                    this.currentZoom = Math.max(
                        this.minZoom,
                        Math.min(this.maxZoom, this.currentZoom * delta)
                    );
                    img.style.transform = `scale(${this.currentZoom})`;
                    img.classList.toggle('zoomed', this.currentZoom > 1);
                }
            }, { passive: false });

            // Double click to zoom (desktop)
            container.addEventListener('dblclick', (e) => {
                if (this.currentZoom === 1) {
                    this.currentZoom = 2;
                } else {
                    this.currentZoom = 1;
                }
                img.style.transform = `scale(${this.currentZoom})`;
                img.classList.toggle('zoomed', this.currentZoom > 1);
            });
        }

        // Favorite button
        const favBtn = document.getElementById('photo-viewer-favorite');
        if (favBtn) {
            favBtn.addEventListener('click', () => this.toggleCurrentPhotoFavorite());
        }

        // Edit note button
        const editNoteBtn = document.getElementById('photo-viewer-edit-note');
        if (editNoteBtn) {
            editNoteBtn.addEventListener('click', () => this.openNoteModalForCurrentPhoto());
        }

        // Add milestone button
        const addMilestoneBtn = document.getElementById('photo-viewer-add-milestone');
        if (addMilestoneBtn) {
            addMilestoneBtn.addEventListener('click', () => this.openMilestoneModal());
        }

        // Delete photo button
        const deleteBtn = document.getElementById('photo-viewer-delete');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => {
                const photo = this.sortedPhotos[this.currentPhotoIndex];
                if (!photo) return;

                this.showConfirmationModal(
                    '¿Borrar esta foto?',
                    'Esta acción no se puede deshacer.',
                    () => {
                        dataManager.removePhoto(photo.id);
                        this.showToast('Foto eliminada');
                        
                        // Close viewer if it was the last photo or just close it to be safe
                        if (this.sortedPhotos.length <= 1) {
                            this.closePhotoViewer();
                        } else {
                            // Update list locally to reflect removal
                            this.sortedPhotos = this.sortedPhotos.filter(p => p.id !== photo.id);
                            if (this.currentPhotoIndex >= this.sortedPhotos.length) {
                                this.currentPhotoIndex = this.sortedPhotos.length - 1;
                            }
                            this.updatePhotoViewer();
                            this.updateStats(); 
                        }
                    }
                );
            });
        }

        // Setup milestone modal
        this.setupMilestoneModal();
    }

    // ==========================================
    // MILESTONES
    // ==========================================

    getMilestoneInfo(milestoneId) {
        const milestones = {
            'first-smile': { emoji: '😊', text: 'Primera sonrisa' },
            'first-steps': { emoji: '👣', text: 'Primeros pasos' },
            'first-word': { emoji: '🗣️', text: 'Primera palabra' },
            'first-tooth': { emoji: '🦷', text: 'Primer diente' },
            'first-haircut': { emoji: '💇', text: 'Primer corte de pelo' },
            'first-birthday': { emoji: '🎂', text: 'Primer cumpleaños' },
            'first-school': { emoji: '🎒', text: 'Primer día de escuela' },
            'first-swim': { emoji: '🏊', text: 'Primera vez nadando' },
            'first-bike': { emoji: '🚲', text: 'Primera vez en bici' },
            'first-flight': { emoji: '✈️', text: 'Primer vuelo' },
            'christmas': { emoji: '🎄', text: 'Primera Navidad' },
            'custom': { emoji: '✨', text: 'Momento especial' }
        };
        return milestones[milestoneId] || { emoji: '✨', text: milestoneId };
    }

    setupMilestoneModal() {
        const modal = document.getElementById('milestone-modal');
        if (!modal) {
            console.log('⚠️ Milestone modal not found in DOM');
            return;
        }

        console.log('✅ Setting up milestone modal');

        // Close button
        const closeBtn = document.getElementById('milestone-modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                modal.style.display = 'none';
            });
        }

        // Click outside to close
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });

        // Milestone options
        const options = modal.querySelectorAll('.milestone-option');
        options.forEach(option => {
            option.addEventListener('click', () => {
                // Deselect all
                options.forEach(o => o.classList.remove('selected'));
                // Select this one
                option.classList.add('selected');

                const milestoneId = option.dataset.milestone;
                // Save the milestone and close modal
                this.saveMilestoneForCurrentPhoto(milestoneId);
            });
        });

        // Custom milestone input
        const customInput = document.getElementById('custom-milestone');
        if (customInput) {
            customInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && customInput.value.trim()) {
                    this.saveMilestoneForCurrentPhoto('custom:' + customInput.value.trim());
                }
            });
        }

        // Cancel button
        const cancelBtn = document.getElementById('cancel-milestone');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                modal.style.display = 'none';
            });
        }

        // Remove milestone button
        const removeBtn = document.getElementById('remove-milestone');
        if (removeBtn) {
            removeBtn.addEventListener('click', () => {
                this.removeMilestoneForCurrentPhoto();
            });
        }
    }

    openMilestoneModal() {
        const photo = this.sortedPhotos[this.currentPhotoIndex];
        if (!photo) return;

        const modal = document.getElementById('milestone-modal');
        const removeBtn = document.getElementById('remove-milestone');
        const customInput = document.getElementById('custom-milestone');

        if (!modal) {
            console.error('❌ Milestone modal not found');
            return;
        }

        // Reset state
        const options = modal.querySelectorAll('.milestone-option');
        options.forEach(o => o.classList.remove('selected'));
        if (customInput) customInput.value = '';

        // Show remove button if photo has milestone
        if (removeBtn) {
            removeBtn.style.display = photo.milestone ? 'inline-block' : 'none';
        }

        // Pre-select current milestone if exists
        if (photo.milestone) {
            const milestoneId = photo.milestone.startsWith('custom:') ? 'custom' : photo.milestone;
            const option = modal.querySelector(`[data-milestone="${milestoneId}"]`);
            if (option) option.classList.add('selected');
            
            if (photo.milestone.startsWith('custom:') && customInput) {
                customInput.value = photo.milestone.replace('custom:', '');
            }
        }

        // Show the modal
        modal.style.display = 'flex';
        console.log('✅ Milestone modal opened');
    }

    saveMilestoneForCurrentPhoto(milestoneId) {
        const photo = this.sortedPhotos[this.currentPhotoIndex];
        if (!photo) return;

        photo.milestone = milestoneId;
        dataManager.updatePhoto(photo.id, { milestone: milestoneId });
        
        this.updatePhotoViewer();
        
        // Close the milestone modal
        const modal = document.getElementById('milestone-modal');
        if (modal) modal.style.display = 'none';
        
        const info = milestoneId.startsWith('custom:') 
            ? { text: milestoneId.replace('custom:', '') }
            : this.getMilestoneInfo(milestoneId);
        this.showToast(`🎯 Hito añadido: ${info.text}`);
    }

    removeMilestoneForCurrentPhoto() {
        const photo = this.sortedPhotos[this.currentPhotoIndex];
        if (!photo) return;

        photo.milestone = null;
        dataManager.updatePhoto(photo.id, { milestone: null });
        
        this.updatePhotoViewer();
        
        // Close the milestone modal
        const modal = document.getElementById('milestone-modal');
        if (modal) modal.style.display = 'none';
        
        this.showToast('Hito eliminado');
    }

    handleSwipe() {
        const diff = this.touchStartX - this.touchEndX;
        const threshold = 50;

        if (Math.abs(diff) > threshold) {
            const wrapper = document.getElementById('photo-viewer-wrapper');
            
            if (diff > 0) {
                // Swipe left - next photo
                if (wrapper) wrapper.classList.add('swiping-left');
                setTimeout(() => {
                    this.showNextPhoto();
                    if (wrapper) wrapper.classList.remove('swiping-left');
                }, 150);
            } else {
                // Swipe right - previous photo
                if (wrapper) wrapper.classList.add('swiping-right');
                setTimeout(() => {
                    this.showPreviousPhoto();
                    if (wrapper) wrapper.classList.remove('swiping-right');
                }, 150);
            }
        }
    }

    openPhotoViewer(photoIndex) {
        const photos = dataManager.getPhotos();
        if (!photos.length) return;

        // Sort photos newest first
        this.sortedPhotos = [...photos].sort((a, b) => {
            const dateA = this.parseDate(a.date);
            const dateB = this.parseDate(b.date);
            if (!dateA) return 1;
            if (!dateB) return -1;
            return dateB - dateA;
        });

        this.currentPhotoIndex = Math.max(0, Math.min(photoIndex, this.sortedPhotos.length - 1));
        
        const viewer = document.getElementById('photo-viewer');
        if (viewer) {
            viewer.classList.add('active');
            document.body.style.overflow = 'hidden';
            this.updatePhotoViewer();
        }
    }

    closePhotoViewer() {
        const viewer = document.getElementById('photo-viewer');
        if (viewer) {
            viewer.classList.remove('active');
            document.body.style.overflow = 'auto';
        }
    }

    showPreviousPhoto() {
        if (this.currentPhotoIndex > 0) {
            this.currentPhotoIndex--;
            this.updatePhotoViewer();
        }
    }

    showNextPhoto() {
        if (this.currentPhotoIndex < this.sortedPhotos.length - 1) {
            this.currentPhotoIndex++;
            this.updatePhotoViewer();
        }
    }

    updatePhotoViewer() {
        const photo = this.sortedPhotos[this.currentPhotoIndex];
        if (!photo) return;

        // Update image
        const img = document.getElementById('photo-viewer-image');
        if (img) {
            img.src = photo.url;
            // Reset zoom when changing photos
            img.style.transform = 'scale(1)';
            img.classList.remove('zoomed');
            this.currentZoom = 1;
        }

        // Update counter
        const current = document.getElementById('photo-viewer-current');
        const total = document.getElementById('photo-viewer-total');
        if (current) current.textContent = this.currentPhotoIndex + 1;
        if (total) total.textContent = this.sortedPhotos.length;

        // Update date
        const dateEl = document.getElementById('photo-viewer-date');
        if (dateEl) dateEl.textContent = this.formatDate(photo.date);

        // Update age
        const ageEl = document.getElementById('photo-viewer-age');
        const age = this.calculateAge(photo.date);
        if (ageEl) {
            if (age) {
                ageEl.textContent = age;
                ageEl.style.display = 'block';
            } else {
                ageEl.style.display = 'none';
            }
        }

        // Update location
        const locationEl = document.getElementById('photo-viewer-location');
        const locationSpan = locationEl?.querySelector('span');
        const locationText = photo.city || photo.location || 
            (photo.lat ? `${photo.lat.toFixed(2)}, ${photo.lon.toFixed(2)}` : 'Ubicación desconocida');
        if (locationSpan) locationSpan.textContent = locationText;

        // Update note
        const noteTitle = document.getElementById('photo-viewer-note-title');
        const noteDesc = document.getElementById('photo-viewer-note-description');
        const noteContainer = document.getElementById('photo-viewer-note');
        const noteBtnText = document.getElementById('photo-viewer-note-btn-text');

        if (noteTitle) noteTitle.textContent = photo.noteTitle || '';
        if (noteDesc) noteDesc.textContent = photo.noteDescription || '';
        
        if (noteContainer) {
            noteContainer.style.display = (photo.noteTitle || photo.noteDescription) ? 'block' : 'none';
        }
        
        if (noteBtnText) {
            noteBtnText.textContent = (photo.noteTitle || photo.noteDescription) ? 'Editar nota' : 'Agregar nota';
        }

        // Update milestone display
        const milestoneContainer = document.getElementById('photo-viewer-milestone');
        const milestoneBadge = document.getElementById('photo-viewer-milestone-badge');
        const milestoneBtnText = document.getElementById('photo-viewer-milestone-btn-text');
        
        if (milestoneContainer && milestoneBadge) {
            if (photo.milestone) {
                let info;
                if (photo.milestone.startsWith('custom:')) {
                    info = { emoji: '✨', text: photo.milestone.replace('custom:', '') };
                } else {
                    info = this.getMilestoneInfo(photo.milestone);
                }
                milestoneBadge.innerHTML = `<span class="milestone-emoji">${info.emoji}</span> ${info.text}`;
                milestoneContainer.style.display = 'flex';
            } else {
                milestoneContainer.style.display = 'none';
            }
        }
        
        if (milestoneBtnText) {
            milestoneBtnText.textContent = photo.milestone ? 'Cambiar hito' : 'Agregar hito';
        }

        // Update favorite button
        const favBtn = document.getElementById('photo-viewer-favorite');
        if (favBtn) {
            favBtn.classList.toggle('active', photo.isFavorite === true);
        }

        // Update nav buttons
        const prevBtn = document.getElementById('photo-viewer-prev');
        const nextBtn = document.getElementById('photo-viewer-next');
        if (prevBtn) prevBtn.disabled = this.currentPhotoIndex === 0;
        if (nextBtn) nextBtn.disabled = this.currentPhotoIndex === this.sortedPhotos.length - 1;
    }

    toggleCurrentPhotoFavorite() {
        const photo = this.sortedPhotos[this.currentPhotoIndex];
        if (!photo) return;

        photo.isFavorite = !photo.isFavorite;
        dataManager.updatePhoto(photo.id, { isFavorite: photo.isFavorite });
        
        const favBtn = document.getElementById('photo-viewer-favorite');
        if (favBtn) favBtn.classList.toggle('active', photo.isFavorite);
        
        this.showToast(photo.isFavorite ? '❤️ Añadido a favoritos' : 'Quitado de favoritos');
    }

    openNoteModalForCurrentPhoto() {
        const photo = this.sortedPhotos[this.currentPhotoIndex];
        if (!photo) return;

        const modal = document.getElementById('photo-note-modal');
        const preview = document.getElementById('note-photo-preview');
        const titleInput = document.getElementById('photo-note-title');
        const descInput = document.getElementById('photo-note-description');

        if (preview) preview.src = photo.url;
        if (titleInput) titleInput.value = photo.noteTitle || '';
        if (descInput) descInput.value = photo.noteDescription || '';

        // Store current photo id for saving
        modal.dataset.photoId = photo.id;

        if (modal) {
            modal.classList.add('show');
        }

        // Setup save handler
        const saveBtn = document.getElementById('save-note-btn');
        const cancelBtn = document.getElementById('cancel-note-btn');

        const handleSave = () => {
            const photoId = modal.dataset.photoId;
            const noteTitle = titleInput?.value || '';
            const noteDescription = descInput?.value || '';

            dataManager.updatePhoto(photoId, { noteTitle, noteDescription });
            
            // Update current photo in sortedPhotos
            const currentPhoto = this.sortedPhotos[this.currentPhotoIndex];
            if (currentPhoto && currentPhoto.id === photoId) {
                currentPhoto.noteTitle = noteTitle;
                currentPhoto.noteDescription = noteDescription;
                this.updatePhotoViewer();
            }

            this.closeModal('photo-note-modal');
            this.showToast('💾 Nota guardada');
            
            saveBtn?.removeEventListener('click', handleSave);
        };

        saveBtn?.addEventListener('click', handleSave);
        cancelBtn?.addEventListener('click', () => {
            this.closeModal('photo-note-modal');
            saveBtn?.removeEventListener('click', handleSave);
        });
    }

    // ==========================================
    // STATS & TIMELINE
    // ==========================================

    updateStats() {
        console.log('📊 Updating stats...');
        const photos = dataManager.getPhotos();
        console.log('📸 Photos in UIManager:', photos.length);
        
        const cityGroups = dataManager.cityGroups;
        const locationGroups = dataManager.locationGroups;

        // Render Timeline
        this.renderTimeline(photos);

        // Update stats counters
        const totalPhotosEl = document.getElementById('total-photos');
        if (totalPhotosEl) {
            totalPhotosEl.textContent = photos.length;
        }
        
        // Toggle Empty State
        const emptyState = document.getElementById('empty-state');
        if (photos.length === 0) {
            if (emptyState) emptyState.style.display = 'flex';
        } else {
            if (emptyState) emptyState.style.display = 'none';
        }

        // Count unique cities
        const uniqueCities = new Set();
        photos.forEach(photo => {
            const city = photo.city || photo.location;
            if (city) uniqueCities.add(city);
        });
        
        const totalLocsEl = document.getElementById('total-locations');
        if (totalLocsEl) totalLocsEl.textContent = uniqueCities.size;
        
        // Count unique countries
        const countries = new Set();
        photos.forEach(photo => {
            if (photo.country) countries.add(photo.country);
        });

        const totalCountriesEl = document.getElementById('total-countries');
        if (totalCountriesEl) totalCountriesEl.textContent = countries.size;
    }

    renderTimeline(photos) {
        console.log('Rendering timeline with', photos.length, 'photos');
        const feed = document.getElementById('timeline-feed');
        if (!feed) {
            console.error('❌ timeline-feed element NOT found');
            return;
        }

        // Clear feed but keep empty state element
        const emptyState = document.getElementById('empty-state');
        feed.innerHTML = '';
        if (emptyState) feed.appendChild(emptyState);

        if (photos.length === 0) {
            console.log('No photos to render');
            return;
        }
        
        // Sort photos: Newest first
        const sortedPhotos = [...photos].sort((a, b) => {
            const dateA = this.parseDate(a.date);
            const dateB = this.parseDate(b.date);
            if (!dateA) return 1;
            if (!dateB) return -1;
            return dateB - dateA;
        });

        // Store sorted photos for infinite scroll
        this.timelinePhotos = sortedPhotos;
        this.timelineRenderedCount = 0;

        // Show initial skeleton loaders
        this.showSkeletonLoaders(feed, 5);

        // Render first batch immediately
        setTimeout(() => {
            const skeletons = feed.querySelectorAll('.timeline-skeleton');
            skeletons.forEach(s => s.remove());

            const firstBatch = sortedPhotos.slice(0, this.timelineBatchSize);
            this.renderTimelineBatch(firstBatch, feed, true);
            this.timelineRenderedCount = firstBatch.length;

            // Setup infinite scroll if more photos exist
            if (sortedPhotos.length > this.timelineBatchSize) {
                this.setupScrollTrigger(feed);
            }

            // Preload first few images for faster initial render
            this.preloadImages(firstBatch, 5);
        }, 200); // Small delay for skeleton animation
    }

    renderTimelineBatch(photos, feed, isFirstBatch = false) {
        // Group photos by month/year
        const groups = {};
        photos.forEach((photo, index) => {
            const date = this.parseDate(photo.date);
            let groupKey = 'Sin fecha';
            
            if (date && !isNaN(date.getTime())) {
                const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
                                   'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
                groupKey = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
            }
            
            if (!groups[groupKey]) {
                groups[groupKey] = [];
            }
            groups[groupKey].push({ ...photo, originalIndex: this.timelinePhotos.indexOf(photo) });
        });

        // Render grouped timeline
        Object.entries(groups).forEach(([groupName, groupPhotos]) => {
            // Check if group header already exists (for subsequent batches)
            let groupHeader = feed.querySelector(`[data-group="${groupName}"]`);
            
            if (!groupHeader) {
                // Group header
                groupHeader = document.createElement('div');
                groupHeader.className = 'timeline-group-header';
                groupHeader.dataset.group = groupName;
                groupHeader.innerHTML = `
                    <span class="timeline-group-date">${groupName}</span>
                    <span class="timeline-group-line"></span>
                    <span class="timeline-group-count">${groupPhotos.length} foto${groupPhotos.length !== 1 ? 's' : ''}</span>
                `;
                feed.appendChild(groupHeader);
            } else {
                // Update count if group already exists
                const countEl = groupHeader.querySelector('.timeline-group-count');
                if (countEl) {
                    const currentCount = parseInt(countEl.textContent) || 0;
                    countEl.textContent = `${currentCount + groupPhotos.length} foto${(currentCount + groupPhotos.length) !== 1 ? 's' : ''}`;
                }
            }

            // Photos in group
            groupPhotos.forEach(photo => {
                const item = document.createElement('div');
                item.className = 'timeline-item';
                item.dataset.photoIndex = photo.originalIndex;
                
                const dateDisplay = this.formatDate(photo.date);
                const age = this.calculateAge(photo.date);
                const locationDisplay = photo.city || photo.location || 
                    (photo.lat ? `${photo.lat.toFixed(2)}, ${photo.lon.toFixed(2)}` : '');

                // Get milestone info if exists
                let milestoneHtml = '';
                if (photo.milestone) {
                    let milestoneInfo;
                    if (photo.milestone.startsWith('custom:')) {
                        milestoneInfo = { emoji: '✨', text: photo.milestone.replace('custom:', '') };
                    } else {
                        milestoneInfo = this.getMilestoneInfo(photo.milestone);
                    }
                    milestoneHtml = `<span class="milestone-badge"><span class="milestone-emoji">${milestoneInfo.emoji}</span> ${milestoneInfo.text}</span>`;
                }

                item.innerHTML = `
                    <div class="timeline-header">
                        <span class="timeline-date">${dateDisplay}${age ? `<span class="timeline-age">${age}</span>` : ''}${milestoneHtml}</span>
                        <span class="timeline-location">📍 ${locationDisplay}</span>
                    </div>
                    <div class="timeline-photo-wrapper">
                        <img data-src="${photo.url}" class="timeline-photo lazy-image" alt="Recuerdo">
                        <div class="timeline-item-favorite ${photo.isFavorite ? 'active' : ''}" data-photo-id="${photo.id}">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                            </svg>
                        </div>
                    </div>
                    ${(photo.noteTitle || photo.noteDescription) ? `
                    <div class="timeline-footer">
                         ${photo.noteTitle ? `<strong>${photo.noteTitle}</strong><br>` : ''}
                         <span class="timeline-caption">${photo.noteDescription || ''}</span>
                    </div>` : ''}
                `;
                
                // Click to open photo viewer
                item.querySelector('.timeline-photo').addEventListener('click', () => {
                    this.openPhotoViewer(photo.originalIndex);
                });

                // Favorite button click
                const favBtn = item.querySelector('.timeline-item-favorite');
                if (favBtn) {
                    favBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const photoId = favBtn.dataset.photoId;
                        const targetPhoto = this.timelinePhotos.find(p => p.id === photoId);
                        if (targetPhoto) {
                            targetPhoto.isFavorite = !targetPhoto.isFavorite;
                            dataManager.updatePhoto(photoId, { isFavorite: targetPhoto.isFavorite });
                            favBtn.classList.toggle('active', targetPhoto.isFavorite);
                            this.showToast(targetPhoto.isFavorite ? '❤️ Añadido a favoritos' : 'Quitado de favoritos');
                        }
                    });
                }

                feed.appendChild(item);

                // Observe lazy image
                const lazyImg = item.querySelector('.lazy-image');
                if (lazyImg) {
                    this.observeImage(lazyImg);
                }
            });
        });
    }

    // ==========================================
    // ALBUMS
    // ==========================================

    renderAlbums(tabType = 'years') {
        const grid = document.getElementById('albums-grid');
        if (!grid) return;

        const photos = dataManager.getPhotos();
        grid.innerHTML = '';

        let albums = [];

        if (tabType === 'years') {
            // Group by year
            const years = {};
            photos.forEach(photo => {
                const date = this.parseDate(photo.date);
                if (date && !isNaN(date.getTime())) {
                    const year = date.getFullYear();
                    if (!years[year]) years[year] = [];
                    years[year].push(photo);
                }
            });
            
            albums = Object.entries(years)
                .sort((a, b) => b[0] - a[0])
                .map(([year, yearPhotos]) => ({
                    id: `year-${year}`,
                    type: 'year',
                    value: year,
                    title: year,
                    count: yearPhotos.length,
                    cover: yearPhotos[0]?.url,
                    photos: yearPhotos,
                    icon: '📅'
                }));
        } else if (tabType === 'places') {
            // Group by city/location
            const places = {};
            photos.forEach(photo => {
                const place = photo.city || photo.location;
                if (place) {
                    if (!places[place]) places[place] = [];
                    places[place].push(photo);
                }
            });
            
            albums = Object.entries(places)
                .sort((a, b) => b[1].length - a[1].length)
                .map(([place, placePhotos]) => ({
                    id: `place-${place.replace(/\s+/g, '-').toLowerCase()}`,
                    type: 'place',
                    value: place,
                    title: place,
                    count: placePhotos.length,
                    cover: placePhotos[0]?.url,
                    photos: placePhotos,
                    icon: '📍'
                }));
        } else if (tabType === 'countries') {
            // Group by country
            const countries = {};
            photos.forEach(photo => {
                if (photo.country) {
                    if (!countries[photo.country]) countries[photo.country] = [];
                    countries[photo.country].push(photo);
                }
            });
            
            albums = Object.entries(countries)
                .sort((a, b) => b[1].length - a[1].length)
                .map(([country, countryPhotos]) => ({
                    id: `country-${country.replace(/\s+/g, '-').toLowerCase()}`,
                    type: 'country',
                    value: country,
                    title: country,
                    count: countryPhotos.length,
                    cover: countryPhotos[0]?.url,
                    photos: countryPhotos,
                    icon: getCountryFlag(country) || '🌍'
                }));
        }

        // Add favorites album at the top if there are any
        const favorites = photos.filter(p => p.isFavorite);
        if (favorites.length > 0) {
            albums.unshift({
                id: 'favorites',
                type: 'favorites',
                value: 'all',
                title: 'Favoritos',
                count: favorites.length,
                cover: favorites[0]?.url,
                photos: favorites,
                icon: '❤️'
            });
        }

        // Render albums
        albums.forEach(album => {
            const card = document.createElement('div');
            card.className = 'album-card';
            card.innerHTML = `
                <div class="album-card-cover">
                    ${album.cover 
                        ? `<img src="${album.cover}" alt="${album.title}" loading="lazy">`
                        : `<div class="album-card-cover-placeholder">${album.icon}</div>`
                    }
                    <button class="album-delete-btn" data-album-id="${album.id}" title="Borrar álbum">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                    <button class="album-share-btn" data-album-id="${album.id}" title="Compartir álbum">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="18" cy="5" r="3"></circle>
                            <circle cx="6" cy="12" r="3"></circle>
                            <circle cx="18" cy="19" r="3"></circle>
                            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                        </svg>
                    </button>
                </div>
                <div class="album-card-info">
                    <div class="album-card-title">${album.icon} ${album.title}</div>
                    <div class="album-card-count">${album.count} foto${album.count !== 1 ? 's' : ''}</div>
                </div>
            `;

            // Click on card opens album
            card.addEventListener('click', (e) => {
                // Don't open album if share or delete button was clicked
                if (e.target.closest('.album-share-btn') || e.target.closest('.album-delete-btn')) return;
                this.showAlbumPhotos(album);
            });

            // Share button handler
            const shareBtn = card.querySelector('.album-share-btn');
            if (shareBtn) {
                shareBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.shareAlbum(album);
                });
            }

            // Delete button handler
            const deleteBtn = card.querySelector('.album-delete-btn');
            if (deleteBtn) {
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.showConfirmationModal(
                        `¿Borrar álbum "${album.title}"?`,
                        `Se eliminarán ${album.count} fotos. Esta acción no se puede deshacer.`,
                        () => {
                            const photoIds = album.photos.map(p => p.id);
                            dataManager.deletePhotos(photoIds);
                            this.showToast(`Álbum eliminado (${album.count} fotos)`);
                            this.renderAlbums(document.querySelector('.album-tab.active')?.dataset.tab || 'years');
                            this.updateStats();
                        }
                    );
                });
            }

            grid.appendChild(card);
        });

        if (albums.length === 0) {
            grid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-secondary);">
                    <p>No hay álbumes todavía</p>
                </div>
            `;
        }
    }

    showAlbumPhotos(album) {
        // Store album photos for viewing
        this.sortedPhotos = [...album.photos].sort((a, b) => {
            const dateA = this.parseDate(a.date);
            const dateB = this.parseDate(b.date);
            if (!dateA) return 1;
            if (!dateB) return -1;
            return dateB - dateA;
        });

        // Open first photo in viewer
        if (this.sortedPhotos.length > 0) {
            this.currentPhotoIndex = 0;
            const viewer = document.getElementById('photo-viewer');
            if (viewer) {
                viewer.classList.add('active');
                document.body.style.overflow = 'hidden';
                this.updatePhotoViewer();
            }
        }
    }

    // ==========================================
    // SHARING
    // ==========================================

    shareAlbum(album) {
        // Generate share parameters
        const shareParams = new URLSearchParams();
        shareParams.set('type', album.type);
        shareParams.set('value', album.value);
        
        // Create share link
        const baseUrl = window.location.origin + window.location.pathname;
        const shareLink = `${baseUrl}?share=${btoa(shareParams.toString())}`;
        
        console.log('📤 Generated share link for album:', album.title, shareLink);
        
        // Show share modal
        this.showShareModal(album, shareLink);
    }

    showShareModal(album, shareLink) {
        // Create modal if doesn't exist
        let modal = document.getElementById('share-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'share-modal';
            modal.className = 'share-modal';
            modal.innerHTML = `
                <div class="share-modal-content">
                    <div class="share-modal-header">
                        <h3>Compartir Álbum</h3>
                        <button class="share-modal-close" aria-label="Cerrar">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    </div>
                    <div class="share-modal-body">
                        <div class="share-album-preview">
                            <span class="share-album-icon"></span>
                            <span class="share-album-title"></span>
                            <span class="share-album-count"></span>
                        </div>
                        <div class="share-link-section">
                            <label>Enlace para compartir:</label>
                            <div class="share-link-input">
                                <input type="text" id="share-link-url" readonly>
                                <button class="copy-link-btn" id="copy-share-link">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                    </svg>
                                    Copiar
                                </button>
                            </div>
                        </div>
                        <div class="share-options">
                            <p class="share-note">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                                    <circle cx="12" cy="12" r="10"></circle>
                                    <line x1="12" y1="16" x2="12" y2="12"></line>
                                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                                </svg>
                                Cualquiera con este enlace podrá ver el álbum
                            </p>
                        </div>
                        <div class="share-buttons">
                            <button class="share-whatsapp-btn" id="share-whatsapp">
                                <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                                </svg>
                                WhatsApp
                            </button>
                            <button class="share-email-btn" id="share-email">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                                    <polyline points="22,6 12,13 2,6"></polyline>
                                </svg>
                                Email
                            </button>
                        </div>
                        <div class="export-divider">
                            <span>Exportar álbum</span>
                        </div>
                        <div class="export-buttons">
                            <button class="export-zip-btn" id="export-zip">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                    <polyline points="7 10 12 15 17 10"></polyline>
                                    <line x1="12" y1="15" x2="12" y2="3"></line>
                                </svg>
                                Descargar ZIP
                            </button>
                            <button class="export-pdf-btn" id="export-pdf">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                    <polyline points="14 2 14 8 20 8"></polyline>
                                    <line x1="12" y1="18" x2="12" y2="12"></line>
                                    <line x1="9" y1="15" x2="15" y2="15"></line>
                                </svg>
                                Imprimir/PDF
                            </button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            // Setup event listeners
            modal.querySelector('.share-modal-close').addEventListener('click', () => {
                modal.classList.remove('active');
            });

            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.classList.remove('active');
            });

            document.getElementById('copy-share-link').addEventListener('click', () => {
                const input = document.getElementById('share-link-url');
                input.select();
                document.execCommand('copy');
                this.showToast('📋 Enlace copiado');
            });

            document.getElementById('share-whatsapp').addEventListener('click', () => {
                const url = document.getElementById('share-link-url').value;
                const albumTitle = modal.querySelector('.share-album-title').textContent;
                const text = `¡Mira este álbum de fotos: ${albumTitle}!`;
                window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`, '_blank');
            });

            document.getElementById('share-email').addEventListener('click', () => {
                const url = document.getElementById('share-link-url').value;
                const albumTitle = modal.querySelector('.share-album-title').textContent;
                const subject = `Álbum de fotos: ${albumTitle}`;
                const body = `¡Hola!\n\nQuiero compartir este álbum de fotos contigo:\n${url}\n\n¡Disfrútalo!`;
                window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
            });

            document.getElementById('export-zip').addEventListener('click', () => {
                this.exportAlbumAsZip(this.currentExportAlbum);
            });

            document.getElementById('export-pdf').addEventListener('click', () => {
                this.printAlbum(this.currentExportAlbum);
            });
        }

        // Store current album for export
        this.currentExportAlbum = album;

        // Update modal content
        modal.querySelector('.share-album-icon').textContent = album.icon;
        modal.querySelector('.share-album-title').textContent = album.title;
        modal.querySelector('.share-album-count').textContent = `${album.count} foto${album.count !== 1 ? 's' : ''}`;
        document.getElementById('share-link-url').value = shareLink;

        // Show modal
        modal.classList.add('active');
    }

    // ==========================================
    // REPOSITORY / BULK MANAGEMENT
    // ==========================================

    openRepositoryModal() {
        const modal = document.getElementById('repository-modal');
        if (!modal) return;

        const photos = dataManager.getPhotos();
        const gallery = document.getElementById('repository-gallery');
        const countEl = document.getElementById('repository-count');
        const deleteSelectedBtn = document.getElementById('delete-selected-btn');
        const deleteSelectedText = document.getElementById('delete-selected-text');
        const deleteAllBtn = document.getElementById('delete-all-btn');
        
        if (!gallery) return;

        this.selectedPhotoIds = new Set();
        
        // Update header
        if (countEl) countEl.textContent = `${photos.length} fotos`;
        
        // Clear gallery
        gallery.innerHTML = '';
        
        // Render photos
        photos.forEach(photo => {
            const item = document.createElement('div');
            item.className = 'repo-photo-item';
            item.dataset.id = photo.id;
            
            const img = document.createElement('img');
            img.src = photo.url;
            img.loading = 'lazy';
            
            const checkIcon = document.createElement('div');
            checkIcon.className = 'check-icon';
            checkIcon.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
            
            item.appendChild(img);
            item.appendChild(checkIcon);
            
            item.onclick = () => {
                this.togglePhotoSelection(photo.id, item);
                this.updateRepositoryControls();
            };
            
            gallery.appendChild(item);
        });

        // Setup Controls
        if (deleteSelectedBtn) {
            deleteSelectedBtn.onclick = () => this.handleDeleteSelected();
        }
        
        if (deleteAllBtn) {
            deleteAllBtn.onclick = () => {
                this.showConfirmationModal(
                    '¿Borrar TODAS las fotos?',
                    `Estás a punto de eliminar ${photos.length} fotos permanentemente. Esta acción no se puede deshacer.`,
                    () => {
                        dataManager.deleteAllPhotos();
                        this.closeModal('repository-modal');
                        this.updateStats();
                        this.showToast('Todas las fotos han sido eliminadas');
                    }
                );
            };
        }

        this.updateRepositoryControls();
        modal.classList.add('show');
    }

    togglePhotoSelection(photoId, element) {
        if (this.selectedPhotoIds.has(photoId)) {
            this.selectedPhotoIds.delete(photoId);
            element.classList.remove('selected');
        } else {
            this.selectedPhotoIds.add(photoId);
            element.classList.add('selected');
        }
    }

    updateRepositoryControls() {
        const deleteSelectedBtn = document.getElementById('delete-selected-btn');
        const deleteSelectedText = document.getElementById('delete-selected-text');
        
        if (!deleteSelectedBtn || !deleteSelectedText) return;
        
        const count = this.selectedPhotoIds.size;
        deleteSelectedText.textContent = `Eliminar Seleccionadas (${count})`;
        deleteSelectedBtn.disabled = count === 0;
    }

    handleDeleteSelected() {
        const count = this.selectedPhotoIds.size;
        if (count === 0) return;

        this.showConfirmationModal(
            '¿Eliminar fotos seleccionadas?',
            `Se eliminarán ${count} fotos permanentemente.`,
            () => {
                const ids = Array.from(this.selectedPhotoIds);
                dataManager.deletePhotos(ids);
                this.openRepositoryModal(); // Refresh view
                this.updateStats();
                this.showToast(`${count} fotos eliminadas`);
            }
        );
    }

    // ==========================================
    // EXPORT FUNCTIONALITY
    // ==========================================

    async exportAlbumAsZip(album) {
        if (!album || !album.photos || album.photos.length === 0) {
            this.showToast('❌ No hay fotos para exportar');
            return;
        }

        // Check if JSZip is available
        if (typeof JSZip === 'undefined') {
            this.showToast('❌ Error: Librería de compresión no disponible');
            return;
        }

        this.showToast('📦 Preparando descarga...');

        try {
            const zip = new JSZip();
            const folder = zip.folder(`album_${album.title.replace(/\s+/g, '_')}`);
            
            let downloadedCount = 0;
            const totalPhotos = album.photos.length;

            // Download each photo and add to zip
            for (let i = 0; i < album.photos.length; i++) {
                const photo = album.photos[i];
                
                try {
                    const response = await fetch(photo.url);
                    const blob = await response.blob();
                    
                    // Generate filename with date and index
                    const date = this.parseDate(photo.date);
                    const dateStr = date ? 
                        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` : 
                        'sin_fecha';
                    const filename = `${dateStr}_${i + 1}.jpg`;
                    
                    folder.file(filename, blob);
                    downloadedCount++;
                    
                    // Update progress
                    if (downloadedCount % 5 === 0 || downloadedCount === totalPhotos) {
                        this.showToast(`📦 Procesando... ${downloadedCount}/${totalPhotos}`);
                    }
                } catch (error) {
                    console.error('Error downloading photo:', photo.url, error);
                }
            }

            if (downloadedCount === 0) {
                this.showToast('❌ No se pudieron descargar las fotos');
                return;
            }

            // Generate and download the zip
            this.showToast('📦 Creando archivo ZIP...');
            
            const content = await zip.generateAsync({ 
                type: 'blob',
                compression: 'DEFLATE',
                compressionOptions: { level: 6 }
            });

            // Save the file
            const filename = `album_${album.title.replace(/\s+/g, '_')}_${Date.now()}.zip`;
            
            if (typeof saveAs !== 'undefined') {
                saveAs(content, filename);
            } else {
                // Fallback if FileSaver is not available
                const url = URL.createObjectURL(content);
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

            this.showToast(`✅ ${downloadedCount} fotos descargadas`);

        } catch (error) {
            console.error('Error creating ZIP:', error);
            this.showToast('❌ Error al crear el archivo ZIP');
        }
    }

    printAlbum(album) {
        if (!album || !album.photos || album.photos.length === 0) {
            this.showToast('❌ No hay fotos para imprimir');
            return;
        }

        // Create a print-friendly window
        const printWindow = window.open('', '_blank');
        
        if (!printWindow) {
            this.showToast('❌ Permite las ventanas emergentes para imprimir');
            return;
        }

        const childName = localStorage.getItem('child_name') || 'Mi Niño';
        
        // Generate HTML content
        const photosHtml = album.photos.map(photo => {
            const date = this.parseDate(photo.date);
            const dateStr = date ? this.formatDate(photo.date) : '';
            const age = this.calculateAge(photo.date);
            const location = photo.city || photo.location || '';
            
            return `
                <div class="photo-card">
                    <img src="${photo.url}" alt="Foto">
                    <div class="photo-info">
                        <div class="photo-date">${dateStr}</div>
                        ${age ? `<div class="photo-age">${age}</div>` : ''}
                        ${location ? `<div class="photo-location">📍 ${location}</div>` : ''}
                        ${photo.milestone ? `<div class="photo-milestone">🎯 ${this.getMilestoneInfo(photo.milestone).text}</div>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Álbum: ${album.title}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { 
                        font-family: 'Arial', sans-serif; 
                        background: white;
                        padding: 20px;
                    }
                    .album-header {
                        text-align: center;
                        margin-bottom: 30px;
                        padding-bottom: 20px;
                        border-bottom: 2px solid #ff9a9e;
                    }
                    .album-header h1 {
                        font-size: 2rem;
                        color: #333;
                        margin-bottom: 8px;
                    }
                    .album-header .subtitle {
                        color: #666;
                        font-size: 1.1rem;
                    }
                    .album-header .icon {
                        font-size: 3rem;
                        margin-bottom: 10px;
                    }
                    .photos-grid {
                        display: grid;
                        grid-template-columns: repeat(2, 1fr);
                        gap: 20px;
                    }
                    .photo-card {
                        border: 1px solid #eee;
                        border-radius: 12px;
                        overflow: hidden;
                        break-inside: avoid;
                        page-break-inside: avoid;
                    }
                    .photo-card img {
                        width: 100%;
                        height: auto;
                        display: block;
                    }
                    .photo-info {
                        padding: 12px;
                        background: #f9f9f9;
                    }
                    .photo-date {
                        font-weight: bold;
                        color: #333;
                    }
                    .photo-age {
                        color: #ff9a9e;
                        font-size: 0.9rem;
                    }
                    .photo-location {
                        color: #666;
                        font-size: 0.85rem;
                    }
                    .photo-milestone {
                        color: #ff9a9e;
                        font-weight: 600;
                        margin-top: 4px;
                    }
                    @media print {
                        body { padding: 10px; }
                        .photos-grid { gap: 15px; }
                        .photo-card { 
                            border: 1px solid #ddd;
                            box-shadow: none;
                        }
                    }
                </style>
            </head>
            <body>
                <div class="album-header">
                    <div class="icon">${album.icon}</div>
                    <h1>Recuerdos de ${childName}</h1>
                    <div class="subtitle">${album.title} • ${album.count} fotos</div>
                </div>
                <div class="photos-grid">
                    ${photosHtml}
                </div>
                <script>
                    window.onload = function() {
                        setTimeout(() => window.print(), 500);
                    };
                </script>
            </body>
            </html>
        `;

        printWindow.document.write(html);
        printWindow.document.close();

        this.showToast('🖨️ Preparando impresión...');
    }

    setupAlbumsTabs() {
        const tabs = document.querySelectorAll('.album-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.renderAlbums(tab.dataset.tab);
            });
        });
    }

    // ==========================================
    // GALLERY HELPERS
    // ==========================================

    updateFlagsCarousel(countries) {
        const flagsCarousel = document.getElementById('flags-carousel');
        const flagsTrack = document.getElementById('flags-track');
        
        if (!flagsCarousel || !flagsTrack) return;
        
        if (!countries || countries.size === 0) {
            flagsCarousel.style.display = 'none';
            return;
        }
        
        flagsCarousel.style.display = 'block';
        
        const countryFlags = [];
        const seenCountries = new Set();
        const photos = dataManager.getPhotos();

        photos.forEach(photo => {
            if (!photo.country) return;
            const country = photo.country.trim();
            if (seenCountries.has(country)) return;
            
            const flag = getCountryFlag(country, photo.countryCode);
            if (flag && flag !== '🌍') {
                countryFlags.push({ country, flag });
                seenCountries.add(country);
            }
        });

        if (countryFlags.length === 0) {
            flagsCarousel.style.display = 'none';
            return;
        }

        let flagsToShow = [...countryFlags];
        while (flagsToShow.length < 30) {
            flagsToShow = [...flagsToShow, ...countryFlags];
        }

        flagsTrack.innerHTML = '';
        
        [...flagsToShow, ...flagsToShow].forEach(({ country, flag }) => {
            const flagItem = document.createElement('span');
            flagItem.className = 'flag-item';
            flagItem.textContent = flag;
            flagItem.title = country;
            flagItem.dataset.country = country;
            flagItem.addEventListener('click', () => {
                const countryPhotos = photos.filter(photo => photo.country && photo.country.trim() === country);
                if (countryPhotos.length > 0) {
                    this.showCountryPhotosModal(country, countryPhotos);
                }
            });
            flagsTrack.appendChild(flagItem);
        });
    }

    showCountryPhotosModal(countryName, countryPhotos) {
        this.closeModal('countries-modal');
        
        const modal = document.getElementById('photo-modal');
        const modalLocation = document.getElementById('modal-location');
        const modalDate = document.getElementById('modal-date');
        
        const flag = getCountryFlag(countryName);
        modalLocation.textContent = `${flag} ${countryName}`;
        modalDate.textContent = `${countryPhotos.length} foto${countryPhotos.length > 1 ? 's' : ''}`;
        
        this.renderPhotoGallery(countryPhotos);
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }
    
    showCityPhotoGallery(cityName) {
        const cityGroup = dataManager.cityGroups[cityName];
        if (!cityGroup || !cityGroup.photos.length) return;
        
        const modal = document.getElementById('photo-modal');
        const modalLocation = document.getElementById('modal-location');
        const modalDate = document.getElementById('modal-date');
        
        const locationName = cityGroup.city;
        if (cityGroup.country) {
            modalLocation.textContent = `📍 ${locationName}, ${cityGroup.country}`;
        } else {
            modalLocation.textContent = `📍 ${locationName}`;
        }
        
        const dates = cityGroup.photos.map(p => p.date).filter(d => d && d !== 'Fecha desconocida');
        let dateStr = '';
        if (dates.length > 0) {
            const sortedDates = dates.sort();
            dateStr = sortedDates.length > 1 ? `${sortedDates[0]} - ${sortedDates[sortedDates.length - 1]}` : sortedDates[0];
        }
        modalDate.textContent = `${cityGroup.photos.length} foto${cityGroup.photos.length > 1 ? 's' : ''} ${dateStr ? '• ' + dateStr : ''}`;
        
        this.renderPhotoGallery(cityGroup.photos);
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }
    
    showPhotoGallery(locationKey) {
        const location = dataManager.locationGroups[locationKey];
        if (!location || !location.photos.length) return;
        
        const modal = document.getElementById('photo-modal');
        const modalLocation = document.getElementById('modal-location');
        const modalDate = document.getElementById('modal-date');
        
        const locationName = location.name || `${location.lat.toFixed(4)}°, ${location.lon.toFixed(4)}°`;
        modalLocation.textContent = `📍 ${locationName}`;
        modalDate.textContent = `${location.photos.length} foto${location.photos.length > 1 ? 's' : ''}`;
        
        this.renderPhotoGallery(location.photos);
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    renderPhotoGallery(photos) {
        const photoGallery = document.getElementById('photo-gallery');
        if (!photoGallery) return;
        
        photoGallery.innerHTML = '';
        
        photos.forEach(photo => {
            const photoItem = document.createElement('div');
            photoItem.className = 'photo-item skeleton';
            
            const img = document.createElement('img');
            img.src = photo.url;
            img.alt = 'Foto';
            img.loading = 'lazy';
            img.style.opacity = '0';
            img.style.transition = 'opacity 0.3s ease';
            
            img.onload = () => {
                photoItem.classList.remove('skeleton');
                img.style.opacity = '1';
            };
            
            img.onerror = () => {
                photoItem.classList.remove('skeleton');
            };

            img.onclick = () => window.open(photo.url, '_blank');
            
            photoItem.appendChild(img);
            
            if (photo.noteTitle || photo.noteDescription) {
                 const noteDiv = document.createElement('div');
                 noteDiv.className = 'photo-note-display';
                 noteDiv.innerHTML = `
                    ${photo.noteTitle ? `<div class="photo-note-title">${photo.noteTitle}</div>` : ''}
                    ${photo.noteDescription ? `<div class="photo-note-description">${photo.noteDescription}</div>` : ''}
                 `;
                 photoItem.appendChild(noteDiv);
            }

            photoGallery.appendChild(photoItem);
        });
    }

    showSettingsModal() {
        const modal = document.getElementById('settings-modal');
        if (!modal) return;

        // Load existing settings
        const nameInput = document.getElementById('child-name-input');
        const birthdateInput = document.getElementById('child-birthdate-input');
        const totalPhotosInfo = document.getElementById('total-photos-info');
        const userEmailEl = document.getElementById('settings-user-email');

        if (nameInput && this.childName) {
            nameInput.value = this.childName;
        }

        if (birthdateInput && this.childBirthDate) {
            const date = this.childBirthDate;
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            birthdateInput.value = `${year}-${month}-${day}`;
        }

        if (totalPhotosInfo) {
            totalPhotosInfo.textContent = dataManager.getPhotos().length;
        }

        // Show user email if logged in
        if (userEmailEl && window.supabaseClient) {
            window.supabaseClient.auth.getUser().then(({ data }) => {
                if (data?.user?.email) {
                    userEmailEl.textContent = data.user.email;
                }
            }).catch(() => {});
        }

        // Setup save button handler
        const saveBtn = document.getElementById('save-child-settings-btn');
        if (saveBtn) {
            saveBtn.onclick = () => {
                const name = nameInput?.value?.trim() || '';
                const birthdate = birthdateInput?.value || '';
                
                this.saveSettings({
                    childName: name,
                    childBirthDate: birthdate || null
                });

                this.showToast('✅ Configuración guardada');
                
                // Re-render timeline to show ages
                this.updateStats();
            };
        }

        // Setup logout button handler (use the centralized logout function from auth.js)
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            // Remove any existing listener
            const newLogoutBtn = logoutBtn.cloneNode(true);
            logoutBtn.parentNode.replaceChild(newLogoutBtn, logoutBtn);
            
            newLogoutBtn.onclick = async (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                // Use the centralized logout function from auth.js
                if (window.logout) {
                    if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
                        await window.logout();
                    }
                } else {
                    // Fallback if auth.js logout not available
                    console.warn('⚠️ window.logout not available, using fallback');
                    if (window.supabaseClient) {
                        try {
                            await window.supabaseClient.auth.signOut();
                            window.location.reload();
                        } catch (err) {
                            console.error('Logout error:', err);
                            this.showToast('Error al cerrar sesión', 'error');
                        }
                    } else {
                        window.location.reload();
                    }
                }
            };
        }

        // Setup Manage Photos button
        const manageBtn = document.getElementById('open-repository-btn');
        if (manageBtn) {
            manageBtn.onclick = () => {
                this.closeModal('settings-modal');
                this.openRepositoryModal();
            };
        }

            modal.classList.add('show');
            document.body.style.overflow = 'hidden';
            
            // Ensure logout button is set up (in case it was dynamically created)
            if (window.setupLogoutOnSettingsOpen) {
                window.setupLogoutOnSettingsOpen();
            }
            if (window.setupLogoutListener) {
                window.setupLogoutListener();
            }
    }

    // ==========================================
    // PHOTO DOWNLOAD (UNIFIED)
    // ==========================================

    /**
     * Download a single photo to the user's device
     * Handles both local URLs and Supabase signed URLs
     * @param {Object} photo - Photo object with url, storagePath, etc.
     * @returns {Promise<void>}
     */
    async downloadPhoto(photo) {
        try {
            if (!photo) {
                this.showToast('Error: Foto no encontrada', 'error');
                return;
            }

            this.showToast('📥 Descargando foto...', 'info');

            // Get the photo URL (handles signed URLs from Supabase)
            let photoUrl = photo.url;
            
            // If photo has storagePath, try to get signed URL from Supabase
            if (photo.storagePath && window.supabaseClient) {
                try {
                    const { data, error } = await window.supabaseClient.storage
                        .from('photos')
                        .createSignedUrl(photo.storagePath, 3600); // 1 hour expiry
                    
                    if (!error && data) {
                        photoUrl = data.signedUrl;
                    }
                } catch (err) {
                    console.warn('Could not get signed URL, using original URL:', err);
                }
            }

            // Fetch the image as a blob
            const response = await fetch(photoUrl);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const blob = await response.blob();
            
            // Create a temporary link element
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            
            // Generate filename (sanitize illegal characters)
            const date = this.parseDate(photo.date) || new Date();
            const dateStr = date.toISOString().split('T')[0];
            const cityStr = (photo.city || photo.location || 'photo')
                .replace(/[^a-z0-9]/gi, '_')
                .substring(0, 30); // Limit length
            const filename = `viajes-fran_${cityStr}_${dateStr}.jpg`;
            
            link.download = filename;
            
            // Trigger download
            document.body.appendChild(link);
            link.click();
            
            // Cleanup
            setTimeout(() => {
                document.body.removeChild(link);
                window.URL.revokeObjectURL(downloadUrl);
            }, 100);
            
            this.showToast('✅ Foto descargada', 'success');
            
        } catch (error) {
            console.error('Error downloading photo:', error);
            this.showToast('❌ Error al descargar la foto', 'error');
        }
    }
}

export const uiManager = new UIManager();

// Export download function globally for backward compatibility
window.downloadPhoto = (photo) => {
    if (typeof photo === 'string') {
        // Legacy support: if called with (url, filename), create photo object
        const url = photo;
        const filename = arguments[1] || 'photo.jpg';
        const photoObj = { url, date: new Date().toISOString().split('T')[0] };
        return uiManager.downloadPhoto(photoObj);
    }
    return uiManager.downloadPhoto(photo);
};
