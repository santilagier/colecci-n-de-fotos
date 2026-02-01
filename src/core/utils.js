/**
 * ==========================================
 * UTILITY FUNCTIONS
 * ==========================================
 * Reusable helper functions used across the application
 */

import { COUNTRY_TO_CODE } from '../config/constants.js';

// ==========================================
// COORDINATE UTILITIES
// ==========================================

/**
 * Convert DMS (Degrees, Minutes, Seconds) to Decimal Degrees
 * @param {Array} dms - Array of [degrees, minutes, seconds]
 * @param {string} ref - Reference direction (N, S, E, W)
 * @returns {number} Decimal degrees
 */
export function convertDMSToDD(dms, ref) {
    let dd = dms[0] + dms[1] / 60 + dms[2] / (60 * 60);
    if (ref === 'S' || ref === 'W') {
        dd = dd * -1;
    }
    return dd;
}

/**
 * Validate GPS coordinates
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {boolean} True if valid
 */
export function isValidCoordinates(lat, lon) {
    return (
        typeof lat === 'number' &&
        typeof lon === 'number' &&
        lat >= -90 &&
        lat <= 90 &&
        lon >= -180 &&
        lon <= 180
    );
}

// ==========================================
// STRING UTILITIES
// ==========================================

/**
 * Normalize string for search (remove accents)
 * @param {string} str - String to normalize
 * @returns {string} Normalized string
 */
export function normalizeString(str) {
    if (!str) return '';
    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/**
 * Truncate string to max length
 * @param {string} str - String to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated string
 */
export function truncate(str, maxLength = 100) {
    if (!str || str.length <= maxLength) return str;
    return str.substring(0, maxLength) + '...';
}

/**
 * Capitalize first letter
 * @param {string} str - String to capitalize
 * @returns {string} Capitalized string
 */
export function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// ==========================================
// VALIDATION UTILITIES
// ==========================================

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid
 */
export function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

/**
 * Validate image file
 * @param {File} file - File to validate
 * @returns {boolean} True if valid image
 */
export function isValidImageFile(file) {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    return file && validTypes.includes(file.type);
}

/**
 * Validate file size
 * @param {File} file - File to validate
 * @param {number} maxSizeMB - Maximum size in MB
 * @returns {boolean} True if within size limit
 */
export function isValidFileSize(file, maxSizeMB = 10) {
    const maxBytes = maxSizeMB * 1024 * 1024;
    return file && file.size <= maxBytes;
}

// ==========================================
// DATE UTILITIES
// ==========================================

/**
 * Format date for display
 * @param {Date|string} date - Date to format
 * @returns {string} Formatted date
 */
export function formatDate(date) {
    if (!date) return 'Fecha desconocida';

    const d = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(d.getTime())) return 'Fecha desconocida';

    return d.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

/**
 * Format date as YYYY-MM-DD
 * @param {Date|string} date - Date to format
 * @returns {string} Formatted date
 */
export function formatDateISO(date) {
    if (!date) return '';

    const d = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(d.getTime())) return '';

    return d.toISOString().split('T')[0];
}

/**
 * Group dates by month
 * @param {Array} items - Items with date property
 * @returns {Object} Items grouped by month
 */
export function groupByMonth(items) {
    const groups = {};

    items.forEach(item => {
        const date = new Date(item.created_at || item.date);
        if (isNaN(date.getTime())) return;

        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const monthName = date.toLocaleDateString('es-ES', { year: 'numeric', month: 'long' });

        if (!groups[monthKey]) {
            groups[monthKey] = {
                key: monthKey,
                name: monthName,
                items: []
            };
        }

        groups[monthKey].items.push(item);
    });

    return Object.values(groups).sort((a, b) => b.key.localeCompare(a.key));
}

// ==========================================
// COUNTRY UTILITIES
// ==========================================

/**
 * Get country code from country name
 * @param {string} countryName - Country name
 * @returns {string|null} Country code or null
 */
export function getCountryCode(countryName) {
    if (!countryName) return null;
    const normalized = normalizeString(countryName);
    return COUNTRY_TO_CODE[normalized] || null;
}

/**
 * Convert country code to flag emoji
 * @param {string} code - ISO 3166-1 alpha-2 country code
 * @returns {string} Flag emoji
 */
export function countryCodeToFlag(code) {
    if (!code || code.length !== 2) return '🏳️';

    const codePoints = code
        .toUpperCase()
        .split('')
        .map(char => 127397 + char.charCodeAt(0));

    return String.fromCodePoint(...codePoints);
}

// ==========================================
// ASYNC UTILITIES
// ==========================================

/**
 * Debounce function calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in ms
 * @returns {Function} Debounced function
 */
export function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Throttle function calls
 * @param {Function} func - Function to throttle
 * @param {number} limit - Limit in ms
 * @returns {Function} Throttled function
 */
export function throttle(func, limit = 300) {
    let inThrottle;
    return function executedFunction(...args) {
        if (!inThrottle) {
            func(...args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

/**
 * Sleep for specified duration
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise} Promise that resolves after duration
 */
export function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ==========================================
// DATA UTILITIES
// ==========================================

/**
 * Safe JSON parse with fallback
 * @param {string} str - JSON string
 * @param {*} fallback - Fallback value
 * @returns {*} Parsed object or fallback
 */
export function safeJSONParse(str, fallback = null) {
    try {
        return JSON.parse(str);
    } catch (error) {
        console.error('JSON parse error:', error);
        return fallback;
    }
}

/**
 * Deep clone object
 * @param {*} obj - Object to clone
 * @returns {*} Cloned object
 */
export function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    return JSON.parse(JSON.stringify(obj));
}

/**
 * Generate unique ID
 * @returns {string} Unique ID
 */
export function generateId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// ==========================================
// DOM UTILITIES
// ==========================================

/**
 * Safely query selector
 * @param {string} selector - CSS selector
 * @param {Element} parent - Parent element (default: document)
 * @returns {Element|null} Element or null
 */
export function $(selector, parent = document) {
    return parent.querySelector(selector);
}

/**
 * Safely query selector all
 * @param {string} selector - CSS selector
 * @param {Element} parent - Parent element (default: document)
 * @returns {Array} Array of elements
 */
export function $$(selector, parent = document) {
    return Array.from(parent.querySelectorAll(selector));
}

/**
 * Create element with attributes
 * @param {string} tag - HTML tag
 * @param {Object} attrs - Attributes
 * @param {string|Element} content - Content
 * @returns {Element} Created element
 */
export function createElement(tag, attrs = {}, content = '') {
    const el = document.createElement(tag);

    Object.entries(attrs).forEach(([key, value]) => {
        if (key === 'className') {
            el.className = value;
        } else if (key === 'dataset') {
            Object.entries(value).forEach(([dataKey, dataValue]) => {
                el.dataset[dataKey] = dataValue;
            });
        } else {
            el.setAttribute(key, value);
        }
    });

    if (typeof content === 'string') {
        el.innerHTML = content;
    } else if (content instanceof Element) {
        el.appendChild(content);
    }

    return el;
}

// ==========================================
// ERROR HANDLING
// ==========================================

/**
 * Handle async errors with user feedback
 * @param {Promise} promise - Promise to handle
 * @param {Function} onError - Error callback
 * @returns {Promise} Promise result or null
 */
export async function handleAsync(promise, onError = null) {
    try {
        return await promise;
    } catch (error) {
        console.error('Async error:', error);
        if (onError) {
            onError(error);
        }
        return null;
    }
}
