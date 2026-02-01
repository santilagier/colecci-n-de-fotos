/**
 * ==========================================
 * AUTHENTICATION MODULE - SUPABASE
 * ==========================================
 * Handles user authentication with Supabase Auth.
 * Supports Google OAuth and Magic Link (email).
 */

// ==========================================
// STATE
// ==========================================

let currentUser = null;
let authInitialized = false;

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    
    if (isLocal) {
        console.log('🚧 LOCALHOST: Checking for existing session...');
        
        // On localhost, try to use existing session first
        checkAndInitializeLocalhost();
        return; 
    }
    
    initializeAuth();
});

/**
 * Check for session on localhost and initialize appropriately
 */
async function checkAndInitializeLocalhost() {
    const loginScreen = document.getElementById('login-screen');
    const appContainer = document.getElementById('app-container');
    
    // Wait a moment for dev-config.js to load
    await new Promise(resolve => setTimeout(resolve, 300));
    
    // Check if dev mode is configured (just need USER_ID since RLS is disabled)
    const hasDevConfig = window.DEV_USER_ID && window.DEV_USER_ID !== 'PEGA_TU_USER_ID_AQUI';
    
    if (hasDevConfig) {
        console.log('🔧 DEV MODE: Config found, skipping login');
        console.log('🔧 DEV MODE: Using user ID:', window.DEV_USER_ID.substring(0, 8) + '...');
        
        // Show app directly
        if (loginScreen) loginScreen.style.display = 'none';
        if (appContainer) appContainer.style.display = 'flex';
        initializeAppWhenReady();
        return;
    }
    
    // No dev config - wait for Supabase client
    let attempts = 0;
    while (typeof window.supabaseClient === 'undefined' && attempts < 10) {
        await new Promise(resolve => setTimeout(resolve, 200));
        attempts++;
    }
    
    if (typeof window.supabaseClient === 'undefined') {
        console.log('❌ Supabase client not available, showing app with mock data');
        if (loginScreen) loginScreen.style.display = 'none';
        if (appContainer) appContainer.style.display = 'flex';
        initializeAppWhenReady();
        return;
    }
    
    try {
        const supabase = window.supabaseClient;
        
        // Setup auth state listener for localhost
        supabase.auth.onAuthStateChange((event, session) => {
            console.log('👤 LOCALHOST Auth State Change:', event, session ? session.user.email : 'No session');
            
            if (event === 'SIGNED_IN' && session) {
                currentUser = session.user;
                console.log('✅ LOCALHOST: Logged in as:', session.user.email);
                if (loginScreen) loginScreen.style.display = 'none';
                if (appContainer) appContainer.style.display = 'flex';
                initializeAppWhenReady();
            } else if (event === 'SIGNED_OUT') {
                console.log('👋 LOCALHOST: Signed out');
                currentUser = null;
                if (loginScreen) loginScreen.style.display = 'flex';
                if (appContainer) appContainer.style.display = 'none';
                window.location.reload();
            }
        });

        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (session && session.user) {
            console.log('✅ LOCALHOST: Found session for:', session.user.email);
            currentUser = session.user;
            
            // Show app with real data
            if (loginScreen) loginScreen.style.display = 'none';
            if (appContainer) appContainer.style.display = 'flex';
            initializeAppWhenReady();
        } else {
            console.log('ℹ️ LOCALHOST: No session and no dev config');
            
            // Check URL for login callback
            const hashParams = new URLSearchParams(window.location.hash.substring(1));
            const queryParams = new URLSearchParams(window.location.search);
            
            if (hashParams.get('access_token') || queryParams.get('code')) {
                console.log('🔄 LOCALHOST: Processing login callback...');
                // Let Supabase handle the callback
                if (loginScreen) loginScreen.style.display = 'flex';
                if (appContainer) appContainer.style.display = 'none';
                
                // Listener already set up above
            } else {
                // Show login screen with option to skip
                console.log('📱 LOCALHOST: Showing login screen (configure dev-config.js for auto-login)');
                showLoginWithSkipOption();
            }
        }
    } catch (error) {
        console.error('Error checking localhost session:', error);
        // Fallback: show app with mock data
        if (loginScreen) loginScreen.style.display = 'none';
        if (appContainer) appContainer.style.display = 'flex';
        initializeAppWhenReady();
    }
}

/**
 * Show login screen with a "Skip" option for localhost development
 */
function showLoginWithSkipOption() {
    const loginScreen = document.getElementById('login-screen');
    const appContainer = document.getElementById('app-container');
    
    if (loginScreen) loginScreen.style.display = 'flex';
    if (appContainer) appContainer.style.display = 'none';
    
    // Add skip button if not already present
    if (!document.getElementById('skip-login-btn')) {
        const loginForm = document.querySelector('.login-form');
        if (loginForm) {
            // Add session import option
            const importDiv = document.createElement('div');
            importDiv.style.cssText = 'margin-top: 20px; padding: 15px; background: #f0f9ff; border-radius: 12px; border: 1px solid #bae6fd;';
            importDiv.innerHTML = `
                <p style="margin: 0 0 10px 0; font-size: 13px; color: #0369a1; font-weight: 600;">🔗 Importar sesión desde Vercel:</p>
                <input type="text" id="session-token-input" placeholder="Pega tu token aquí" style="width: 100%; padding: 10px; border: 1px solid #ccc; border-radius: 8px; margin-bottom: 10px; box-sizing: border-box; font-size: 13px;">
                <button type="button" id="import-session-btn" style="width: 100%; padding: 10px; background: #0ea5e9; color: white; border: none; border-radius: 8px; cursor: pointer; font-size: 13px;">Importar Sesión</button>
                <p style="margin: 10px 0 0 0; font-size: 11px; color: #666;">
                    Abre Vercel → DevTools (F12) → Console → escribe:<br>
                    <code style="background: #e5e7eb; padding: 2px 5px; border-radius: 4px; font-size: 10px;">copy(JSON.stringify(localStorage))</code>
                </p>
            `;
            loginForm.appendChild(importDiv);
            
            // Import session button handler
            setTimeout(() => {
                const importBtn = document.getElementById('import-session-btn');
                const tokenInput = document.getElementById('session-token-input');
                if (importBtn && tokenInput) {
                    importBtn.onclick = async () => {
                        const token = tokenInput.value.trim();
                        if (!token) {
                            alert('Por favor pega el token primero');
                            return;
                        }
                        try {
                            const data = JSON.parse(token);
                            // Copy Supabase auth keys
                            Object.keys(data).forEach(key => {
                                if (key.includes('supabase') || key.includes('sb-')) {
                                    localStorage.setItem(key, data[key]);
                                }
                            });
                            alert('✅ Sesión importada! Recargando...');
                            window.location.reload();
                        } catch (e) {
                            alert('❌ Error: Token inválido. Asegúrate de copiar todo el JSON.');
                            console.error(e);
                        }
                    };
                }
            }, 100);
            
            // Skip button
            const skipBtn = document.createElement('button');
            skipBtn.id = 'skip-login-btn';
            skipBtn.type = 'button';
            skipBtn.className = 'skip-login-btn';
            skipBtn.innerHTML = '⚡ Continuar sin login (datos de prueba)';
            skipBtn.style.cssText = `
                margin-top: 15px;
                padding: 12px 24px;
                background: transparent;
                border: 2px dashed #ccc;
                border-radius: 12px;
                color: #888;
                cursor: pointer;
                font-size: 14px;
                width: 100%;
                transition: all 0.2s;
            `;
            skipBtn.onmouseover = () => {
                skipBtn.style.borderColor = '#aaa';
                skipBtn.style.color = '#666';
            };
            skipBtn.onmouseout = () => {
                skipBtn.style.borderColor = '#ccc';
                skipBtn.style.color = '#888';
            };
            skipBtn.onclick = () => {
                console.log('🚧 LOCALHOST: Skipping login, using mock data');
                if (loginScreen) loginScreen.style.display = 'none';
                if (appContainer) appContainer.style.display = 'flex';
                initializeAppWhenReady();
            };
            loginForm.appendChild(skipBtn);
        }
    }
    
    setupLoginListeners();
}

/**
 * Initialize app when ready
 */
function initializeAppWhenReady() {
    if (typeof initializeApp !== 'function') {
        setTimeout(initializeAppWhenReady, 100);
        return;
    }
    
    if (!window.appInitialized) {
        window.appInitialized = true;
        initializeApp();
    }
}

/**
 * Initialize Supabase Auth and check current session
 */
async function initializeAuth() {
    console.log('🔐 Initializing Supabase Authentication...');
    
    // Check if supabaseClient exists
    if (typeof window.supabaseClient === 'undefined') {
        console.warn('Supabase client not found, waiting...');
        // Only wait if supabase global exists (script loaded), otherwise fail
        if (typeof window.supabase === 'undefined') {
             // Let the check in supabase-config.js handle the UI error
             return;
        }
        setTimeout(initializeAuth, 500);
        return;
    }

    try {
        // Use the correct global client instance
        const supabase = window.supabaseClient;

        if (!supabase) {
            console.error('Supabase client not initialized');
            showLogin();
            return;
        }

        // Check if we have an existing session
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
            console.error('Session check error:', error);
            // Don't show error to user, just show login
            showLogin();
            return;
        }

        if (session) {
            // User is logged in
            currentUser = {
                id: session.user.id,
                email: session.user.email,
                ...session.user.user_metadata
            };

            console.log('✅ User authenticated:', currentUser.email);
            showApp();
        } else {
            // No session, show login
            console.log('ℹ️ No active session, showing login');
            showLogin();
            
            // Check if we are handling a callback error from URL
            const params = new URLSearchParams(window.location.search);
            const errorDesc = params.get('error_description');
            if (errorDesc) {
                showLoginMessage(`Error de inicio de sesión: ${errorDesc}`, 'error');
            }
        }

        // Listen for auth state changes
        supabase.auth.onAuthStateChange((event, session) => {
            console.log('👤 Auth State Change:', event, session ? session.user.email : 'No session');
            
            // DEV MODE: Ignore sign out in local
            if ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && event === 'SIGNED_OUT') {
                console.log('🚧 DEV MODE: Ignoring sign out');
                return;
            }

            if (event === 'SIGNED_IN' && session) {
                currentUser = {
                    id: session.user.id,
                    email: session.user.email,
                    ...session.user.user_metadata
                };
                showApp();
            } else if (event === 'SIGNED_OUT') {
                currentUser = null;
                showLogin();
            } else if (event === 'TOKEN_REFRESHED' && session) {
                currentUser = {
                    id: session.user.id,
                    email: session.user.email,
                    ...session.user.user_metadata
                };
            }
        });

        authInitialized = true;
    } catch (error) {
        console.error('Critical Auth Init Error:', error);
        showLogin();
    }
}

// ==========================================
// UI STATE MANAGEMENT
// ==========================================

/**
 * Show login screen, hide app
 */
function showLogin() {
    const loginScreen = document.getElementById('login-screen');
    const appContainer = document.getElementById('app-container');

    if (loginScreen) loginScreen.style.display = 'flex';
    if (appContainer) appContainer.style.display = 'none';

    setupLoginListeners();
}

/**
 * Show app (user is authenticated), hide login
 */
function showApp() {
    const loginScreen = document.getElementById('login-screen');
    const appContainer = document.getElementById('app-container');

    if (loginScreen) loginScreen.style.display = 'none';
    if (appContainer) appContainer.style.display = 'flex';

    // Initialize app with delay to ensure scripts are loaded
    setTimeout(initializeAppIfReady, 100);
}

/**
 * Initialize app if not already initialized
 */
function initializeAppIfReady() {
    if (typeof initializeApp !== 'function') {
        console.warn('initializeApp not available yet, retrying...');
        setTimeout(initializeAppIfReady, 100);
        return;
    }

    if (!window.appInitialized) {
        window.appInitialized = true;

        // Clear app state first
        if (typeof clearAppState === 'function') {
            clearAppState();
        }

        initializeApp();
    }
}

// ==========================================
// LOGIN HANDLERS
// ==========================================

/**
 * Setup event listeners for login form
 */
function setupLoginListeners() {
    console.log('Setting up login listeners');
    const magicLinkBtn = document.getElementById('magic-link-btn');
    const googleLoginBtn = document.getElementById('google-login-btn');
    const emailInput = document.getElementById('login-email');

    if (magicLinkBtn) {
        console.log('Magic Link button found');
        magicLinkBtn.onclick = (e) => {
            e.preventDefault(); // Prevent form submission if inside a form
            handleMagicLink();
        };
    } else {
        console.error('Magic Link button NOT found');
    }

    if (googleLoginBtn) {
        googleLoginBtn.onclick = (e) => {
            e.preventDefault();
            handleGoogleLogin();
        };
    }

    if (emailInput) {
        emailInput.onkeypress = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleMagicLink();
            }
        };
    }
}

/**
 * Handle Magic Link login (email)
 */
async function handleMagicLink() {
    const emailInput = document.getElementById('login-email');
    const btn = document.getElementById('magic-link-btn');

    if (!emailInput) return;

    const email = emailInput.value.trim();

    if (!email || !isValidEmail(email)) {
        showLoginMessage('Por favor ingresa un email válido', 'error');
        return;
    }

    // Disable button and show loading
    if (btn) {
        btn.disabled = true;
        btn.textContent = 'Enviando...';
    }

    try {
        const supabase = window.supabaseClient;
        
        console.log('Sending magic link to:', email);
        const { error } = await supabase.auth.signInWithOtp({
            email: email,
            options: {
                // Redirect to current page after clicking magic link
                emailRedirectTo: window.location.origin + window.location.pathname
            }
        });

        if (error) {
            throw error;
        }
        
        console.log('Magic link sent successfully');
        showLoginMessage('¡Magic link enviado! Revisa tu email (y la carpeta de spam)', 'success');

        // Reset button after delay
        setTimeout(() => resetMagicLinkButton(btn), 3000);

    } catch (error) {
        console.error('Error sending magic link:', error);
        alert('Error: ' + error.message); // Fallback alert
        showLoginMessage('Error: ' + (error.message || 'No se pudo enviar el email'), 'error');
        resetMagicLinkButton(btn);
    }
}

/**
 * Reset magic link button to original state
 */
function resetMagicLinkButton(btn) {
    if (!btn) return;

    btn.disabled = false;
    btn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
            <polyline points="22,6 12,13 2,6"></polyline>
        </svg>
        Enviar Magic Link
    `;
}

/**
 * Handle Google OAuth login
 */
async function handleGoogleLogin() {
    const btn = document.getElementById('google-login-btn');

    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>Conectando...</span>';
    }

    try {
        const supabase = window.supabaseClient;

        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: window.location.origin + window.location.pathname
            }
        });

        if (error) {
            throw error;
        }

        // User will be redirected to Google, then back to the app
        // Auth state change listener will handle the rest

    } catch (error) {
        console.error('Error with Google login:', error);
        showLoginMessage('Error: ' + (error.message || 'No se pudo iniciar sesión con Google'), 'error');
        resetGoogleButton(btn);
    }
}

/**
 * Reset Google button to original state
 */
function resetGoogleButton(btn) {
    if (!btn) return;

    btn.disabled = false;
    btn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24">
            <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Continuar con Google
    `;
}

// ==========================================
// LOGOUT
// ==========================================

/**
 * Logout user
 */
async function logout() {
    try {
        const supabase = window.supabaseClient;

        // Clear app state before logging out
        if (typeof clearAppState === 'function') {
            clearAppState();
        }

        const { error } = await supabase.auth.signOut();

        if (error) {
            console.error('Error signing out:', error);
        }

        currentUser = null;
        showLogin();

        // Clear login form
        const emailInput = document.getElementById('login-email');
        if (emailInput) emailInput.value = '';

        showLoginMessage('', '');

        // Reset app initialization flag
        window.appInitialized = false;

    } catch (error) {
        console.error('Error during logout:', error);
    }
}

// ==========================================
// USER GETTERS
// ==========================================

/**
 * Get current user object
 * @returns {Object|null} Current user or null
 */
function getCurrentUser() {
    return currentUser;
}

/**
 * Get current user ID
 * @returns {string|null} User ID or null
 */
function getCurrentUserId() {
    return currentUser ? currentUser.id : null;
}

/**
 * Check if user is authenticated
 * @returns {boolean}
 */
function isAuthenticated() {
    return currentUser !== null;
}

/**
 * Get current user's email
 * @returns {string|null}
 */
function getCurrentUserEmail() {
    return currentUser ? currentUser.email : null;
}

// ==========================================
// UTILITIES
// ==========================================

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean}
 */
function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

/**
 * Show message in login form
 * @param {string} message - Message to display
 * @param {string} type - Message type (success, error)
 */
function showLoginMessage(message, type) {
    const messageDiv = document.getElementById('login-message');
    if (!messageDiv) return;

    messageDiv.textContent = message;
    messageDiv.className = `login-message ${type}`;

    if (message) {
        setTimeout(() => {
            messageDiv.textContent = '';
            messageDiv.className = 'login-message';
        }, 5000);
    }
}

/**
 * Setup logout button listener (called from app.js)
 */
function setupLogoutListener() {
    const logoutBtns = document.querySelectorAll('#logout-btn, #settings-logout-btn');
    
    logoutBtns.forEach(btn => {
        btn.onclick = async () => {
            if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
                await logout();
            }
        };
    });
}

// ==========================================
// GLOBAL EXPORTS
// ==========================================

window.getCurrentUser = getCurrentUser;
window.getCurrentUserId = getCurrentUserId;
window.getCurrentUserEmail = getCurrentUserEmail;
window.isAuthenticated = isAuthenticated;
window.logout = logout;
window.setupLogoutListener = setupLogoutListener;
