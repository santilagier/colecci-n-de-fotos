/**
 * ==========================================
 * TOAST NOTIFICATIONS
 * ==========================================
 * Simple toast notification system
 */

import { UI } from '../../config/constants.js';

class Toast {
    constructor() {
        this.container = null;
        this.init();
    }

    /**
     * Initialize toast container
     */
    init() {
        // Create container if it doesn't exist
        if (!document.getElementById('toast-container')) {
            this.container = document.createElement('div');
            this.container.id = 'toast-container';
            this.container.className = 'toast-container';
            document.body.appendChild(this.container);
        } else {
            this.container = document.getElementById('toast-container');
        }
    }

    /**
     * Show toast notification
     * @param {string} message - Message to display
     * @param {string} type - Type: success, error, info, warning
     * @param {number} duration - Duration in ms
     */
    show(message, type = 'info', duration = UI.TOAST_DURATION) {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        // Icon based on type
        const icons = {
            success: '✓',
            error: '✕',
            info: 'ℹ',
            warning: '⚠'
        };

        toast.innerHTML = `
      <span class="toast-icon">${icons[type] || icons.info}</span>
      <span class="toast-message">${message}</span>
    `;

        this.container.appendChild(toast);

        // Trigger animation
        setTimeout(() => toast.classList.add('show'), 10);

        // Auto remove
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    /**
     * Show success toast
     * @param {string} message - Message
     */
    success(message) {
        this.show(message, 'success');
    }

    /**
     * Show error toast
     * @param {string} message - Message
     */
    error(message) {
        this.show(message, 'error');
    }

    /**
     * Show info toast
     * @param {string} message - Message
     */
    info(message) {
        this.show(message, 'info');
    }

    /**
     * Show warning toast
     * @param {string} message - Message
     */
    warning(message) {
        this.show(message, 'warning');
    }
}

// Create singleton instance
const toast = new Toast();

export default toast;
