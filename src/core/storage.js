/**
 * ==========================================
 * LOCAL STORAGE ABSTRACTION
 * ==========================================
 * User-scoped storage with versioning and migration support
 */

import { SCHEMA_VERSION } from '../config/constants.js';
import appState from './state.js';

class StorageService {
    constructor() {
        this.prefix = 'viajes-fran';
    }

    /**
     * Get storage key for current user
     * @param {string} key - Base key name
     * @returns {string} User-scoped key
     */
    getUserKey(key) {
        const userId = appState.getUserId();
        if (!userId) {
            console.warn('No user ID available, using default key');
            return `${this.prefix}:${key}`;
        }
        return `${this.prefix}:${userId}:${key}`;
    }

    /**
     * Save data to localStorage
     * @param {string} key - Storage key
     * @param {*} data - Data to save
     */
    set(key, data) {
        try {
            const userKey = this.getUserKey(key);
            const payload = {
                version: SCHEMA_VERSION,
                timestamp: Date.now(),
                data
            };
            localStorage.setItem(userKey, JSON.stringify(payload));
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            // Handle quota exceeded
            if (error.name === 'QuotaExceededError') {
                this.clearOldData();
                // Retry once
                try {
                    localStorage.setItem(this.getUserKey(key), JSON.stringify({ version: SCHEMA_VERSION, timestamp: Date.now(), data }));
                } catch (retryError) {
                    console.error('Failed to save even after clearing old data:', retryError);
                }
            }
        }
    }

    /**
     * Get data from localStorage
     * @param {string} key - Storage key
     * @param {*} defaultValue - Default value if not found
     * @returns {*} Stored data or default value
     */
    get(key, defaultValue = null) {
        try {
            const userKey = this.getUserKey(key);
            const item = localStorage.getItem(userKey);

            if (!item) {
                return defaultValue;
            }

            const payload = JSON.parse(item);

            // Check version and migrate if needed
            if (payload.version !== SCHEMA_VERSION) {
                console.log(`Migrating data from version ${payload.version} to ${SCHEMA_VERSION}`);
                const migrated = this.migrate(payload.data, payload.version, SCHEMA_VERSION);
                this.set(key, migrated);
                return migrated;
            }

            return payload.data;
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return defaultValue;
        }
    }

    /**
     * Remove data from localStorage
     * @param {string} key - Storage key
     */
    remove(key) {
        try {
            const userKey = this.getUserKey(key);
            localStorage.removeItem(userKey);
        } catch (error) {
            console.error('Error removing from localStorage:', error);
        }
    }

    /**
     * Clear all user data
     */
    clearUserData() {
        const userId = appState.getUserId();
        if (!userId) return;

        const prefix = `${this.prefix}:${userId}:`;
        const keysToRemove = [];

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(prefix)) {
                keysToRemove.push(key);
            }
        }

        keysToRemove.forEach(key => localStorage.removeItem(key));
    }

    /**
     * Clear old data to free up space
     */
    clearOldData() {
        const now = Date.now();
        const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
        const keysToRemove = [];

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.prefix)) {
                try {
                    const item = localStorage.getItem(key);
                    const payload = JSON.parse(item);
                    if (payload.timestamp && (now - payload.timestamp > maxAge)) {
                        keysToRemove.push(key);
                    }
                } catch (error) {
                    // Invalid data, remove it
                    keysToRemove.push(key);
                }
            }
        }

        keysToRemove.forEach(key => localStorage.removeItem(key));
        console.log(`Cleared ${keysToRemove.length} old items from localStorage`);
    }

    /**
     * Migrate data between schema versions
     * @param {*} data - Data to migrate
     * @param {number} fromVersion - Source version
     * @param {number} toVersion - Target version
     * @returns {*} Migrated data
     */
    migrate(data, fromVersion, toVersion) {
        // Currently only version 1 exists
        // Add migration logic here when schema changes
        console.log(`No migration needed from ${fromVersion} to ${toVersion}`);
        return data;
    }

    /**
     * Get storage usage info
     * @returns {Object} Storage usage statistics
     */
    getUsageInfo() {
        let totalSize = 0;
        let itemCount = 0;

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.prefix)) {
                const item = localStorage.getItem(key);
                totalSize += item ? item.length : 0;
                itemCount++;
            }
        }

        return {
            itemCount,
            totalSize,
            totalSizeMB: (totalSize / (1024 * 1024)).toFixed(2),
            estimatedQuota: 5 // Most browsers allow ~5-10MB
        };
    }
}

// Create singleton instance
const storage = new StorageService();

export default storage;
