/**
 * SupabaseSync
 * Handles synchronization with Supabase Database and Storage.
 * Provides fetch, upload, and delete operations for photos.
 */

class SupabaseSync {
    constructor() {
        this.isInitialized = false;
    }

    /**
     * Check if we're in localhost development mode
     */
    isDevMode() {
        return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    }

    /**
     * Get Supabase client instance (uses normal anon key)
     * @returns {Object|null} Supabase client or null if not available
     */
    getClient() {
        if (typeof window.supabaseClient === 'undefined') {
            console.warn('⚠️ Supabase client not available');
            return null;
        }
        return window.supabaseClient;
    }

    /**
     * Get user ID - prefers active session, falls back to DEV_USER_ID in dev mode
     */
    async getUserId() {
        // 1. Try to get real session first (so logged-in users see THEIR data)
        const session = await this.getSession();
        if (session?.user?.id) {
            return session.user.id;
        }

        // 2. Fallback to DEV_USER_ID in dev mode only if no session
        if (this.isDevMode() && window.DEV_USER_ID && window.DEV_USER_ID !== 'PEGA_TU_USER_ID_AQUI') {
            return window.DEV_USER_ID;
        }
        
        return null;
    }

    /**
     * Check if user has an active session
     * @returns {Promise<Object|null>} Session object or null
     */
    async getSession() {
        const supabase = this.getClient();
        if (!supabase) return null;

        try {
            const { data: { session }, error } = await supabase.auth.getSession();
            if (error) {
                console.error('Error getting session:', error);
                return null;
            }
            return session;
        } catch (error) {
            console.error('Error checking session:', error);
            return null;
        }
    }

    /**
     * Check if we can access data (either via session or dev mode with RLS disabled)
     * @returns {Promise<boolean>}
     */
    async hasValidSession() {
        // Check for real session first
        const session = await this.getSession();
        if (session !== null && session.user !== null) {
            return true;
        }

        // Disable dev mode override for now because with RLS enabled, 
        // using a hardcoded ID without a session returns empty data 
        // and prevents fallback to mock data.
        /*
        if (this.isDevMode() && window.DEV_USER_ID && window.DEV_USER_ID !== 'PEGA_TU_USER_ID_AQUI') {
            return true;
        }
        */
        
        return false;
    }

    /**
     * Check if we have a REAL authenticated session (not just dev mode)
     * This is needed for write operations since RLS blocks dev mode uploads
     * @returns {Promise<boolean>}
     */
    async hasRealSession() {
        const session = await this.getSession();
        return session !== null && session.user !== null;
    }

    // ==========================================
    // FETCH OPERATIONS
    // ==========================================

    /**
     * Fetch all photos for the current user from Supabase
     * @returns {Promise<Array>} Array of photo objects
     */
    async fetchPhotosFromSupabase() {
        const supabase = this.getClient();
        if (!supabase) {
            console.log('📷 No Supabase client, returning empty array');
            return [];
        }

        const userId = await this.getUserId();
        if (!userId) {
            console.log('📷 No user ID available, cannot fetch photos');
            return [];
        }

        try {
            console.log('📷 Fetching photos from Supabase for user:', userId);
            
            const { data, error } = await supabase
                .from('photos')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (error) {
                console.error('❌ Error fetching photos from Supabase:', error);
                console.error('   Error code:', error.code);
                console.error('   Error message:', error.message);
                console.error('   Error details:', error.details);
                return [];
            }

            console.log(`📷 Fetched ${data?.length || 0} photos from Supabase`);

            // Transform DB records to app format
            // Bucket is public, so we can use permanent public URLs
            const supabaseUrl = window.SUPABASE_URL || 'https://yjpmcifypvtiakqkeayo.supabase.co';
            const photos = (data || []).map((record) => {
                // Generate permanent public URL (bucket is public, so URLs never expire)
                const photoUrl = record.storage_path 
                    ? `${supabaseUrl}/storage/v1/object/public/photos/${record.storage_path}`
                    : null;

                return {
                    id: record.id,
                    dbId: record.id, // Mark as synced
                    url: photoUrl,
                    lat: record.lat,
                    lon: record.lon,
                    date: record.date,
                    location: record.location,
                    city: record.location, // Alias for UI compatibility
                    country: record.country,
                    countryCode: record.country_code,
                    noteTitle: record.note_title || '',
                    noteDescription: record.note_description || '',
                    storagePath: record.storage_path,
                    thumbPath: record.thumb_path,
                    hasImage: !!photoUrl,
                    createdAt: record.created_at,
                    isFavorite: record.is_favorite || false,
                    milestone: record.milestone || null
                };
            });

            console.log(`✅ Generated permanent public URLs for ${photos.length} photos`);
            return photos;

        } catch (error) {
            console.error('Error in fetchPhotosFromSupabase:', error);
            return [];
        }
    }

    /**
     * Get a signed URL for a storage path
     * @param {string} path - Storage path
     * @returns {Promise<string|null>}
     */
    async getSignedUrl(path) {
        const supabase = this.getClient();
        if (!supabase || !path) return null;

        try {
            const { data, error } = await supabase.storage
                .from('photos')
                .createSignedUrl(path, 3600); // 1 hour expiry

            if (error) {
                console.error('Error getting signed URL:', error);
                return null;
            }

            return data?.signedUrl || null;
        } catch (error) {
            console.error('Error creating signed URL:', error);
            return null;
        }
    }

    // ==========================================
    // UPLOAD OPERATIONS
    // ==========================================

    /**
     * Upload a photo to Supabase Storage and save metadata to DB
     * @param {File} file - The image file to upload
     * @param {Object} metadata - Photo metadata (lat, lon, date, location, etc.)
     * @returns {Promise<Object|null>} The created photo record or null on failure
     */
    async uploadPhotoToSupabase(file, metadata) {
        const supabase = this.getClient();
        if (!supabase) {
            console.error('❌ Cannot upload: Supabase client not available');
            return null;
        }

        // Use getUserId() which handles both dev mode and production
        const userId = await this.getUserId();
        if (!userId) {
            console.error('❌ Cannot upload: No user ID available');
            return null;
        }
        
        console.log('📤 Uploading for user:', userId);

        try {
            console.log('📤 Uploading photo to Supabase...');

            // 1. Generate unique filename
            const timestamp = Date.now();
            const fileExt = file.name.split('.').pop() || 'jpg';
            const fileName = `${timestamp}.${fileExt}`;
            const storagePath = `${userId}/${fileName}`;

            // 2. Upload file to Storage
            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('photos')
                .upload(storagePath, file, {
                    cacheControl: '3600',
                    upsert: false
                });

            if (uploadError) {
                console.error('❌ Storage upload error:', uploadError);
                console.error('   Error code:', uploadError.error || uploadError.statusCode);
                console.error('   Error message:', uploadError.message);
                console.error('   Storage path attempted:', storagePath);
                return null;
            }

            console.log('✅ File uploaded to Storage:', uploadData.path);

            // 3. Insert metadata into database
            const dbRecord = {
                user_id: userId,
                location: metadata.location || metadata.city || null,
                lat: metadata.lat || null,
                lon: metadata.lon || null,
                date: metadata.date || null,
                note_title: metadata.noteTitle || null,
                note_description: metadata.noteDescription || null,
                country: metadata.country || null,
                country_code: metadata.countryCode || null,
                storage_path: storagePath,
                thumb_path: null // Could generate thumbnail later
            };

            const { data: insertData, error: insertError } = await supabase
                .from('photos')
                .insert(dbRecord)
                .select()
                .single();

            if (insertError) {
                console.error('❌ Database insert error:', insertError);
                console.error('   Error code:', insertError.code);
                console.error('   Error message:', insertError.message);
                console.error('   Error details:', insertError.details);
                console.error('   Data attempted:', dbRecord);
                // Try to clean up the uploaded file
                try {
                    await supabase.storage.from('photos').remove([storagePath]);
                    console.log('   ✅ Cleaned up uploaded file');
                } catch (cleanupError) {
                    console.warn('   ⚠️ Could not clean up file:', cleanupError);
                }
                return null;
            }

            console.log('✅ Photo metadata saved to DB:', insertData.id);

            // 4. Generate permanent public URL (bucket is public, so URLs never expire)
            const supabaseUrl = window.SUPABASE_URL || 'https://yjpmcifypvtiakqkeayo.supabase.co';
            const publicUrl = `${supabaseUrl}/storage/v1/object/public/photos/${storagePath}`;

            // 5. Return the complete photo object
            return {
                id: insertData.id,
                dbId: insertData.id,
                url: publicUrl,
                lat: insertData.lat,
                lon: insertData.lon,
                date: insertData.date,
                location: insertData.location,
                city: insertData.location,
                country: insertData.country,
                countryCode: insertData.country_code,
                noteTitle: insertData.note_title || '',
                noteDescription: insertData.note_description || '',
                storagePath: storagePath,
                hasImage: true,
                createdAt: insertData.created_at
            };

        } catch (error) {
            console.error('❌ Error uploading photo:', error);
            return null;
        }
    }

    // ==========================================
    // DELETE OPERATIONS
    // ==========================================

    /**
     * Delete a photo from Supabase Storage and DB
     * @param {string} photoId - The database ID of the photo
     * @param {string} storagePath - The storage path of the file
     * @returns {Promise<boolean>} True if successful
     */
    async deletePhotoFromSupabase(photoId, storagePath) {
        const supabase = this.getClient();
        if (!supabase) {
            console.error('❌ Cannot delete: Supabase client not available');
            return false;
        }

        // Use getUserId() which handles both dev mode and production
        const userId = await this.getUserId();
        if (!userId) {
            console.error('❌ Cannot delete: No user ID available');
            return false;
        }

        try {
            console.log('🗑️ Deleting photo from Supabase:', photoId);

            // 1. Delete from database first
            const { error: dbError } = await supabase
                .from('photos')
                .delete()
                .eq('id', photoId)
                .eq('user_id', userId); // Extra safety

            if (dbError) {
                console.error('❌ Database delete error:', dbError);
                return false;
            }

            // 2. Delete from storage if path provided
            if (storagePath) {
                const { error: storageError } = await supabase.storage
                    .from('photos')
                    .remove([storagePath]);

                if (storageError) {
                    console.warn('⚠️ Storage delete warning:', storageError);
                    // Don't fail - DB record is already deleted
                }
            }

            console.log('✅ Photo deleted successfully');
            return true;

        } catch (error) {
            console.error('❌ Error deleting photo:', error);
            return false;
        }
    }

    // ==========================================
    // UPDATE OPERATIONS
    // ==========================================

    /**
     * Update photo metadata in Supabase
     * @param {string} photoId - The database ID
     * @param {Object} updates - Fields to update
     * @returns {Promise<boolean>}
     */
    async updatePhotoInSupabase(photoId, updates) {
        const supabase = this.getClient();
        if (!supabase || !photoId) return false;

        // Use getUserId() which handles both dev mode and production
        const userId = await this.getUserId();
        if (!userId) return false;

        try {
            const dbUpdates = {};
            if (updates.noteTitle !== undefined) dbUpdates.note_title = updates.noteTitle;
            if (updates.noteDescription !== undefined) dbUpdates.note_description = updates.noteDescription;
            if (updates.location !== undefined) dbUpdates.location = updates.location;
            if (updates.country !== undefined) dbUpdates.country = updates.country;
            if (updates.isFavorite !== undefined) dbUpdates.is_favorite = updates.isFavorite;
            if (updates.milestone !== undefined) dbUpdates.milestone = updates.milestone;

            console.log('📝 Updating photo in Supabase:', photoId, dbUpdates);

            const { error } = await supabase
                .from('photos')
                .update(dbUpdates)
                .eq('id', photoId);

            if (error) {
                console.error('❌ Update error:', error);
                return false;
            }

            console.log('✅ Photo updated in Supabase');
            return true;

        } catch (error) {
            console.error('❌ Error updating photo:', error);
            return false;
        }
    }
}

export const supabaseSync = new SupabaseSync();

